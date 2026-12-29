"""Fragmanın ayna çekimi: sürücünün gözünden dikiz aynası. Ayna gerçekten yansıtır (bombeli cam, Cycles).
  python ayna_sahne.py <çıktı klasörü> <ilk> <son> [genişlik] [örnek]      kare = 24'te bir saniye, 122 kare
Eksenler oyununki gibi: x sağ, y yukarı, z arkaya (sürücüye doğru); birim metre. Sürücünün gözü (-.36, 1.17, 0), ayna (0, 1.20, -.42)."""
import os
from PIL import Image, ImageDraw, ImageFilter
from kafalar import *
from eller import el, kol, birim
CIK = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ayna'); ILK, SON = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 122); GEN = int(sys.argv[4]) if len(sys.argv) > 4 else 1920; ORN = int(sys.argv[5]) if len(sys.argv) > 5 else 40; DIK = bool(os.environ.get('DIK'))
GOZ, AYN = np.array([-.36, 1.17, 0]), np.array([0, 1.20, -.42]); A0, A1 = -40.6, -19.0 # ayna açısı: kendini gösterir, arkayı gösterir
Z = lambda v: Vector((float(v[0]), float(-v[2]), float(v[1])))
def ar(a, b, t): return float(ss(a, b, np.float64(t)))
def anahtar(t, L):
    for (a, x), (b, y) in zip(L, L[1:]):
        if t < b: return x + (y - x) * ar(a, b, t) if t > a else x
    return L[-1][1]
# ---- zaman ----
def donus(t): # aynanın dönüşü 0..1: önce hızlı çevirir, sonra küçük bir düzeltme
    return .86 * ar(1.98, 2.52, t) + .20 * ar(2.50, 2.78, t) - .06 * ar(2.80, 2.98, t)
FLAS = [(3.46, 3.58, .55), (3.62, 3.67, .35), (3.92, 4.30, 1.0), (4.55, 4.96, 1.25)] # kırmızı ışık: baş, son, güç
def kirmizi(t):
    g = 0
    for a, b, k in FLAS:
        if a <= t < b: g = k * (.80 + .20 * math.sin((t - a) * 88)) * min(1, (t - a) / .03 + .35)
    return g
def titre(t, k): return np.array([mn.noise((t * 7.1, k, .3)), mn.noise((t * 8.3, k + 9, 1.7)), mn.noise((t * 6.7, k + 23, 4.1))])
# ---- araçlar ----
def nesne(ad, V, T, mat, N=None, U=None, C=None, kol=None):
    V = np.asarray(V, np.float32); T = np.asarray(T)
    if N is not None and T.ndim == 2 and T.shape[1] == 3 and float((np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]) * np.asarray(N)[T[:, 0]]).sum()) < 0: T = T[:, ::-1] # yüzler dışarı baksın
    me = bpy.data.meshes.new(ad); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], np.asarray(T).tolist())
    if U is not None: u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', np.asarray(U, np.float32)[np.asarray(T).ravel()].ravel())
    if C is not None: a = me.color_attributes.new('Renk', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.asarray(C, np.float32).ravel()); b = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); b.data.foreach_set('color', np.ones(len(V) * 4, np.float32))
    if N is not None: me.normals_split_custom_set_from_vertices(np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1).tolist())
    else: me.shade_smooth()
    me.materials.append(mat); o = bpy.data.objects.new(ad, me); (kol or bpy.context.scene.collection).objects.link(o); return o
def kutup(ad, w, h, d, yer, mat, pah=.02, don=None, seg=4):
    """Yuvarlatılmış kutu"""
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts); bmesh.ops.bevel(b, geom=list(b.edges), offset=pah, segments=seg, profile=.5, affect='EDGES'); me = bpy.data.meshes.new(ad); b.to_mesh(me); b.free(); me.shade_smooth(); me.materials.append(mat); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o); o.location = Z(yer); o.rotation_euler = don or (0, 0, 0); return o
def mt(ad, renk, puruz, metal=0, **k):
    m = bpy.data.materials.new(ad); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*renk, 1); b.inputs['Roughness'].default_value = puruz; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def kabart(m, olcek, guc, ayrinti=6): n, l = m.node_tree.nodes, m.node_tree.links; t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = olcek; t.inputs['Detail'].default_value = ayrinti; b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = guc; b.inputs['Distance'].default_value = .002; l.new(t.outputs[0], b.inputs['Height']); l.new(b.outputs[0], n['Principled BSDF'].inputs['Normal']); return m
def isik(ad, yer, hedef, renk, w, h, guc): l = bpy.data.lights.new(ad, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.color, l.energy = w, h, renk, guc; o = bpy.data.objects.new(ad, l); o.location = Z(yer); o.rotation_euler = (Z(hedef) - o.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); o.visible_camera = o.visible_glossy = False; return o
def yayan(ad, resim, guc): # kendi ışığıyla görünen düz resim
    m = bpy.data.materials.new(ad); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); e, o, i = n.new('ShaderNodeEmission'), n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeTexImage'); i.image = resim; i.extension = 'EXTEND'; e.inputs[1].default_value = guc; l.new(i.outputs[0], e.inputs[0]); l.new(e.outputs[0], o.inputs[0]); return m, e, i
def dortgen(ad, a, b, c, d, mat): return nesne(ad, [a, b, c, d], [(0, 1, 2, 3)], mat, U=np.array([(0, 0), (1, 0), (1, 1), (0, 1)]))
# ---- orman: sisin içinde akan gövdeler, hareketten yatay sürülmüş ----
def dal_kalibi(r): # 6 m eninde, 16 m boyunda çam: altı çıplak gövde, üstte aşağı sarkan iğneli dallar, uca doğru kısalır
    I = Image.new('L', (240, 640), 0); c = ImageDraw.Draw(I); gv = r.uniform(4, 7); c.polygon([(120 - gv, 640), (120 + gv, 640), (121, 4), (119, 4)], fill=255); y = r.uniform(10, 26); alt = r.uniform(430, 600)
    while y < alt:
        for yan in (-1, 1):
            if r.random() < .16: continue
            L = r.uniform(34, 108) * min(1, .16 + y / 210); sark = r.uniform(.18, .62); u = 120.; v = y + r.uniform(-7, 7)
            for k in range(9):
                q = (k + 1) / 9; un = 120 + yan * L * q; vn = v + L * sark * q ** 1.5; kal = (1 - q) * 7 + 3.5; c.line([(u, v if k == 0 else vo), (un, vn)], fill=235, width=max(1, int(3 - 2 * q)))
                for _ in range(4): a, b = un - yan * r.uniform(0, L / 9), vn + r.uniform(-2, 3); c.polygon([(a, b), (a + yan * r.uniform(5, 13), b + r.uniform(3, 9)), (a - yan * 2, b + kal * r.uniform(.8, 1.9))], fill=int(r.uniform(150, 240)))
                u, vo = un, vn
        y += r.uniform(15, 44)
    return I.filter(ImageFilter.GaussianBlur(1.1))
class Orman:
    """Yol kenarındaki orman. Her şey yalnız zamana bağlı: aynı t, aynı görüntü"""
    def __init__(s, tohumu, yon, w=1100, h=460):
        r = np.random.default_rng(tohumu); s.w, s.h, s.yon = w // 2, h // 2, yon; n = 300; s.x = r.uniform(3.6, 40, n) * r.choice((-1, 1), n); s.z = r.uniform(0, 160, n); s.g = r.uniform(.12, .30, n); s.k = r.uniform(.0, .8, n); s.kal = [dal_kalibi(r) for _ in range(7)]; s.ki = r.integers(0, 7, n); s.oy = r.uniform(.8, 1.25, n); s.boy = (h, w)
        s.pus = np.clip(.62 + .5 * nd.gaussian_filter(r.standard_normal((s.h, s.w * 3)), (16, 46)) * 32, .12, 1.4)
    def kare(s, t, alt=6, sicak=0):
        """Bakış yönü: önden yon derece sağa (ön cam) ya da arkaya. Görüntü doğrusal ışık"""
        H = np.zeros((s.h, s.w), np.float32); f = s.w * .62; c, q = math.cos(math.radians(s.yon)), math.sin(math.radians(s.yon)); X = np.arange(s.w); zem = np.linspace(1, 0, s.h)[:, None]; dik = .30 + .70 * np.clip(1.18 - np.abs(zem - .36) * 1.45, 0, 1); kay = int(t * 46) % (s.w * 2); pus = s.pus[:, kay:kay + s.w]; pus = np.pad(pus, ((0, 0), (0, s.w - pus.shape[1])), 'edge') if pus.shape[1] < s.w else pus; ufuk = s.h * .70
        for a in range(alt):
            tt = t + (a + .5) / alt / 54; z = (s.z - tt * 15.5) % 160 - 30; u = s.x * c - z * q; v = s.x * q + z * c; m = np.nonzero((v > 1.7) & (np.abs(u) < v * .92 + 3))[0]; m = m[np.argsort(-v[m])]; G = np.ones((s.h, s.w), np.float32) * pus * dik; sut = np.ones(s.w, np.float32); uzak = True
            for i in m:
                x, vv = s.w / 2 + f * u[i] / v[i], v[i]; sis = math.exp(-vv / 15); ton = (1 - sis ** .55 * (1 - .25 * s.k[i])) * .9
                if vv > 24:
                    w = f * s.g[i] / vv; l = np.clip((w - np.abs(X - x)) / max(1.0, w * .3) + .5, 0, 1); sut = sut * (1 - l) + ton * l; continue
                if uzak: G *= sut[None]; uzak = False
                b = f / vv / 40 * s.oy[i]; ew, eh = max(4, int(240 * b)), max(6, int(640 * b)); x0, y0 = int(x - ew / 2), int(ufuk + 1.2 * f / vv - eh); ax, ay, bx, by = max(0, x0), max(0, y0), min(s.w, x0 + ew), min(s.h, y0 + eh)
                if bx <= ax or by <= ay: continue
                k = 1 / b; M = np.asarray(s.kal[s.ki[i]].resize((bx - ax, by - ay), Image.BILINEAR, box=((ax - x0) * k, (ay - y0) * k, min(240, (bx - x0) * k), min(640, (by - y0) * k))), np.float32) / 255
                D = G[ay:by, ax:bx]; D *= 1 - M; D += M * ton * (.30 + .30 * s.k[i]) * dik[ay:by]
            if uzak: G *= sut[None]
            H += G
        H = H / alt * (1 - .55 * np.clip((np.arange(s.h) - ufuk - 4) / 46, 0, 1))[:, None]; R = np.stack([H * .0320, H * .0460, H * .0720], -1)
        if sicak: g = np.clip((zem[..., 0] * -1 + .47) / .47, 0, 1)[:, None] ** 1.6 * sicak * (.35 + .65 * pus) * (.45 + .55 * H); R = R + g[..., None] * np.array([.060, .050, .036])
        R = np.asarray(nd.zoom(R, (s.boy[0] / s.h, s.boy[1] / s.w, 1), order=1), np.float32); return np.concatenate([R, np.ones((*R.shape[:2], 1), np.float32)], -1).astype(np.float32)
_no = [0]
def yeni_resim(dugum, A): # her karede yeni resim: aynı resmi güncellemek Cycles'ın belleğindeki eskisini değiştirmiyor, orman donuk kalıyordu
    e = dugum.image; _no[0] += 1; i = bpy.data.images.new(f'{dugum.name}-{_no[0]}', A.shape[1], A.shape[0], float_buffer=True); i.colorspace_settings.name = 'Non-Color'; doldur(i, A); dugum.image = i
    if e: bpy.data.images.remove(e)
def resim_yap(ad, w, h): i = bpy.data.images.new(ad, w, h, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; return i
def doldur(i, A): i.pixels.foreach_set(A[::-1].ravel()); i.update()
# ---- baş: göz kapağı ve çene biçimleri, dönen gözler ----
class Bas:
    def __init__(s, ad, kol):
        D = oku(ad); K = KISI[ad]; q = K.q; s.q = q; s.kok = bpy.data.objects.new('kok-' + ad, None); kol.objects.link(s.kok); s.p = []; s.goz = []
        for m, (V, N, U, C, T) in D.items():
            if m == 'goz':
                n2, t2 = len(V) // 2, len(T) // 2
                for i, y in enumerate((-1, 1)): mer = goz_mer(q) * [y, 1, 1]; o = nesne(f'{ad}-goz{i}', V[i * n2:(i + 1) * n2] - mer, T[i * t2:(i + 1) * t2] - i * n2, malz(ad, 'goz'), N[i * n2:(i + 1) * n2], U[:n2], C[i * n2:(i + 1) * n2], kol); o.location = Z(mer); o.parent = s.kok; s.goz.append(o); s.p.append(o)
                continue
            o = nesne(f'{ad}-{m}', V, T, malz(ad, m), N, U, C, kol); o.parent = s.kok; s.p.append(o)
            if m == 'ten':
                kp, cn = s.bicim(V.astype(np.float64)); o.shape_key_add(name='Temel'); b0 = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)
                for a, d in (('kapak', kp), ('cene', cn)): k = o.shape_key_add(name=a); w = V + d; k.data.foreach_set('co', np.stack([w[:, 0], -w[:, 2], w[:, 1]], 1).astype(np.float32).ravel()); setattr(s, a, k)
                del b0
    def bicim(s, V):
        q = s.q; x, y, z = V.T; ax = np.abs(x); c, n = math.cos(q.goz_eg), math.sin(q.goz_eg); Ez = .0735 - q.goz_der; dx, dy, dz = ax - q.goz_ara, y - EY, z - Ez; u, v = dx * c + dy * n, -dx * n + dy * c; t = np.clip(u / q.goz_en, -1, 1); kk = np.maximum(1 - t * t, 0) ** .72; yu, yl = q.goz_ust * kk * (1 - .1 * t), -q.goz_alt * kk * (1 + .2 * t); za = lambda a, b: .0147 * np.sqrt(np.maximum(0, 1 - (a / .017) ** 2 - (b / .0148) ** 2)); m = (dz > .003) & (np.abs(u) < q.goz_en * 1.12) & (v > yu - .0014) & (v < yu + .0085); f = ss(yu + .0085, yu + .0006, v) * m; v2 = v - (yu - yl) * f; dv = v2 - v; K = np.stack([np.sign(x) * -n * dv, c * dv, np.clip(za(u, v2) - za(u, v), -.004, .004) * f], 1)
        mg = .0268 * q.agiz_en; alt = EY - y; ys = np.where(alt <= 0, y, np.where(alt < .116 * q.boy, EY - alt / q.boy, y + .116 * q.boy - .116)); a = ax / mg; cz = 1.6124 + q.agiz_y + q.gul * .0052 * np.minimum(1.3, a) ** 2 - .00035; e = .0007 + .017 * np.clip((a - .9) / .6, 0, 1); w = ss(cz + e, cz - e, ys) * ss(-.005, .045, z) * ss(1.54, 1.572, ys); ry = y - 1.652; C2, S2 = math.cos(.17), math.sin(.17); return K, np.stack([x * 0, (ry * C2 - z * S2 - ry) * w, (z * C2 + ry * S2 - z) * w], 1)
    def koy(s, yer, yaw, pit=0, rol=0, bx=0, by=0, kapak=0, cene=0):
        """yer: iki göz arasının yeri; yaw 180: ileri (-z) bakar. bx, by: gözlerin dönüşü"""
        R3x = roty(yaw) @ rotx(pit) @ rotz(rol); piv = np.array([0, 1.600, .010]); g = np.array([0, EY, .0863]); s.kok.location = Z(np.asarray(yer) - R3x @ g); M3 = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], np.float64); B = M3 @ R3x @ M3.T; s.kok.rotation_mode = 'QUATERNION'; s.kok.rotation_quaternion = mathutils.Matrix(B.tolist()).to_quaternion(); del piv
        s.boyun = np.asarray(yer) + R3x @ (np.array([0, 1.478, -.016]) - g); E = M3 @ (roty(by) @ rotx(bx)) @ M3.T
        for o in s.goz: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = mathutils.Matrix(E.tolist()).to_quaternion()
        s.kapak.value, s.cene.value = max(0, kapak), cene; s.kapak.slider_min = -1; s.kapak.value = kapak
# ---- el: aynanın çerçevesinde; başparmak önde, dört parmak arkadan üst kenara dolanır ----
KAV = {'isaret': [(-.036, -.030, -.036), (-.0355, .0085, -.0455), (-.0355, .0330, -.0400), (-.0355, .0455, -.0215)], 'orta': [(-.0560, -.027, -.039), (-.0560, .0145, -.0480), (-.0555, .0395, -.0400), (-.0550, .0470, -.0180)], 'yuzuk': [(-.0750, -.031, -.037), (-.0750, .0085, -.0460), (-.0745, .0330, -.0405), (-.0740, .0455, -.0210)], 'serce': [(-.0920, -.040, -.031), (-.0925, -.0060, -.0410), (-.0920, .0130, -.0390), (-.0910, .0290, -.0340)], 'bas': [(-.014, -.100, .004), (-.031, -.062, .027), (-.0385, -.0415, .0245), (-.0430, -.0205, .0125)]}
ACK = {'isaret': [(-.036, -.030, -.040), (-.034, .0080, -.0560), (-.033, .0310, -.0640), (-.032, .0510, -.0680)], 'orta': [(-.0560, -.027, -.043), (-.0550, .0140, -.0600), (-.0545, .0410, -.0680), (-.0540, .0620, -.0710)], 'yuzuk': [(-.0750, -.031, -.041), (-.0755, .0075, -.0570), (-.0755, .0320, -.0650), (-.0755, .0520, -.0680)], 'serce': [(-.0920, -.040, -.035), (-.0945, -.0070, -.0480), (-.0955, .0120, -.0550), (-.0965, .0290, -.0590)], 'bas': [(-.014, -.100, .008), (-.020, -.062, .046), (-.0180, -.0360, .0560), (-.0170, -.0110, .0580)]}
BLK = (-.053, -.126, -.004); ON = birim((-.22, -.66, .72)); SIRT = birim((0, -.319, -.948))
_elm = {}
def el_agi(k, kolc):
    """k: 0 açık, 1 kavramış. Her duruş bir kez yontulur"""
    a = round(k * 6) / 6
    if a not in _elm:
        J = {p: [tuple(np.asarray(x) * (1 - a) + np.asarray(y) * a) for x, y in zip(ACK[p], KAV[p])] for p in KAV}; n = np.array([v for p in J.values() for v in p] + [BLK]); lo, hi = n.min(0) - .032, n.max(0) + .032; b = np.asarray(BLK) + ON * .055; lo, hi = np.minimum(lo, b - .036), np.maximum(hi, b + .036); f = lambda P: el(P, J, BLK, ON, SIRT); V, T = yuzey(f, lo, hi, .00125, 16000); N = egim(f, V); O = [nesne(f'el{a:.2f}', V, T, el_teni, N, None, None, kolc)]
        b1, b2 = np.asarray(J['bas'][2]), np.asarray(J['bas'][3]); yn = birim(b2 - b1); dn = birim(np.array([.10, 0, 1.0]) - yn * (np.array([.10, 0, 1.0]) @ yn)); yb = np.cross(yn, dn); q = kure_ag((0, 0, 0), 1, (1, 1, 1), 22); O.append(nesne(f'tir{a:.2f}', b1 * .22 + b2 * .78 + dn * .0066 + (q[0][:, :1] * .0064) * yb + (q[0][:, 1:2] * .0088) * yn + (q[0][:, 2:] * .0030) * dn, q[4], tirnak, None, None, None, kolc))
        s0 = np.asarray(BLK, np.float32) + ON * .030; g = lambda P: kol(P, s0, birim((-.25, -.68, .69)), .30, .040, .058, SIRT, 3.1); e = s0 + birim((-.25, -.68, .69)) * .30; lo, hi = np.minimum(s0, e) - .068, np.maximum(s0, e) + .068; V, T = yuzey(g, lo, hi, .0030, 9000); N = egim(g, V, .0012); W, Nn, U, X, _ = kutu_ayir(V, N, T, 1.0); O.append(nesne(f'kol{a:.2f}', W, X, malzeme('ceket'), Nn, U, np.ones((len(W), 4)), kolc)); _elm[a] = O
        for o in O: o.hide_render = True
    return a
# ================= sahne =================
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; R0 = np.random.default_rng(8)
plastik = kabart(mt('plastik', (.010, .010, .011), .42), 900, .10); tavan = kabart(mt('tavan', (.035, .033, .032), .95), 700, .5); el_teni = kabart(mt('el-ten', (.52, .29, .20), .46, Subsurface_Weight=.12, Subsurface_Scale=.004), 420, .30, 9); tirnak = mt('tirnak', (.62, .38, .30), .22); deri_s = kabart(mt('koltuk', (.016, .014, .013), .55), 260, .35); kapi_m = kabart(mt('kapi', (.014, .014, .015), .6), 400, .2)
# ayna: gövde, çerçeve dudağı, bombeli cam
_n, _l = el_teni.node_tree.nodes, el_teni.node_tree.links; _t = _n.new('ShaderNodeTexNoise'); _t.inputs['Scale'].default_value = 55; _t.inputs['Detail'].default_value = 5; _r = _n.new('ShaderNodeValToRGB'); _r.color_ramp.elements[0].position, _r.color_ramp.elements[1].position = .36, .66; _r.color_ramp.elements[0].color, _r.color_ramp.elements[1].color = (.44, .20, .135, 1), (.56, .33, .235, 1); _l.new(_t.outputs[0], _r.inputs[0]); _l.new(_r.outputs[0], _n['Principled BSDF'].inputs['Base Color'])
AG = bpy.data.objects.new('ayna', None); S.collection.objects.link(AG); AG.location = Z(AYN); HX, HY = .1150, .0385
g = kutup('govde', HX * 2, HY * 2, .030, (0, 0, -.0245), plastik, .0125, seg=6); g.parent = AG
dud = nesne('dudak', *(lambda q: (q[0], q[2]))(hortum_ag([(math.copysign(abs(math.cos(a)) ** .34, math.cos(a)) * (HX - .0045), math.copysign(abs(math.sin(a)) ** .42, math.sin(a)) * (HY - .0045), .0012) for a in np.linspace(0, TAU, 97)[:-1]], .0026, 8, True)), plastik); dud.parent = AG
cam = mt('ayna-cam', (.88, .90, .92), .0, 1.0); n, l = cam.node_tree.nodes, cam.node_tree.links; t1 = n.new('ShaderNodeTexNoise'); t1.inputs['Scale'].default_value = 26; t1.inputs['Detail'].default_value = 8; t2 = n.new('ShaderNodeMapRange'); t2.inputs[1].default_value, t2.inputs[2].default_value, t2.inputs[3].default_value, t2.inputs[4].default_value = .58, .80, .0, .085; l.new(t1.outputs[0], t2.inputs[0]); l.new(t2.outputs[0], n['Principled BSDF'].inputs['Roughness'])
RB = .92; nx, ny = 72, 26; V, Nn = [], []
for j in range(ny + 1):
    for i in range(nx + 1):
        a, b = i / nx * 2 - 1, j / ny * 2 - 1; sx = (1 - max(0, abs(b) - .80) ** 2 * .9); X, Y = a * (HX - .0055) * sx, b * (HY - .0055) * (1 - max(0, abs(a) - .93) ** 2 * 26); zz = math.sqrt(RB * RB - X * X - Y * Y) - RB; V.append((X, Y, zz + .0030)); Nn.append((X / RB, Y / RB, math.sqrt(1 - (X * X + Y * Y) / RB / RB)))
T = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]; c = nesne('cam', V, T, cam, np.array(Nn, np.float32)); c.parent = AG
nesne('sap', *(lambda q: (q[0], q[2]))(hortum_ag([(0, 1.205, -.445), (.004, 1.235, -.468), (.006, 1.275, -.480)], [.0085, .0070, .0110], 14)), plastik); kutup('taban', .036, .030, .014, (.006, 1.279, -.487), plastik, .006)
NZ = bpy.data.objects.new('nazar', None); S.collection.objects.link(NZ); NZ.location = Z((.004, 1.232, -.452)); ip = mt('ip', (.02, .03, .09), .8)
def nzr(ad, V, T, m): o = nesne(ad, V, T, m); o.parent = NZ; return o
for a in (-1, 1): q = hortum_ag([(a * .0035, 0, .008), (a * .0050, -.028, -.016), (a * .0030, -.066, -.024), (0, -.0860, -.024)], .0007, 6); nzr(f'ip{a}', q[0], q[2], ip)
for i, (y, r, rk) in enumerate(((-.0885, .0036, (.02, .06, .32)), (-.0945, .0030, (.75, .75, .72)))): q = kure_ag((0, y, -.024), r, (1, 1, 1), 18); nzr(f'bon{i}', q[0], q[4], mt(f'bon{i}', rk, .08))
for r, z, rk in ((.0135, 0, (.008, .030, .28)), (.0092, .0016, (.78, .78, .74)), (.0066, .0024, (.05, .28, .55)), (.0034, .0030, (.004, .004, .006))):
    A = np.linspace(0, TAU, 41)[:-1]; ky = [(r * .86, .0026 + z), (r, .0010 + z), (r, -.0022)]; Vq = [(0, -.1115, -.024 + .0030 + z)] + [(math.cos(a) * rr, -.1115 + math.sin(a) * rr, -.024 + zz) for rr, zz in ky for a in A]; Tq = [(0, 1 + j, 1 + (j + 1) % 40) for j in range(40)] + [t for k in (0, 1) for j in range(40) for t in ((1 + k * 40 + j, 1 + (k + 1) * 40 + j, 1 + (k + 1) * 40 + (j + 1) % 40), (1 + k * 40 + j, 1 + (k + 1) * 40 + (j + 1) % 40, 1 + k * 40 + (j + 1) % 40))]; nzr('goz', Vq, Tq, mt('goz-boncuk', rk, .06, Coat_Weight=1.0))
q = hortum_ag([(0, -.125, -.024), (.0004, -.131, -.024), (.0002, -.147, -.024)], [.0012, .0026, .0034], 9); nzr('puskul', q[0], q[2], ip)
# ön cam, damlalar, tavan, direkler
cm = bpy.data.materials.new('oncam'); cm.use_nodes = True; n, l = cm.node_tree.nodes, cm.node_tree.links; n.clear(); a, b, x, o = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeBsdfGlossy'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeOutputMaterial'); a.inputs[0].default_value = (.82, .88, .94, 1); b.inputs['Roughness'].default_value = .02; x.inputs[0].default_value = .035; l.new(a.outputs[0], x.inputs[1]); l.new(b.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0])
UST, ALT = np.array([0, 1.335, -.37]), np.array([0, .93, -1.06]); dortgen('oncam', ALT + [-.8, 0, 0], ALT + [.8, 0, 0], UST + [.68, 0, 0], UST + [-.68, 0, 0], cm); eg = (ALT - UST); nc = np.cross([1, 0, 0], eg); nc = nc / np.linalg.norm(nc); nc = nc if nc[2] < 0 else -nc
su = mt('su', (1, 1, 1), .0, 0, IOR=1.333, Transmission_Weight=1.0)
def damlalar(ad, taban, yanx, kenar, normal, n, w0, w1, rmin, rmax):
    Vd, Td, k = [], [], 0; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); v0 = np.array([v.co for v in bm.verts]); t0 = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); e1, e2 = np.asarray(yanx) / np.linalg.norm(yanx), kenar / np.linalg.norm(kenar); L = np.linalg.norm(kenar)
    for _ in range(n):
        r = rmin + (rmax - rmin) * R0.random() ** 3.2; u, v = R0.uniform(w0, w1), R0.random(); uz = 1 + R0.random() * .5 + (R0.random() < .12) * R0.uniform(1, 5); q = v0 * [r, r * .42, r * uz]; q[:, 2] += np.where(q[:, 2] > 0, 0, 0); p = taban + e1 * u + e2 * v * L + normal * r * .22; q = q * (1 + .10 * np.sin(v0[:, [1, 2, 0]] * 4 + R0.random() * 9)); Vd.append(p + q[:, :1] * e1 + q[:, 1:2] * normal + q[:, 2:] * e2); Td.append(t0 + k); k += len(v0)
    o = nesne(ad, np.concatenate(Vd), np.concatenate(Td), su); return o
class Yagmur:
    def __init__(s, n=15000):
        r = np.random.default_rng(12); s.u, s.v, s.b = r.uniform(-.46, .66, n), r.random(n), r.uniform(-1.7, 5.2, n); s.r = .00035 + .0030 * r.random(n) ** 5.2; s.uz = 1 + r.random(n) * .5; s.ak = r.random(n) < .035; s.hz = r.uniform(.05, .22, n); s.fz = r.random(n) * 9; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); s.v0 = np.array([q.co for q in bm.verts]); s.t0 = np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free(); s.o = None
    SIL = [(-1.45, 1), (.10, -1), (1.62, 1), (3.12, -1), (4.98, 1)] # silecek geçişleri: başlangıç, yön
    def silecek(s, t):
        for t0, y in s.SIL:
            if t0 <= t < t0 + .52: a = (t - t0) / .52; a = a * a * (3 - 2 * a); return (-.62 + 1.42 * a) if y > 0 else (.80 - 1.42 * a)
        return None
    def kare(s, t):
        can = s.b < t
        for t0, y in s.SIL: # bu noktadan silecek ne zaman geçti
            a = np.clip((s.u + .62) / 1.42 if y > 0 else (.80 - s.u) / 1.42, 0, 1); a = .5 - np.sin(np.arcsin(1 - 2 * a) / 3); g = t0 + a * .52; can &= ~((s.b < g) & (g < t))
        i = np.flatnonzero(can); bu = np.clip((t - s.b[i]) / .05, .2, 1); v = s.v[i] + np.where(s.ak[i], s.hz[i] * (t - s.b[i]) * (1 + .6 * np.sin(t * 5 + s.fz[i])), 0); rr = s.r[i] * bu * np.where(s.ak[i], 1.5, 1); uz = s.uz[i] * np.where(s.ak[i], 2.6, 1); e1, e2, L = np.array([1.0, 0, 0]), eg / np.linalg.norm(eg), np.linalg.norm(eg); P = UST + np.outer(s.u[i], e1) + np.outer(v * L, e2) + np.outer(rr * .22, nc); w = s.v0[None] * (1 + .10 * np.sin(s.v0[None][:, :, [1, 2, 0]] * 4 + s.fz[i][:, None, None])); V = P[:, None] + (w[..., :1] * rr[:, None, None]) * e1 + (w[..., 1:2] * (rr * .42)[:, None, None]) * nc + (w[..., 2:] * (rr * uz)[:, None, None]) * e2; T = (s.t0[None] + (np.arange(len(i)) * len(s.v0))[:, None, None]).reshape(-1, 3)
        if s.o: m = s.o.data; bpy.data.objects.remove(s.o); bpy.data.meshes.remove(m)
        s.o = nesne('damla-on', V.reshape(-1, 3), T, su)
YAG = Yagmur(); sil_o = kutup('silecek', .012, .60, .012, (0, 0, 0), plastik, .003)
Vt = [(x, 1.325 - .045 * ((x / .7) ** 2) + (.0 if z > -.3 else -.012), z) for z in (-.36, -.30, 0, .5, 1.0, 1.36) for x in np.linspace(-.74, .74, 15)]; nesne('tavan', Vt, [(j * 15 + i, j * 15 + i + 1, (j + 1) * 15 + i + 1, (j + 1) * 15 + i) for j in range(5) for i in range(14)], tavan); kutup('alin', 1.42, .038, .050, (0, 1.312, -.355), tavan, .016)
for s in (-1, 1):
    nesne(f'adirek{s}', *(lambda q: (q[0], q[2]))(hortum_ag([(s * .70, 1.32, -.36), (s * .74, 1.12, -.72), (s * .78, .93, -1.06)], .034, 10)), plastik)
    for z0, z1 in ((.30, .40), (1.02, 1.30)): nesne(f'direk{s}{z0}', [(s * .72, .90, z0), (s * .72, .90, z1), (s * .69, 1.30, z1 - .02), (s * .69, 1.30, z0 + .02)], [(0, 1, 2, 3)], tavan)
    kutup(f'kapi{s}', .07, .62, 2.0, (s * .745, .60, .45), kapi_m, .02)
# koltuklar
def koltuk(x, z, en, h=.62): kutup('sirt', en, h, .14, (x, .60 + (h - .62) / 2, z), deri_s, .055, (-.16, 0, 0)); [kutup('yan', .07, h * .9, .10, (x + s * en * .46, .60, z - .045), deri_s, .034, (-.16, 0, 0)) for s in (-1, 1)]
def baslik(x, y, z, en=.255): kutup('baslik', en, .140, .090, (x, y, z), deri_s, .042, (-.10, 0, 0)); [nesne('cubuk', *(lambda q: (q[0], q[2]))(hortum_ag([(x + s * .055, y - .16, z + .01), (x + s * .055, y - .06, z)], .006, 8)), mt('krom', (.5, .5, .52), .2, 1)) for s in (-1, 1)]
for x in (-.36, .36): koltuk(x, .33, .46); baslik(x, 1.062, .335, .205)
koltuk(0, 1.12, 1.24, .70); kutup('duvar', 1.44, .70, .04, (0, .62, 1.31), kapi_m, .01); [baslik(x, .985, 1.17, .22) for x in (-.40, .40)]
# arka cam: camın ardında sis; kırmızı ışık sisi yakar
OR_ON, OR_AR, OR_YAN = Orman(3, 38), Orman(5, 180), Orman(9, 95); I_on, I_ar, I_yan = resim_yap('on', 1100, 460), resim_yap('ar', 1100, 460), resim_yap('yan', 1100, 460)
m_on, e_on, d_on = yayan('orman-on', I_on, 1.0); m_ar, e_ar, d_ar = yayan('orman-ar', I_ar, 1.0); m_yan, e_yan, d_yan = yayan('orman-yan', I_yan, 1.0)
dortgen('ufuk-on', (-1.2, -.35, -5.2), (7.2, -.35, -1.8), (7.2, 3.1, -1.8), (-1.2, 3.1, -5.2), m_on); dortgen('ufuk-ar', (2.6, .1, 4.6), (-2.6, .1, 4.6), (-2.6, 2.3, 4.6), (2.6, 2.3, 4.6), m_ar)
for s in (-1, 1): _y = dortgen(f'ufuk-yan{s}', (s * 2.6, -.2, -2.4), (s * 2.6, -.2, 3.4), (s * 2.6, 2.6, 3.4), (s * 2.6, 2.6, -2.4), m_yan); _y.visible_camera = s < 0 # sağdaki yalnız aynada: doğrudan bakışta ön camın ormanıyla ek yeri oluyordu
AU, AA = np.array([0, 1.265, 1.30]), np.array([0, .985, 1.80]); dortgen('arkacam', AA + [.62, 0, 0], AA + [-.62, 0, 0], AU + [-.55, 0, 0], AU + [.55, 0, 0], cm); ea = AA - AU; na = np.cross(ea, [1, 0, 0]); na = na / np.linalg.norm(na); na = na if na[2] > 0 else -na; damlalar('damla-ar', AU, (1, 0, 0), ea, na, 1500, -.55, .55, .0012, .0062)
kutup('arkaraf', 1.36, .03, .52, (0, .965, 1.56), kapi_m, .01); kutup('arkaust', 1.3, .05, .12, (0, 1.292, 1.32), tavan, .02); [nesne(f'cdirek{s}', *(lambda q: (q[0], q[2]))(hortum_ag([(s * .60, 1.27, 1.29), (s * .67, .97, 1.82)], .05, 10)), tavan) for s in (-1, 1)]; tel = mt('tel', (.05, .02, .01), .5); [dortgen('rez', p + [-.52, 0, 0], p + [.52, 0, 0], p + [.52, .0012, 0], p + [-.52, .0012, 0], tel) for p in (AU + ea * u - na * .004 for u in np.linspace(.12, .9, 9))]
# kişiler
YC = bpy.data.collections.new('yigit'); S.collection.children.link(YC); BC = bpy.data.collections.new('bertug'); S.collection.children.link(BC); EC = bpy.data.collections.new('el'); S.collection.children.link(EC); yig, ber = Bas('yigit', YC), Bas('cin', BC)
def ceket_f(P): # omuzlar ve dik yaka; boyun kökü başlangıç noktası
    ax = np.abs(P[:, 0]); Q = np.stack([ax, P[:, 1], P[:, 2]], 1); d = kapsul(Q, (.030, -.075, .02), (.165, -.115, .03), .068, .062); d = smin(d, elips(Q, (0, -.30, .02), (.185, .26, .115)), .05); d = smin(d, kapsul(Q, (.180, -.125, .02), (.215, -.38, -.03), .060, .052), .03); r = np.hypot(P[:, 0], (P[:, 2] - .008) * 1.06); on = np.maximum(0, -P[:, 2] - .03); y = P[:, 1]; yk = np.maximum(np.abs(r - .076 - (y + .02) * .10) - .0062, np.abs(y + .012 + on * .5) - .052); d = smin(d, yk, .010); d = d + .0032 * np.sin(P[:, 1] * 62 + 3 * gur(P, 9, 2)) * ss(-.06, -.16, y) + .004 * gur(P, 16, 5); return smax(d, -(.0035 - np.abs(P[:, 0])) - (P[:, 2] + .02) * 4 - 1, .002)
V, T = yuzey(ceket_f, (-.30, -.42, -.16), (.30, .06, .17), .0052, 16000); N = egim(ceket_f, V, .0016); W, Nn, U, X, _ = kutu_ayir(V, N, T, 1.0); cek = nesne('ceket', W, X, malzeme('ceket'), Nn, U, np.ones((len(W), 4)), YC)
def govde_f(P): ax = np.abs(P[:, 0]); Q = np.stack([ax, P[:, 1], P[:, 2]], 1); y = P[:, 1]; d = elips(Q, (0, -.21, .0), (.158, .205, .088)); d = smin(d, kapsul(Q, (.018, -.045, .015), (.155, -.075, .012), .034, .034), .034); d = smin(d, kapsul(Q, (.018, -.085, -.056), (.148, -.070, -.010), .0095, .0080), .012); d = smin(d, elips(Q, (.172, -.088, .010), (.046, .046, .048)), .03); d = smin(d, kapsul(Q, (.180, -.10, .010), (.225, -.36, -.02), .036, .028), .024); d = smin(d, kapsul(Q, (0, .012, .0), (0, -.08, .006), .040, .054), .030); return d + .0030 * np.sin((y + ax * .5) * 150) * ss(-.12, -.18, y) * ss(.15, .11, ax) * (P[:, 2] < .02)
V, T = yuzey(govde_f, (-.28, -.40, -.12), (.28, .05, .12), .0050, 14000); N = egim(govde_f, V, .0015); olu = kabart(mt('olu', (.20, .185, .165), .5, Subsurface_Weight=.08), 60, .35); gov = nesne('govde-cin', V, T, olu, N, None, None, BC)
for o in list(YC.objects): o.visible_camera = False # kamera onun gözü: yalnız aynada görünür
# ışıklar
L_on = isik('on', (.25, 1.55, -1.5), (-.36, 1.12, .1), (.55, .72, 1.0), 1.1, .5, 26); L_pan = isik('pano', (-.18, .78, -.42), (-.36, 1.12, 0), (1, .56, .24), .34, .06, 1.1); L_sol = isik('sol', (-1.35, 1.35, .15), (-.36, 1.12, .05), (.45, .62, 1.0), .7, .5, 15); L_dol = isik('dolgu', (-.10, 1.30, -.78), (-.36, 1.13, 0), (1.0, .74, .56), .5, .34, 2.3); L_el = isik('el', (-.66, 1.24, .02), (-.05, 1.15, -.42), (.60, .75, 1.0), .25, .18, 4.6); L_ela = isik('elalt', (-.16, .84, -.30), (-.06, 1.14, -.40), (1, .55, .25), .3, .06, .95); L_kar = isik('kir', (0, 1.25, 2.7), (0, 1.0, .6), (1, .012, .006), 1.3, .5, 0); L_kon = isik('kiron', (.12, 1.27, .10), (0, 1.02, 1.0), (1, .030, .014), .22, .10, 0); L_kal = isik('kiralt', (.05, .80, .62), (0, 1.05, 1.0), (1, .030, .012), .3, .1, 0)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .15, .26, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .045; S.world = w
km = bpy.data.cameras.new('k'); KO = bpy.data.objects.new('k', km); S.collection.objects.link(KO); S.camera = KO; km.clip_start = .01; km.dof.use_dof = True
S.render.engine = 'CYCLES'; S.cycles.samples = ORN; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 7; S.cycles.glossy_bounces = 4; S.cycles.transmission_bounces = 5; S.cycles.transparent_max_bounces = 10; S.cycles.diffuse_bounces = 2; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False; S.cycles.sample_clamp_indirect = 2.0; S.cycles.sample_clamp_direct = 12; S.render.use_persistent_data = True; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03
S.render.resolution_x, S.render.resolution_y = (GEN, round(GEN * 16 / 9 / 2) * 2) if DIK else (GEN, round(GEN * .41875 / 2) * 2); S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .55; S.render.image_settings.file_format = 'PNG'; CIK.mkdir(parents=True, exist_ok=True)
def kur_kare(i):
    t = i / 24; u = donus(t); k = kirmizi(t); S.cycles.seed = i
    aci = math.radians(A0 + (A1 - A0) * u); ti = titre(t * 2.2, 3) * .0030; dk = ar(1.80, 1.95, t) * (1 - ar(1.95, 2.1, t)); AG.rotation_mode = 'QUATERNION'; M3 = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], np.float64); Rm = roty(aci + ti[0]) @ rotx(.056 + .010 * u + ti[1] - .012 * dk) @ rotz(.030 * (1 - u) + ti[2] * .7 - .010 * math.sin(u * PI)); AG.rotation_quaternion = mathutils.Matrix((M3 @ Rm @ M3.T).tolist()).to_quaternion()
    s1, s2 = .050 * math.sin(t * 5.6 + .4) * (1 + .5 * math.sin(t * .9)), .16 * math.exp(-max(0, t - 2.35) * .75) * math.sin((t - 2.02) * 6.4) * ar(2.02, 2.30, t); NZ.rotation_euler = (.04 * math.sin(t * 4.7 + 1.3) + .4 * s2, s1 + s2, 0)
    # kamera: göz; ağır ağır yaklaşır, elde gibi hafif oynar
    ts = titre(t * .55, 40); gz = GOZ + ts * [.004, .004, .003]; yk = anahtar(t, [(0, 0), (2.0, .22), (3.4, .45), (5.1, 1.0)]); gz = gz + (AYN - GOZ) * .10 * yk; hd = AYN + np.array([-.002, -.004 + .006 * math.sin(t * .8), 0]) + titre(t * .7, 77) * .0045 + np.array([.004, -.052, 0]) * (1 - ar(0, .42, t)); KO.location = Z(gz); KO.rotation_euler = (Z(hd) - KO.location).to_track_quat('-Z', 'Y').to_euler(); KO.rotation_euler.rotate_axis('Z', .010 * float(titre(t * .5, 5)[0])); km.angle = math.radians((25 if DIK else 38.0) - (1.5 if DIK else 3.5) * yk); km.dof.focus_distance = float(np.linalg.norm(AYN - gz)) + anahtar(t, [(0, -.16), (.42, .20), (3.3, .22), (3.9, .30), (5.1, .24)]); km.dof.aperture_fstop = 5.6
    YAG.kare(t); x = YAG.silecek(t); sil_o.hide_render = x is None
    if x is not None: m0 = UST + eg * .52 + np.array([x, 0, 0]) + nc * .008; sil_o.location = Z(m0); sil_o.rotation_euler = (Vector(Z(-eg)).to_track_quat('Z', 'Y') @ mathutils.Quaternion((0, 1, 0), .30 * (x - .1))).to_euler()
    # Yiğit: yola bakar, gözü aynaya kayar, yaklaşır; sonra aynayı çevirir
    b = ar(.62, 1.02, t); gb = ar(.55, .74, t); kr = max(0, 1 - abs(t - .60) / .085, 1 - abs(t - 1.62) / .08); hy = math.radians(6 + 30 * b); yerel = np.array([0, 0, 0]) + ts * .004; yig.koy(GOZ + yerel + [0, 0, .004], math.pi - hy, .035 - .02 * b, .025 * b, bx=-.02 + .03 * (1 - gb), by=-math.radians(-4 * (1 - gb) + (36.5 - math.degrees(hy) + 4.1) * gb), kapak=min(1, kr) if kr > 0 else -.10 * ar(1.0, 1.2, t), cene=.10 + .05 * math.sin(t * 2.1)); cek.location = Z(yig.boyun - [0, .012, 0]); cek.rotation_euler = (0, 0, -hy * .25)
    # el
    gel = ar(1.18, 1.72, t) * (1 - ar(2.98, 3.42, t)); kv = ar(1.66, 1.90, t) * (1 - ar(2.84, 3.04, t)); a = el_agi(kv, EC)
    for q, O in _elm.items():
        for o in O: o.hide_render = not (q == a and gel > .01); o.parent = AG; o.location = Z(np.array([-.035, -.155, .050]) * (1 - gel) + np.array([0, .004 * math.sin(gel * PI), -.006 * math.sin(gel * PI)])); o.rotation_euler = (.16 * (1 - gel), .10 * (1 - gel), 0)
    # Bertuğ: ikinci çakmada arka koltukta, üçüncüde öne eğilmiş, ensede
    yakin = t >= 4.40; BC.hide_render = not (t >= 3.80)
    if yakin: g = ar(4.52, 4.96, t); yer = np.array([.050 - .030 * g, 1.140 + .018 * g, .430 - .205 * g]); ber.koy(yer, math.pi - .10, .10 - .06 * g, .22 - .10 * g, bx=-.05, by=.12, kapak=-.25, cene=.25 + 1.0 * g)
    else: yer = np.array([.045, 1.118, .845]); ber.koy(yer, math.pi - .04, .20, -.30 + .04 * math.sin(t * 9), bx=-.20, by=.05, kapak=-.12, cene=.12)
    gov.location = Z(ber.boyun - [0, .020, 0]); gov.rotation_euler = (.06, 0, .05)
    # ışık: ağaçların arasından geçen soluk ışık yüzde akar
    ak = .72 + .55 * mn.noise((t * 2.6, 1.3, 0)) + .35 * mn.noise((t * 6.1, 4.4, 2)); kis = 1 - .35 * ar(3.0, 3.3, t); L_on.data.energy = 19 * max(.25, ak) * kis; L_sol.data.energy = 15 * max(.2, .8 + .9 * mn.noise((t * 3.7, 8, 1))) * kis; L_el.data.energy = 4.6 * max(.35, ak) * kis; L_pan.data.energy = 1.1 * (1 - .3 * ar(3.0, 3.3, t)); L_dol.data.energy = 2.3 * (1 - .75 * ar(2.7, 3.2, t)); L_kar.data.energy = 95 * k; L_kon.data.energy = (2.3 if yakin else 3.8) * k; L_kal.data.energy = (1.1 if yakin else 2.0) * k
    yeni_resim(d_on, OR_ON.kare(t, sicak=.7)); yn = OR_YAN.kare(t); yn[..., :3] *= .8; yeni_resim(d_yan, yn); ark = OR_AR.kare(-t); yy = np.linspace(1, 0, 460)[:, None]; ar_k = np.clip(1.35 - yy * 1.25, 0, 1.3) * (.35 + .65 * ark[..., 2] / .15); ark[..., :3] *= 1 - .75 * min(1, k); ark[..., 0] += ar_k * (.40 * k + .006); ark[..., 1] += ar_k * (.0085 * k + .0010); ark[..., 2] += ar_k * .0045 * k; yeni_resim(d_ar, ark)
if __name__ == '__main__':
    L = [int(x) for x in os.environ['KARE'].split(',')] if os.environ.get('KARE') else range(ILK, SON)
    for i in L:
        y = CIK / f'{i:04d}.png'
        if y.exists() and not os.environ.get('KARE'): continue
        t0 = time.time(); kur_kare(i); S.render.filepath = str(y); bpy.ops.render.render(write_still=True); print('kare', i, f'{time.time() - t0:.1f} sn', flush=True)
