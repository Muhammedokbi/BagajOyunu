"""Blender (bpy) ile oyun modeli kurma araçları. Koordinatlar oyununki gibidir: x sağ, y yukarı, z öne; birim metre, yapının kendi yerel çerçevesi.
Her yapı bir Model'dir: düğümler (sabit, kapi, cark...) ve malzemeler. Sonunda köşe başına örtülme (AO) ışınla hesaplanır, oyunun okuduğu .bin.gz ve açılıp bakılabilen .blend yazılır."""
import bpy, bmesh, mathutils, math, json, gzip, pathlib, struct, sys, time
import numpy as np
from mathutils import Vector, noise as mn
from mathutils.bvhtree import BVHTree
TAU, PI = math.tau, math.pi
KOK = pathlib.Path(__file__).resolve().parents[2]
rg = np.random.default_rng(7)
def tohum(n):
    global rg; rg = np.random.default_rng(n); return rg
def R(a=0.0, b=1.0): return float(rg.uniform(a, b))
def gur(p, f=1.0, k=0.0):
    """Perlin gürültüsü, dizi üstünde: p (n,3) -> (n,)"""
    return np.fromiter((mn.noise((x * f + k, y * f + k * 1.7, z * f - k)) for x, y, z in p.tolist()), np.float32, len(p))
def rotx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], np.float32)
def roty(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], np.float32)
def rotz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float32)
def eul(rx=0, ry=0, rz=0): return rotx(rx) @ roty(ry) @ rotz(rz)      # three.js 'XYZ' sırası
def yonel(d, yukari=(0, 1, 0)):
    """x ekseni d yönüne bakan dönüş; y olabildiğince yukarı"""
    x = np.asarray(d, np.float32); x = x / np.linalg.norm(x); u = np.asarray(yukari, np.float32)
    if abs(x @ u) > .98: u = np.array([0, 0, 1], np.float32)
    z = np.cross(x, u); z /= np.linalg.norm(z); y = np.cross(z, x); return np.stack([x, y, z], 1)

class Model:
    def __init__(s, ad, zemin=0.0): s.ad, s.p, s.zemin, s.yer, s.cer, s.sim = ad, {}, zemin, {}, [], None; s.nes, s._no, s._gor = None, 0, {}; s.ic, s.icmal = [], set() # iç eşyalar uzaktan çizilmez: kutunun içinde kalan parça 'ic' düğümüne gider
    def ekle(s, V, F, U, mat, dugum='sabit', yer=(0, 0, 0), don=None, ton=None, yosun=0.0, duz=False, olcek=1.0):
        """V köşe, F çokgen listesi, U uv. ton: parçanın renk sapması 0-1, yosun: ıslak ve yosunlu olma payı"""
        V = np.asarray(V, np.float32) * olcek
        if don is not None: V = V @ np.asarray(don, np.float32).T
        V = V + np.asarray(yer, np.float32); U = np.asarray(U, np.float32); T = []
        for q, t in reversed(s.cer): V = (V @ q.T + t).astype(np.float32)
        if s.sim and dugum == 'sabit': dugum = s.sim
        if dugum == 'sabit' and s.ic and len(V) and (mat in s.icmal or any((V >= lo).all() and (V <= hi).all() for lo, hi in s.ic)): dugum = 'ic'
        for f in F:
            for i in range(1, len(f) - 1): T.append((f[0], f[i], f[i + 1]))
        T = np.asarray(T, np.int32); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b - a, c - a)
        if duz: # her üçgen kendi köşeleriyle
            V, U = V[T].reshape(-1, 3), U[T].reshape(-1, 2); N = np.repeat(n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12), 3, 0); T = np.arange(len(V)).reshape(-1, 3)
        else: # alan ağırlıklı: geniş yüz düz kalır, pah ışığı yuvarlar
            N = np.zeros_like(V); g = n * np.linalg.norm(n, axis=1, keepdims=True) ** .6
            for k in range(3): np.add.at(N, T[:, k], g)
            N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        t = R() if ton is None else ton; C = np.zeros((len(V), 4), np.float32); C[:, 0] = 1; C[:, 2] = t; C[:, 3] = yosun
        s.p.setdefault(dugum, {}).setdefault(mat, []).append((V, N.astype(np.float32), U, C, T, s.etiket())); return s
    def etiket(s):
        """Parçanın hangi nesneye ait olduğu: (ad, numara). Düzenleyicideki nesne ağacı bundan çıkar.
        Betikteki bir yardımcı işlevin içindeyse (rahle, yigin...) o çağrı; `with k.yerde(...)` içindeyse o blok; değilse tek başına parça"""
        f, son = sys._getframe(2), None
        while f:
            a, y = f.f_code.co_name, f.f_code.co_filename
            if a in ('kur', '<module>') and not y.endswith(('ortak.py', 'yapi.py', 'esyalar.py', 'sdf.py')): break
            if not a.startswith('<') and not y.endswith(('ortak.py', 'sdf.py')): son = f
            f = f.f_back
        if son is not None and not son.f_code.co_filename.endswith(('yapi.py', 'esyalar.py')): k, ad = id(son), son.f_code.co_name; s._gor.setdefault(k, (son, ad, len(s._gor)))
        elif s.cad: k, ad = s.cad; s._gor.setdefault(k, (None, ad or (s.nes or 'parca'), len(s._gor)))
        else: k, ad = ('t', s._no, s.nes), s.nes or 'parca'; s._gor.setdefault(k, (None, ad, len(s._gor)))
        q = s._gor[k]; return q[1], q[2]
    cad = None # açık olan en dıştaki yerde bloğu: (anahtar, satırdaki açıklama)
    def dugum(s, ad, yer): s.yer[ad] = tuple(yer)       # hareketli parçanın menteşesi: köşeleri buna göre yereldir
    # ---- birleştirme, AO, yazma ----
    def topla(s, d):
        o = {}
        for m, l in s.p[d].items():
            n = np.cumsum([0] + [len(q[0]) for q in l[:-1]]); o[m] = [np.concatenate([q[i] for q in l]) for i in range(4)] + [np.concatenate([q[4] + k for q, k in zip(l, n)])]
        return o
    def bitir(s, ao=True, isin=22, menzil=1.1, zemin=True, blend=True):
        t0 = time.time(); D = {d: s.topla(d) for d in s.p}; r = np.random.default_rng(5)
        if ao:
            u = r.random((isin, 2)); fi = u[:, 0] * TAU; z = np.sqrt(1 - u[:, 1] * .97); q = np.sqrt(1 - z * z); yarim = np.stack([np.cos(fi) * q, np.sin(fi) * q, z], 1)
            for d in D:
                o = s.yer.get(d, (0, 0, 0)); P, F, k = [], [], 0
                for e, m in D.items():
                    if e not in (d, 'sabit', 'ic'): continue
                    w = np.asarray(s.yer.get(e, (0, 0, 0)), np.float32) - np.asarray(o, np.float32); ry = getattr(s, 'ryd', {}); q0 = roty(ry.get(d, 0)) # d'nin çerçevesinde
                    for V, N, U, C, T in m.values(): P.append(V if e == d else (V + w) @ q0); F.append(T + k); k += len(V)
                P, F = np.concatenate(P), np.concatenate(F)
                if zemin and s.zemin is not None and d == 'sabit': n = len(P); a = 60; P = np.concatenate([P, [[-a, s.zemin, -a], [a, s.zemin, -a], [a, s.zemin, a], [-a, s.zemin, a]]]); F = np.concatenate([F, [[n, n + 2, n + 1], [n, n + 3, n + 2]]])
                b = BVHTree.FromPolygons(P.tolist(), F.tolist(), all_triangles=True); atis = b.ray_cast
                for m, (V, N, U, C, T) in D[d].items():
                    # yakın köşeler aynı değeri paylaşır: hem hız hem yumuşaklık
                    K = np.round(np.concatenate([V / .05, N * 1.6], 1)).astype(np.int32); _, ilk, geri = np.unique(K, axis=0, return_index=True, return_inverse=True); A = np.ones(len(ilk), np.float32)
                    for j, i in enumerate(ilk.tolist()):
                        n = N[i]; x = np.array([0, 1, 0]) if abs(n[1]) < .9 else np.array([1, 0, 0]); tx = np.cross(x, n); tx /= np.linalg.norm(tx) + 1e-9; ty = np.cross(n, tx); Y = (yarim[:, :1] * tx + yarim[:, 1:2] * ty + yarim[:, 2:] * n).tolist(); p = (V[i] + n * .006).tolist(); h = 0.0
                        for y in Y:
                            c = atis(p, y, menzil)[3]
                            if c is not None: h += 1 - (c / menzil) ** .7 * .75
                        A[j] = 1 - h / isin
                    C[:, 0] = np.clip(A[geri.ravel()] * 1.12, .08, 1)
        s.yaz(D); print(f'{s.ad}: {sum(len(q[0]) for m in D.values() for q in m.values())} köşe, {sum(len(q[4]) for m in D.values() for q in m.values())} üçgen, {time.time() - t0:.1f} sn')
        if blend: s.blender(D)
        return s
    def yaz(s, D):
        """[u32 başlık boyu][json][veri] ; köşe: konum i16x4, normal i8x4, uv f16x2, renk u8x4 ; indis u16 ya da u32. Bütünü gzip"""
        B, J = bytearray(), {'d': {}, **({'ek': s.ek} if getattr(s, 'ek', None) else {})}
        def koy(a): B.extend(b'\0' * (-len(B) % 4)); o = len(B); B.extend(a.tobytes()); return o
        for d, m in D.items():
            J['d'][d] = {'yer': [round(float(v), 4) for v in s.yer.get(d, (0, 0, 0))], 'p': []}
            for ad, (V, N, U, C, T) in m.items():
                lo, hi = V.min(0), V.max(0); ol = np.maximum((hi - lo) / 65534, 1e-9); q = np.zeros((len(V), 4), np.int16); q[:, :3] = np.round((V - lo) / ol - 32767).astype(np.int16); n = np.zeros((len(V), 4), np.int8); n[:, :3] = np.round(np.clip(N, -1, 1) * 127); c = np.round(np.clip(C, 0, 1) * 255).astype(np.uint8); kis = len(V) < 65536
                J['d'][d]['p'].append({'m': ad, 'v': len(V), 't': int(T.size), 'lo': [round(float(v), 5) for v in lo], 'ol': [float(f'{v:.8g}') for v in ol], 'p': koy(q), 'n': koy(n), 'u': koy(U.astype(np.float16)), 'c': koy(c), 'i': koy(T.astype(np.uint16 if kis else np.uint32)), 'b': 2 if kis else 4})
        # nesneler: [ad, [[düğüm, malzeme, ilk köşe, köşe, ilk indis, indis], ...], kutunun ortası, kutunun boyu]
        L = {}
        for d, m in s.p.items():
            for mt, l in m.items():
                a = b = 0
                for q in l:
                    e = (d, 'd') if d not in ('sabit', 'ic') else q[5] if len(q) > 5 else ('parca', -1); o = L.setdefault(e, [[], [], []]); y = np.asarray(s.yer.get(d, (0, 0, 0)), np.float32); nv, nt = len(q[0]), int(q[4].size); g = o[0][-1] if o[0] else None
                    if g and g[0] == d and g[1] == mt and g[2] + g[3] == a: g[3] += nv; g[5] += nt
                    else: o[0].append([d, mt, a, nv, b, nt])
                    o[1].append(q[0].min(0) + y); o[2].append(q[0].max(0) + y); a += nv; b += nt
        J['n'] = [[e[0], o[0], [round(float(v), 3) for v in (np.min(o[1], 0) + np.max(o[2], 0)) / 2], [round(float(v), 3) for v in np.max(o[2], 0) - np.min(o[1], 0)]] for e, o in L.items()] if s.p else []
        h = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); h += b' ' * (-(4 + len(h)) % 4); y = KOK / 'model' / 'yer' / f'{s.ad}.bin.gz'; y.parent.mkdir(parents=True, exist_ok=True); y.write_bytes(gzip.compress(struct.pack('<I', len(h)) + h + bytes(B), 9, mtime=0)); print(f'  {y.name} {y.stat().st_size / 1024:.0f} KB')
    def blender(s, D):
        """Aynı modeli dokuları, güneşi ve kamerasıyla modeller/<ad>.blend olarak saklar (Blender'da z yukarı). Tek başına duran parçalar yan yana dizilir"""
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.filepaths.save_version = 0; sah = bpy.context.scene; yol = KOK / 'modeller'; yol.mkdir(exist_ok=True); M = {}; ana = bpy.data.collections.new(s.ad); sah.collection.children.link(ana); ryd = getattr(s, 'ryd', {})
        dun = {d: {ad: ((V @ roty(ryd.get(d, 0)).T + np.asarray(s.yer.get(d, (0, 0, 0)), np.float32)), N @ roty(ryd.get(d, 0)).T, U, C, T) for ad, (V, N, U, C, T) in m.items()} for d, m in D.items()}; kutu = lambda d: (np.min([q[0].min(0) for q in dun[d].values()], 0), np.max([q[0].max(0) for q in dun[d].values()], 0))
        tek = [d for d in dun if d not in ('sabit', 'ic') and not np.any(np.asarray(s.yer.get(d, (0, 0, 0))))]; kay = {}
        if len(tek) > 1 or (tek and 'sabit' in dun):
            K = {d: kutu(d) for d in tek}; en = max(3.2, math.sqrt(sum(float((b - a)[0] + .4) * float((b - a)[2] + .4) for a, b in K.values())) * 1.5); x = z = sat = 0.0; z = float(kutu('sabit')[1][2]) + 1.2 if 'sabit' in dun else 0.0; x0 = float(kutu('sabit')[0][0]) if 'sabit' in dun else 0.0; en = max(en, float((kutu('sabit')[1] - kutu('sabit')[0])[0])) if 'sabit' in dun else en
            for d in sorted(tek, key=lambda d: -float((K[d][1] - K[d][0])[1])):
                a, b = K[d]; w, dz = float(b[0] - a[0]), float(b[2] - a[2])
                if x and x + w > en: x = 0.0; z += sat + .35 * max(1, sat) ** .5; sat = 0.0
                kay[d] = np.array([x0 + x - a[0], 0, z - a[2]], np.float32); x += w + max(.12, .25 * w); sat = max(sat, dz)
        for d, m in dun.items():
            kol = bpy.data.collections.new(d); ana.children.link(kol)
            for ad, (V, N, U, C, T) in m.items():
                w = V + kay.get(d, 0); me = bpy.data.meshes.new(f'{d}_{ad}'); me.from_pydata(np.stack([w[:, 0], -w[:, 2], w[:, 1]], 1).tolist(), [], T.tolist()); uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', U[T.ravel()].ravel()); ca = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([np.repeat(C[:, :1], 3, 1), np.ones((len(C), 1), np.float32)], 1).ravel())
                me.normals_split_custom_set_from_vertices(np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1).tolist()); mt = M.get(ad) or M.setdefault(ad, malzeme(ad)); me.materials.append(mt); o = bpy.data.objects.new(f'{d}_{ad}', me); kol.objects.link(o)
        # güneş, gök ve kamera: dosya açılınca F12 ile hemen resim alınır
        g = bpy.data.lights.new('Güneş', 'SUN'); g.energy, g.angle, g.color = 3.6, .05, (1, .93, .82); go = bpy.data.objects.new('Güneş', g); go.rotation_euler = (.85, .12, .75); sah.collection.objects.link(go); w = bpy.data.worlds.new('Gök'); w.use_nodes = True; sah.world = w; bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value, bg.inputs[1].default_value = (.42, .52, .68, 1), .75
        A = [kutu(d) if d not in kay else tuple(q + kay[d] for q in kutu(d)) for d in dun if ('sabit' not in dun or d in ('sabit', 'ic'))]; lo, hi = np.min([a[0] for a in A], 0), np.max([a[1] for a in A], 0); c = (lo + hi) / 2; yon = np.asarray(getattr(s, 'bak', (.75, .42, .9)), np.float32); yon /= np.linalg.norm(yon)
        km = bpy.data.cameras.new('Kamera'); km.angle = math.radians(38); km.clip_start = .01; ko = bpy.data.objects.new('Kamera', km); sah.collection.objects.link(ko); sah.camera = ko; sag = np.cross([0, 1, 0], yon); sag /= np.linalg.norm(sag); ust = np.cross(yon, sag); P = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]) - c; tx, ty = math.tan(math.radians(19)), math.tan(math.radians(19)) * 9 / 16; u = max(max(abs(p @ sag) / tx, abs(p @ ust) / ty) + p @ yon for p in P) * 1.04; k = c + yon * u; zb = mathutils.Vector((float(yon[0]), float(-yon[2]), float(yon[1]))); ko.location = (float(k[0]), float(-k[2]), float(k[1])); ko.rotation_euler = zb.to_track_quat('Z', 'Y').to_euler()
        if s.zemin is not None and 'sabit' in dun:
            r = float(np.linalg.norm(hi - lo)) * 3; me = bpy.data.meshes.new('Zemin'); me.from_pydata([(c[0] - r, -c[2] - r, s.zemin - .02), (c[0] + r, -c[2] - r, s.zemin - .02), (c[0] + r, -c[2] + r, s.zemin - .02), (c[0] - r, -c[2] + r, s.zemin - .02)], [], [(0, 1, 2, 3)]); zm = bpy.data.materials.new('Zemin'); zm.use_nodes = True; zm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.055, .05, .035, 1); zm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; me.materials.append(zm); sah.collection.objects.link(bpy.data.objects.new('Zemin', me))
        sah.render.resolution_x, sah.render.resolution_y = 1280, 720; sah.render.engine = 'CYCLES'; sah.cycles.samples = 48; bpy.ops.file.make_paths_relative() if False else None; bpy.ops.wm.save_as_mainfile(filepath=str(yol / f'{s.ad}.blend'), compress=True, relative_remap=True)
RENK = {'mum': (.42, .38, .28), 'gece': (.02, .03, .05), 'kandil': (.9, .6, .3), 'cam_sicak': (.8, .45, .15), 'vitray': (.3, .12, .2), 'vitray_dis': (.8, .4, .3), 'cini2': (.05, .20, .22), 'hali2': (.03, .10, .06), 'kubbe': (.5, .45, .38), 'boya_yesil': (.03, .12, .08), 'talas': (.17, .12, .07), 'siva': (.36, .34, .30), 'cini': (.05, .10, .28), 'hali': (.22, .03, .025), 'ot': (.10, .09, .04), 'kursun': (.12, .125, .13), 'boya_k2': (.2, .03, .025), 'kiremit': (.30, .11, .06), 'kor': (.9, .2, .03), 'boya_s2': (.35, .22, .03), 'kesit2': (.24, .165, .10), 'karanlik': (0, 0, 0), 'kilim': (.25, .05, .03), 'siyah': (.012, .013, .015), 'deri': (.07, .04, .022), 'ceket': (.045, .052, .034), 'kereste': (.105, .072, .045), 'kereste2': (.20, .145, .095), 'kabuk': (.07, .05, .036), 'kesit': (.26, .19, .12), 'tas': (.16, .15, .135), 'harc': (.10, .092, .08), 'tugla': (.24, .085, .05), 'sac': (.13, .125, .12), 'demir': (.03, .029, .028), 'pas': (.13, .05, .02), 'celik': (.5, .5, .52), 'pirinc': (.45, .30, .10), 'bez': (.075, .082, .055), 'bez2': (.13, .085, .05), 'cuval': (.24, .19, .12), 'mermer': (.22, .215, .20), 'beton': (.16, .155, .145), 'cam': (.02, .03, .035), 'boya_k': (.27, .035, .02), 'boya_y': (.05, .085, .06), 'boya_s': (.42, .28, .04), 'boya_g': (.13, .15, .145), 'porselen': (.13, .035, .015), 'kemik': (.42, .37, .28), 'toprak': (.045, .03, .02), 'kagit': (.45, .40, .30), 'halat': (.23, .17, .09), 'komur': (.012, .011, .011), 'hartama': (.085, .068, .052)}
MALZ = json.loads((KOK / 'modeller' / 'dokular' / 'malzeme.json').read_text(encoding='utf-8')) if (KOK / 'modeller' / 'dokular' / 'malzeme.json').exists() else {}
def malzeme(ad):
    """Oyundaki malzemenin Blender karşılığı: renk ve kabartma dokusu, örtülme gölgesi (AO)"""
    m = bpy.data.materials.new(ad); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n.get('Principled BSDF'); q = MALZ.get(ad) or {'renk': RENK.get(ad, (.3, .3, .3)), 'puruz': .75, 'metal': 0}; rk = (*q['renk'], 1); b.inputs['Roughness'].default_value = q['puruz']; b.inputs['Metallic'].default_value = q['metal']; b.inputs['Base Color'].default_value = rk; m.diffuse_color = (*[max(.02, c) for c in RENK.get(ad, q['renk'])], 1)
    def dugum(tur, x, y, **e):
        d = n.new(tur); d.location = (x, y); [setattr(d, a, v) for a, v in e.items()]; return d
    ao = dugum('ShaderNodeVertexColor', -900, -120, layer_name='AO'); carp = dugum('ShaderNodeMix', -280, 160, data_type='RGBA', blend_type='MULTIPLY'); carp.inputs[0].default_value = 1; carp.inputs[6].default_value = rk; l.new(ao.outputs[0], carp.inputs[7]); l.new(carp.outputs[2], b.inputs['Base Color'])
    if q.get('doku'):
        uv = dugum('ShaderNodeUVMap', -1300, 100, uv_map='UV'); har = dugum('ShaderNodeMapping', -1120, 100); har.inputs['Scale'].default_value = (*q['olcek'], 1); l.new(uv.outputs[0], har.inputs[0]); D = KOK / 'modeller' / 'dokular'
        def resim(dosya, x, y, veri):
            i = bpy.data.images.get(dosya) or bpy.data.images.load(str(D / dosya)); i.name = dosya; i.colorspace_settings.name = 'Non-Color' if veri else 'sRGB'; i.filepath = '//dokular/' + dosya; t = dugum('ShaderNodeTexImage', x, y, image=i); l.new(har.outputs[0], t.inputs[0]); return t
        r = resim(q['doku'] + '.jpg', -900, 240, False); c2 = dugum('ShaderNodeMix', -560, 240, data_type='RGBA', blend_type='MULTIPLY'); c2.inputs[0].default_value = 1; c2.inputs[7].default_value = rk; l.new(r.outputs[0], c2.inputs[6]); l.new(c2.outputs[2], carp.inputs[6]); k = resim(q['doku'] + '-normal.jpg', -900, -320, True); nm = dugum('ShaderNodeNormalMap', -560, -320); nm.uv_map = 'UV'; l.new(k.outputs[0], nm.inputs['Color']); l.new(nm.outputs[0], b.inputs['Normal'])
    if q.get('isik') or q.get('duz'): b.inputs['Emission Color'].default_value = (*(q.get('isik') or q['renk']), 1); b.inputs['Emission Strength'].default_value = 1
    return m

# ---------- temel biçimler: (V, F, U) ----------
def kesit_pah(w, h, c):
    a, b = w / 2, h / 2; c = min(c, a * .9, b * .9); return np.array([[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], np.float32)
def kesit_daire(r, n): a = np.arange(n) / n * TAU; return np.stack([np.cos(a), np.sin(a)], 1).astype(np.float32) * r
def uzat(K, L, seg=1, sekil=None, u0=None, kapak=True):
    """2B kesit (z, y) x ekseni boyunca uzar. sekil(P halka noktaları (n,3), t) -> yeni noktalar. Dönen: gövde ve kapaklar ayrı"""
    n = len(K); X = np.linspace(-L / 2, L / 2, seg + 1); cev = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(K, -1, 0) - K, axis=1))]); V, U, F = [], [], []; du, dv = (R(0, 9), R(0, 9)) if u0 is None else u0
    for i, x in enumerate(X):
        p = np.stack([np.full(n + 1, x), np.append(K[:, 1], K[0, 1]), np.append(K[:, 0], K[0, 0])], 1).astype(np.float32); p = sekil(p, i / seg) if sekil else p; V.append(p); U.append(np.stack([np.full(n + 1, x + du), cev + dv], 1))
    for i in range(seg):
        for j in range(n): a = i * (n + 1) + j; F.append((a, a + n + 1, a + n + 2, a + 1))
    V, U = np.concatenate(V), np.concatenate(U); K2 = []
    if kapak:
        for i, ters in ((0, False), (seg, True)):
            p = V[i * (n + 1):i * (n + 1) + n]; q = p[:, [2, 1]] - p[:, [2, 1]].mean(0); f = tuple(range(n)); K2.append((p.copy(), [f[::-1] if ters else f], q))
    return (V, F, U), K2
class _Cerceve:
    def __init__(s, M, q, t, d): s.M, s.q, s.t, s.d = M, np.asarray(q, np.float32), np.asarray(t, np.float32), d
    def __enter__(s):
        if s.M.cad is None and s.d is None: # adı, satırın sonundaki açıklamadan
            import linecache
            f = sys._getframe(1); x = linecache.getline(f.f_code.co_filename, f.f_lineno); ac = x.rsplit(' # ', 1)[1].strip() if ' # ' in x else ''; s.M._no += 1; s.M.cad = (('y', s.M._no), ac.split(':')[0].split(',')[0][:40] if ac else None); s.acan = True
        s.e = (s.M.sim, s.M.cer); s.M.cer = s.M.cer + [(s.q, s.t)] if s.d is None else [(s.q, s.t)]; s.M.sim = s.d or s.M.sim; return s
    acan = False
    def __exit__(s, *a):
        s.M.sim, s.M.cer = s.e
        if s.acan: s.M.cad = None; s.acan = False
def _adli(ad, f):
    """Kur ve Esya'nın her yöntemi: en dıştaki çağrı, içinde koyduğu parçalara adını verir"""
    def w(s, *a, **k):
        M = s.M
        if M.nes: return f(s, *a, **k)
        M._no += 1; M.nes = ad
        try: return f(s, *a, **k)
        finally: M.nes = None
    w.__name__, w.__doc__ = f.__name__, f.__doc__; return w
class _Adla(type):
    def __new__(c, ad, ust, ic): return super().__new__(c, ad, ust, {k: _adli(k, v) if callable(v) and not k.startswith('_') and k not in ('yerde', 'parca') and type(v).__name__ == 'function' else v for k, v in ic.items()})
class Kur(metaclass=_Adla):
    """Modele parça koyan üst düzey işlevler"""
    def __init__(s, M): s.M = M
    def yerde(s, yer=(0, 0, 0), ry=0.0, don=None): """with: içindeki her parça bu yere ve yöne taşınır"""; return _Cerceve(s.M, roty(ry) if don is None else don, yer, None)
    def parca(s, ad, yer, ry=0.0): """with: hareketli parça; koordinatlar menteşeye göredir"""; s.M.yer[ad] = tuple(float(v) for v in yer); s.M.ryd = {**getattr(s.M, 'ryd', {}), ad: ry}; return _Cerceve(s.M, np.eye(3), (0, 0, 0), ad)
    def _uz(s, K, L, seg, sekil, yer, don, mat, kes, dugum, ton, yosun, kapak=True, kesolc=2.2):
        g, kp = uzat(K, L, seg, sekil, kapak=kapak); t = R() if ton is None else ton; s.M.ekle(*g, mat, dugum, yer, don, t, yosun)
        for V, F, q in kp: s.M.ekle(V, F, q * kesolc + .5 + (np.array([R(-.3, .3), R(-.3, .3)]) if len(K) == 8 else 0), kes or mat, dugum, yer, don, t, yosun)
    def tahta(s, L, w, t, yer, don=None, mat='kereste', dugum='sabit', seg=None, egri=1.0, ton=None, yosun=0.0, kes='kesit', pah=None):
        """Biçilmiş tahta: x boyunca L, z boyunca en w, kalınlık t (y). Pahlı, biraz çarpık"""
        seg = seg or max(1, min(5, round(L / .8))); a, b, c, k = R(-1, 1) * .006 * egri, R(-1, 1) * .01 * egri, R(-1, 1) * .012 * egri, R(0, 99)
        def sek(p, u): v = u * 2 - 1; q = p.copy(); y, z = p[:, 1], p[:, 2]; o = c * v; q[:, 1] = y * math.cos(o) - z * math.sin(o) + a * (1 - v * v) * L * .5; q[:, 2] = y * math.sin(o) + z * math.cos(o) + b * (1 - v * v) * L * .35; q[:, 1:] += np.array([[mn.noise((u * L * 2 + k, i * .7, 1)), mn.noise((u * L * 2 + k, i * .7, 9))] for i in range(len(p))]) * .0022 * egri; q[-1] = q[0]; return q
        s._uz(kesit_pah(w, t, pah or min(.006, t * .28)), L, seg, sek, yer, don, mat, kes, dugum, ton, yosun)
    def kiris(s, L, w, h, yer, don=None, mat='kereste', dugum='sabit', ton=None, yosun=0.0, seg=None):
        """Balta izli kalın kiriş"""
        k = R(0, 99); seg = seg or max(2, min(8, round(L / .55)))
        def sek(p, u): q = p.copy(); q[:, 1:] *= 1 + np.array([mn.noise((u * L * 1.9 + k, j * .9, 3)) for j in range(len(p))])[:, None] * .055; q[:, 1] += mn.noise((u * L * .5 + k, 5, 5)) * .012; q[:, 2] += mn.noise((u * L * .5 + k, 8, 8)) * .012; q[-1] = q[0]; return q
        s._uz(kesit_pah(w, h, min(w, h) * .11), L, seg, sek, yer, don, mat, 'kesit', dugum, ton, yosun)
    def dikme(s, h, w, d, yer, mat='kereste', dugum='sabit', ton=None, yosun=0.0, don=None): D = rotz(PI / 2); s.kiris(h, d, w, (yer[0], yer[1] + h / 2, yer[2]), D if don is None else np.asarray(don) @ D, mat, dugum, ton, yosun)
    def arada(s, a, b, w, h, mat='kereste', dugum='sabit', tur='kiris', ton=None, yosun=0.0, ek=0.0, yukari=(0, 1, 0)):
        """İki nokta arasına kiriş ya da tahta"""
        a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); d = b - a; L = float(np.linalg.norm(d)) + ek; (s.kiris if tur == 'kiris' else s.tahta)(L, w, h, (a + b) / 2, yonel(d, yukari), mat, dugum, ton=ton, yosun=yosun)
    def tomruk(s, L, r0, r1, yer, don=None, dugum='sabit', n=11, seg=None, mat='kabuk', ton=None, yosun=0.0, budak=1.0):
        k = R(0, 99); seg = seg or max(2, min(7, round(L / .5))); e = R(-.02, .02)
        def sek(p, u): q = p.copy(); r = (r0 + (r1 - r0) * u); g = np.array([mn.noise((u * L * 1.4 + k, math.cos(j / n * TAU) * 1.1, math.sin(j / n * TAU) * 1.1)) for j in range(len(p))]); q[:, 1:] *= (r * (1 + g * .13 * budak))[:, None]; q[:, 1] += e * L * (1 - (2 * u - 1) ** 2); q[-1] = q[0]; return q
        s._uz(kesit_daire(1.0, n), L, seg, sek, yer, don, mat, 'kesit', dugum, ton, yosun, kesolc=.46 / max(r0, r1))
    def kutu(s, w, h, d, yer, don=None, mat='demir', dugum='sabit', pah=.006, ton=None, yosun=0.0, uv=1.0):
        """Pahlı kutu: her yüzün kendi köşeleri vardır, kenarlar yuvarlak parlar"""
        a, b, c = w / 2, h / 2, d / 2; p = min(pah, a * .8, b * .8, c * .8); V, U, F, G = [], [], [], {}; du = np.array([R(0, 9), R(0, 9)])
        for ek in range(3):
            e1, e2 = (ek + 1) % 3, (ek + 2) % 3; H = [a, b, c]
            for yn in (-1, 1):
                ix = len(V)
                for s1, s2 in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    v = [0, 0, 0]; v[ek] = yn * H[ek]; v[e1] = s1 * (H[e1] - p); v[e2] = s2 * (H[e2] - p); G[(ek, yn, s1, s2)] = len(V); V.append(v); q = {0: (v[2], v[1]), 1: (v[0], v[2]), 2: (v[0], v[1])}[ek]; U.append(np.array(q) * uv + du)
                f = (ix, ix + 1, ix + 2, ix + 3); F.append(f if yn > 0 else f[::-1])
        for ek in range(3): # kenar pahları
            e1, e2 = (ek + 1) % 3, (ek + 2) % 3
            for y1 in (-1, 1):
                for y2 in (-1, 1):
                    q = [G[(e1, y1, y2, -1)], G[(e1, y1, y2, 1)], G[(e2, y2, 1, y1)], G[(e2, y2, -1, y1)]]; F.append(tuple(q) if y1 * y2 < 0 else tuple(q[::-1]))
        for x in (-1, 1):
            for y in (-1, 1):
                for z in (-1, 1): q = (G[(0, x, y, z)], G[(1, y, z, x)], G[(2, z, x, y)]); F.append(q if x * y * z > 0 else q[::-1])
        s.M.ekle(V, F, U, mat, dugum, yer, don, ton, yosun)
    def torna(s, prof, yer, don=None, mat='demir', dugum='sabit', n=20, ton=None, yosun=0.0, aci=TAU, uv=1.0, ovl=None):
        """Profil [(yarıçap, yükseklik), ...] y ekseni çevresinde döner"""
        P = np.asarray(prof, np.float32); m = len(P); boy = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); A = np.linspace(0, aci, n + 1); V, U, F = [], [], []; du = R(0, 5)
        for j, a in enumerate(A):
            k = 1 if ovl is None else ovl(a)
            for i in range(m): V.append((math.cos(a) * P[i, 0] * k, P[i, 1], math.sin(a) * P[i, 0])); U.append((a * max(P[:, 0].max(), .02) * uv + du, boy[i] * uv))
        for j in range(n):
            for i in range(m - 1):
                a = j * m + i; q = (a, a + 1, a + m + 1, a + m)
                if P[i, 0] < 1e-5: q = (a, a + 1, a + m + 1)
                elif P[i + 1, 0] < 1e-5: q = (a, a + 1, a + m)
                F.append(q)
        a, b = P[:-1], P[1:]; h = float(((a[:, 0] ** 2 + a[:, 0] * b[:, 0] + b[:, 0] ** 2) * (b[:, 1] - a[:, 1])).sum()); duz = abs(h) < 1e-9 # profil hangi yönde çizilirse çizilsin yüzler dışarı, düz diskler yukarı bakar
        if h < 0 and not duz or duz and P[-1, 0] > P[0, 0]: F = [f[::-1] for f in F]
        s.M.ekle(V, F, U, mat, dugum, yer, don, ton, yosun)
    def hortum(s, N, r, mat='demir', dugum='sabit', n=8, ton=None, yer=(0, 0, 0), don=None, sivri=None, yosun=0.0, burgu=0.0):
        """Noktalar boyunca boru: kablo, halat, kol, kulp"""
        N = np.asarray(N, np.float32); m = len(N); T = np.gradient(N, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; u = np.array([0, 1, 0], np.float32) if abs(T[0][1]) < .9 else np.array([1, 0, 0], np.float32); V, U, F, y = [], [], [], 0.0; du = R(0, 5)
        for i in range(m):
            u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u) + 1e-9; w = np.cross(T[i], u); q = r * (1 if sivri is None else sivri(i / (m - 1)))
            if i: y += float(np.linalg.norm(N[i] - N[i - 1]))
            for j in range(n + 1): a = j / n * TAU + burgu * i; V.append(N[i] + (u * math.cos(a) + w * math.sin(a)) * q); U.append((y + du, j / n * TAU * r))
        for i in range(m - 1):
            for j in range(n): a = i * (n + 1) + j; F.append((a, a + n + 1, a + n + 2, a + 1))
        for i, t in ((0, 0), (m - 1, 1)): f = tuple(i * (n + 1) + j for j in range(n)); F.append(f[::-1] if t else f)
        s.M.ekle(V, [f[::-1] for f in F], U, mat, dugum, yer, don, ton, yosun)
    def cubuk(s, a, b, r, mat='demir', dugum='sabit', n=8, ton=None, r2=None): a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); s.hortum([a, a * .5 + b * .5, b], r, mat, dugum, n, ton, sivri=None if r2 is None else (lambda t: 1 + (r2 / r - 1) * t))
    def kaya(s, r, yer, olc=(1, 1, 1), don=None, mat='tas', dugum='sabit', bol=2, pur=.22, ton=None, yosun=0.3, duz=.0):
        """Kırık kaya: ikosahedron, iki ölçekli gürültü, birkaç düz yüz"""
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=bol, radius=1.0); b.verts.ensure_lookup_table(); V = np.array([v.co[:] for v in b.verts], np.float32); F = [tuple(v.index for v in f.verts) for f in b.faces]; b.free(); k = R(0, 99); V *= (1 + gur(V, 1.1, k) * pur * 1.6 + gur(V, 2.7, k + 7) * pur * .7)[:, None]
        for _ in range(5): d = rg.normal(size=3); d /= np.linalg.norm(d); h = R(.62, .86); e = np.maximum(V @ d - h, 0); V -= np.outer(e * .85, d)
        V = V * np.asarray(olc) * r; s.M.ekle(V, F, kutu_uv(V), mat, dugum, yer, don, ton, yosun)
    def civi(s, yer, yon=(0, 1, 0), r=.007, dugum='sabit', mat='demir'): n = 5; s.M.ekle([(0, r * .5, 0)] + [(math.cos(i / n * TAU) * r, 0, math.sin(i / n * TAU) * r) for i in range(n)], [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], [(0, 0)] * (n + 1), mat, dugum, yer, yonel(yon) @ rotz(-PI / 2), .4)
    def yuzey(s, f, nu, nv, mat, dugum='sabit', yer=(0, 0, 0), don=None, ton=None, yosun=0.0, uv=1.0, iki=False, kal=0.0, kay=True):
        """Parametrik yüzey: f(u, v) -> (x, y, z). iki: arkası da çizilir; kal: kalınlık"""
        V = np.array([f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)], np.float32); g = V.reshape(nv + 1, nu + 1, 3); lu = np.concatenate([np.zeros((nv + 1, 1)), np.cumsum(np.linalg.norm(np.diff(g, axis=1), axis=2), 1)], 1); lv = np.concatenate([np.zeros((1, nu + 1)), np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=2), 0)], 0); U = np.stack([lu.ravel(), lv.ravel()], 1) * uv + ([R(0, 5), R(0, 5)] if kay else [0, 0]); F = [(i + j * (nu + 1), i + 1 + j * (nu + 1), i + 1 + (j + 1) * (nu + 1), i + (j + 1) * (nu + 1)) for j in range(nv) for i in range(nu)]; t = R() if ton is None else ton; du, dv = np.gradient(g, axis=1), np.gradient(g, axis=0); n = np.cross(du, dv); o = n.reshape(-1, 3).sum(0); L = np.linalg.norm(n, axis=2).sum()
        if o[1] < -.12 * L: F = [q[::-1] for q in F]; n = -n # örtü gibi yüzeyler hep yukarı bakar
        s.M.ekle(V, F, U, mat, dugum, yer, don, t, yosun)
        if iki or kal: # ikinci yüz
            n = n / (np.linalg.norm(n, axis=2, keepdims=True) + 1e-9); s.M.ekle(V - n.reshape(-1, 3) * max(kal, .002), [q[::-1] for q in F], U, mat, dugum, yer, don, t, yosun)
def kutu_uv(V, k=1.0):
    """Noktaların baskın yönüne göre düzlemsel uv"""
    n = np.abs(V) / (np.abs(V).max(0) + 1e-9); a = n.argmax(1); o = np.array([R(0, 9), R(0, 9)]); return np.where((a == 0)[:, None], V[:, [2, 1]], np.where((a == 1)[:, None], V[:, [0, 2]], V[:, [0, 1]])) * k + o
