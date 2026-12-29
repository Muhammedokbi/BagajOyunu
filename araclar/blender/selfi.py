"""Toplu selfie: en önde Bertuğ telefonu tutuyor, arkasında bütün ekip iç içe, en arkada Yiğit'in arabası ve orman.
  ARA=… python selfi.py yuz [ad …]                       gülen yüzleri kurar (ARA/gulen; oyunun dosyalarına dokunmaz)
  ARA=… python selfi.py cek <çıktı.png> <en>x<boy> [örnek]"""
import os, sys, json, gzip
from beden import *
import beden, kafa, kafalar
from kisi import KISI
from kafa import olc, EY
GUL = ARA / 'gulen'; (GUL / 'yuz').mkdir(parents=True, exist_ok=True); Z = lambda v: Vector((float(v[0]), float(-v[2]), float(v[1])))
# ---- gülen yüz: dudaklar açılır, köşeler kalkar, dişler görünür ----
YUZ_G = {'cin': dict(gul=1.75, ac=.0165, en=1.34, alt=1), 'yigit': dict(gul=1.35, ac=.0088, en=1.16), 'kadir': dict(gul=1.15, ac=.0040, en=1.10), 'erdem': dict(gul=1.30, ac=.0075, en=1.14), 'devrim': dict(gul=1.35, ac=.0070, en=1.15), 'alperen': dict(gul=1.55, ac=.0125, en=1.18), 'omer': dict(gul=1.40, ac=.0080, en=1.15),
         'ozan': dict(gul=1.60, ac=.0145, en=1.18, alt=1), 'berk': dict(gul=1.45, ac=.0110, en=1.16), 'ahmet': dict(gul=1.35, ac=.0078, en=1.14), 'okbi': dict(gul=1.50, ac=.0100, en=1.18), 'mehdi': dict(gul=1.25, ac=.0060, en=1.13)}
_dn, _ks = kafa.dudak_n, kafa.kafa_sdf
def dudak_n(q):
    (U, ru), (A, ra) = _dn(q); ac = getattr(q, 'ac', 0); m = .0268 * q.agiz_en; f = lambda x: max(0., 1 - (x / m) ** 2) ** .8
    return ([(x, y + .16 * ac * f(x), z - .05 * ac * f(x)) for x, y, z in U], [r * (1 - .22 * min(1, ac / .01)) for r in ru]), ([(x, y - .84 * ac * f(x), z - .22 * ac * f(x)) for x, y, z in A], [r * (1 - .16 * min(1, ac / .01)) for r in ra])
def agiz_kenar(q): # açıklığın üst ve alt kenarı (x'e göre y)
    (U, ru), (A, ra) = dudak_n(q); return (np.array([p[0] for p in U]), np.array([p[1] - r * .72 for p, r in zip(U, ru)])), (np.array([p[0] for p in A]), np.array([p[1] + r * .72 for p, r in zip(A, ra)]))
def kafa_sdf(q):
    f = _ks(q)
    if getattr(q, 'ac', 0) <= 0: return f
    (xu, yu), (xa, ya) = agiz_kenar(q); m = .0268 * q.agiz_en
    def g(P): Q = olc(q, P); x, y, z = Q.T; k = np.maximum(np.maximum(y - np.interp(x, xu, yu), np.interp(x, xa, ya) - y), np.maximum(x - m * .95, .0745 - z)); return smax(f(P), -k, .0011)
    return g
def guldur(ad):
    q = KISI[ad].q; G = YUZ_G[ad]; q.gul = max(q.gul, G['gul']); q.ac = G['ac']; q.agiz_en *= G['en']; q.yanak += .9; q.elma *= 1.02; q.goz_alt *= .80 if ad != 'cin' else 1.1; q.goz_ust *= .94 if ad != 'cin' else 1.12; q.boy *= 1.018; q.kivrim += .5; return q
def dis_ag(q, ad):
    """Tek tek dişler ve arkalarındaki karanlık"""
    (xu, yu), (xa, ya) = agiz_kenar(q); V, N, C, T = [], [], [], []; m = 0; cin = ad == 'cin'; rr = np.random.default_rng(len(ad)); geri = lambda y: np.where(EY - y > 0, EY - (EY - y) * q.boy, y)
    def ekle(v, n, c, t): nonlocal m; v = v.copy(); v[:, 1] = geri(v[:, 1]); V.append(v); N.append(n); C.append(np.tile(np.array([*c, 1], np.float32), (len(v), 1))); T.append(t + m); m += len(v)
    ark = lambda x: .0948 - 19. * x * x; uy = float(np.interp(0, xu, yu)); ay = float(np.interp(0, xa, ya))
    for ust in ((1, 0) if YUZ_G[ad].get('alt') else (1,)):
        x = 0.; W = ((.0084, .0100), (.0066, .0090), (.0074, .0098), (.0068, .0084), (.0066, .0076), (.0080, .0068)) if ust else ((.0056, .0080), (.0060, .0080), (.0066, .0086), (.0068, .0078), (.0068, .0070))
        for w, h in W:
            cx = x + w / 2; x += w * .985
            if cx + w * .3 > .0268 * q.agiz_en * .80: break
            for s in (-1, 1):
                k = 1 + (rr.uniform(-.10, .16) if cin else rr.uniform(-.02, .02)); v, n, _, _, t = kure_ag((0, 0, 0), 1, (1, 1, 1), 14); p = np.sign(v) * np.abs(v) ** .55; y0 = float(np.interp(cx, xu, yu)) - h * .36 if ust else float(np.interp(cx, xa, ya)) + h * .34 # kökü dudağın altında
                b = np.stack([p[:, 0] * w * .485, p[:, 1] * h * .5 * k, p[:, 2] * .0030], 1); b[:, 0] *= 1 - .10 * (p[:, 1] * (1 if ust else -1) > .3)
                if cin: b[:, 0] *= np.interp(p[:, 1] * (-1 if ust else 1), [-1, .2, 1], [1, .95, .34]); b[:, 1] *= 1.12
                a = -math.atan(34 * cx) * s * -1; R = roty(a); z = ark(cx) - (.0016 if not ust else 0); v2 = b @ R.T + np.array([s * cx, y0, z]); r_ = (.62, .55, .40) if cin else (.76, .73, .66); ekle(v2.astype(np.float32), (n @ R.T).astype(np.float32), tuple(c * rr.uniform(.90, 1.03) for c in r_), t)
    g = 15; M_ = .0268 * q.agiz_en; xs, ys = np.linspace(-M_ * .90, M_ * .90, g), np.linspace(ay - .006, uy + .005, 6); X_, Y_ = np.meshgrid(xs, ys); v = np.stack([X_.ravel(), Y_.ravel(), .0815 - 13 * X_.ravel() ** 2], 1).astype(np.float32); t = np.array([(i * g + j, i * g + j + 1, (i + 1) * g + j + 1) for i in range(5) for j in range(g - 1)] + [(i * g + j, (i + 1) * g + j + 1, (i + 1) * g + j) for i in range(5) for j in range(g - 1)]); ic = len(np.concatenate(T)); ekle(v, np.tile(np.array([0, 0, 1], np.float32), (len(v), 1)), (.045, .008, .008), t)
    if YUZ_G[ad]['ac'] > .009: v, n, _, _, t = kure_ag((0, 0, 0), 1, (1, 1, 1), 18); ekle((v * [M_ * .52, .0042, .0085] + [0, ay - .0005, .0800]).astype(np.float32), n, (.42, .12, .11), t) # dil
    return np.concatenate(V), np.concatenate(N), np.concatenate(C), np.concatenate(T), ic
kure_ag = kafalar.kure_ag
if sys.argv[1] == 'yuz':
    kafa.dudak_n = dudak_n; kafa.kafa_sdf = kafalar.kafa_sdf = kafa_sdf; kafalar.YUZ, kafalar.ARA = GUL / 'yuz', GUL; kafalar.Model = lambda *a: SimpleNamespace(yaz=lambda *b: None, ek=None)
    for ad in sys.argv[2:] or YUZ_G: guldur(ad); kafalar.kur(ad); v, n, c, t, ic = dis_ag(KISI[ad].q, ad); np.savez_compressed(GUL / f'dis-{ad}.npz', V=v, N=n, C=c, T=t, ic=ic)
    sys.exit()
# ---- iskelet ----
KB = [('kalca', None), ('bel', 'kalca'), ('gogus', 'bel'), ('boyun', 'gogus'), ('bas', 'boyun'), ('kolS', 'gogus'), ('onS', 'kolS'), ('elS', 'onS'), ('kolR', 'gogus'), ('onR', 'kolR'), ('elR', 'onR'), ('bacakS', 'kalca'), ('dizS', 'bacakS'), ('ayakS', 'dizS'), ('bacakR', 'kalca'), ('dizR', 'bacakR'), ('ayakR', 'dizR')]
def dinlenme(o):
    R = {'kalca': (0, .95, 0), 'bel': (0, 1.1, -.005), 'gogus': (0, 1.28, -.01), 'boyun': (0, 1.49, -.008), 'bas': (0, 1.565, .008)}
    for s, y in ((1, 'S'), (-1, 'R')): R.update({'kol' + y: (s * o, 1.43, -.012), 'on' + y: (s * (o + .085), 1.175, -.022), 'el' + y: (s * (o + .14), .935, .012), 'bacak' + y: (s * .095, .92, 0), 'diz' + y: (s * .102, .5, .014), 'ayak' + y: (s * .106, .085, -.02)})
    return {a: np.array(v, float) for a, v in R.items()}
D_ = np.radians
def eul(x, y=0, z=0): x, y, z = D_(x), D_(y), D_(z); return np.asarray(roty(y), float) @ np.asarray(rotx(x), float) @ np.asarray(rotz(z), float)
def cerc(a, b): a = a / np.linalg.norm(a); b = b - a * (a @ b); b = b / np.linalg.norm(b); return np.stack([a, b, np.cross(a, b)], 1)
def ustel(R, k): # dönüşün k kadarı
    a = math.acos(max(-1, min(1, (np.trace(R) - 1) / 2)))
    if a < 1e-5: return np.eye(3)
    w = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * math.sin(a)); K = np.array([[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]]); return np.eye(3) + math.sin(a * k) * K + (1 - math.cos(a * k)) * K @ K
KAM, BAKIS = np.array([-.02, 2.18, 1.10]), np.array([.03, float(os.environ.get('BY', 1.21)), -1.25])
def durus(p, o):
    """p: yer, yon (derece), egik, yan, bel/gogus/bas eki, kolS/kolR: {w: bilek hedefi, dir: dirsek yönü, f: parmak yönü, n: avucun baktığı yön} ya da açı üçlüsü, bacak/diz açıları"""
    R0 = dinlenme(o); G = {}; kok = eul(p.get('egik', 0), p.get('yon', 0), p.get('yan', 0)); yer = np.array(p['yer'], float); eul3 = {k: eul(*p[k]) for k, _ in KB if k in p and not isinstance(p[k], dict)}
    def kur(ad, ust, R): t = R0[ad] if ust is None else G[ust][0] @ (R0[ad] - R0[ust]) + G[ust][1]; G[ad] = (R if ust is None else G[ust][0] @ R, t)
    G['kalca'] = (kok @ eul3.get('kalca', np.eye(3)), yer + [0, R0['kalca'][1], 0]); [kur(a, u, eul3.get(a, np.eye(3))) for a, u in KB[1:3]]
    # baş kameraya döner; dönüşün üçte biri boyunda
    bg = G['gogus'][0]; bp = bg @ (R0['bas'] - R0['gogus']) + G['gogus'][1] + bg @ [0, .1, .05]; hed = KAM + np.array(p.get('goz', (0, 0, 0)), float); z = hed - bp; z /= np.linalg.norm(z); x = np.cross([0, 1, 0], z); x /= np.linalg.norm(x); Rw = np.stack([x, np.cross(z, x), z], 1) @ eul(0, 0, p.get('kafa', 0)); rel = bg.T @ Rw; b1 = ustel(rel, .34); kur('boyun', 'gogus', b1); kur('bas', 'boyun', b1.T @ rel)
    for y, s in (('S', 1), ('R', -1)):
        h = p.get('kol' + y); a1, a2 = R0['on' + y] - R0['kol' + y], R0['el' + y] - R0['on' + y]
        if isinstance(h, dict):
            if h.get('yerel'): h = {**h, 'w': bg @ (np.array(h['w'], float) - R0['gogus']) + G['gogus'][1], **{k: bg @ np.array(h[k], float) for k in ('dir', 'f', 'n', 'omuz') if k in h}} # göğse göre verilen kol
            S = bg @ (R0['kol' + y] - R0['gogus']) + G['gogus'][1] + np.array(h.get('omuz', (0, 0, 0)), float); L1, L2 = np.linalg.norm(a1), np.linalg.norm(a2); W = np.array(h['w'], float); d = W - S; u = np.linalg.norm(d)
            if u > (L1 + L2) * .995: W = S + d / u * (L1 + L2) * .995; d = W - S; u = np.linalg.norm(d)
            d = d / u; c = (L1 * L1 + u * u - L2 * L2) / (2 * L1 * u); po = np.array(h.get('dir', (s * .6, -1, -.4)), float); po = po - d * (po @ d); po /= np.linalg.norm(po); E = S + d * L1 * c + po * L1 * math.sqrt(max(0, 1 - c * c)); n0 = np.cross(a1, a2); n1 = np.cross(E - S, W - E); n1 = n1 if np.linalg.norm(n1) > 1e-6 else np.cross(d, po)
            G['kol' + y] = (cerc(E - S, n1) @ cerc(a1, n0).T, S); G['on' + y] = (cerc(W - E, n1) @ cerc(a2, n0).T, E); df = birim((.075 * s, -.985, .085)); f_ = birim(np.array([0, 0, 1.]) - df * df[2]); nr = np.cross(df, f_); nr = nr if nr[0] * s < 0 else -nr
            Re = cerc(np.array(h['f'], float), np.array(h['n'], float)) @ cerc(np.asarray(df, float), np.asarray(nr, float)).T if 'f' in h else G['on' + y][0]; G['el' + y] = (Re, W)
        else: [kur(a + y, u, eul3.get(a + y, np.eye(3))) for a, u in (('kol', 'gogus'), ('on', 'kol' + y), ('el', 'on' + y))]
        [kur(a + y, u, eul3.get(a + y, np.eye(3))) for a, u in (('bacak', 'kalca'), ('diz', 'bacak' + y), ('ayak', 'diz' + y))]
    return [(G[a][0], G[a][1] - G[a][0] @ R0[a]) for a, _ in KB], G
s = None
def nesne(ad, V, N, T, mat, U=None, C=None):
    me = bpy.data.meshes.new(ad); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist())
    if U is not None: u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', np.asarray(U, np.float32)[T.ravel()].ravel())
    if C is not None: a = me.color_attributes.new('Renk', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.asarray(C, np.float32).ravel())
    if N is not None: me.polygons.foreach_set('use_smooth', [True] * len(T)); me.normals_split_custom_set_from_vertices(np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1).tolist())
    me.materials.append(mat); o = bpy.data.objects.new(ad, me); s.collection.objects.link(o); return o
def mat(ad, renk, puruz=.6, metal=0, isima=None, guc=0, kose=False):
    m = bpy.data.materials.new(ad); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*renk, 1); b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = puruz, metal
    if isima: b.inputs['Emission Color'].default_value = (*isima, 1); b.inputs['Emission Strength'].default_value = guc
    if kose: v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Renk'; m.node_tree.links.new(v.outputs[0], b.inputs['Base Color'])
    return m
EL = {'zafer': dict(isaret=(2, 5, 6), orta=(2, 5, 6), yuzuk=(72, 96, 58), serce=(76, 98, 60), ac=(.30, -.22, 0, 0), bas=1), 'kavra': dict(isaret=(46, 62, 40), orta=(52, 68, 44), yuzuk=(56, 72, 46), serce=(60, 74, 48), ac=(.06, 0, 0, 0), bas=2), 'ac': dict(isaret=(6, 10, 12), orta=(6, 12, 14), yuzuk=(9, 15, 17), serce=(12, 18, 20), ac=(.26, .06, -.12, -.30), bas=0)}
def el_ozel(k, tur, uzat=1.0, tam=False):
    """Parmakları istenen biçimde duran el: V işareti, kavrayan, açık"""
    H = EL[tur]
    def nokta(sik=1.0):
        d = birim((.075, -.985, .085)); f = birim(np.array([0, 0, 1.]) - d * d[2]); n = np.cross(d, f); n = n if n[0] < 0 else -n; W = BILEK + d * .004; J = {}
        for i, (a, (y, u, L)) in enumerate({'isaret': (.026, .089, (.042, .025, .021)), 'orta': (.0085, .092, (.046, .029, .022)), 'yuzuk': (-.0095, .089, (.042, .027, .022)), 'serce': (-.0262, .082, (.034, .020, .019))}.items()):
            p = W + d * u + f * y; l = [p]
            for q, g in zip(L, np.cumsum(H[a])): g = math.radians(g); p = p + (d * math.cos(g) + n * math.sin(g) + f * H['ac'][i]) * q * uzat; l.append(p)
            J[a] = l
        b = H['bas']; J['bas'] = [W + d * .020 + f * .020 + n * .006, W + d * .046 + f * .040 + n * .014, *([W + d * .066 + f * .070 + n * .018, W + d * .080 + f * .094 + n * .020] if b == 0 else [W + d * .072 + f * .030 + n * .038, W + d * .088 + f * .006 + n * .046] if b == 1 else [W + d * .074 + f * .044 + n * .040, W + d * .092 + f * .030 + n * .062])]; return J, W, -d, -n
    es = beden.el_nokta; beden.el_nokta = nokta; f = el_sdf(k)[0]; V, T = yuzey(f, (.20, .60, -.10), (.46, 1.02, .22), .0024, 5200); N = egim(f, V, .0008); beden.el_nokta = es; a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    if float((np.cross(b - a, c - a) * N[T[:, 0]]).sum()) < 0: T = T[:, ::-1]
    u = (V - BILEK) @ np.asarray(birim((-.075, .985, -.085)), np.float32); return V, N, T if tam else T[(u[T] < .012).all(1)] # bilek kütüğü kısalır: bükülen elde kolun ağzından taşmasın
GIY = {'yigit': 'kadir', 'erdem': 'kadir'}; TON = {}
def kisi(ad, p):
    cin = ad == 'cin'; by = GIY.get(ad, ad); o = beden.CO if cin else .182; M, G = durus(p, o); z = np.load(ARA / f'beden-{by}.npz'); V, N, U, C, T = (z[a] for a in 'VNUCT'); A, B, w, pk = np.rint(C[:, 0] * 17).astype(int), np.rint(C[:, 1] * 17).astype(int), C[:, 2:3].astype(float), np.rint(C[:, 3] * 15).astype(int)
    Rm = np.stack([m[0] for m in M]); tm = np.stack([m[1] for m in M]); ta = lambda i, v: np.einsum('nij,nj->ni', Rm[i], v) + tm[i]; W = ta(A, V) * (1 - w) + ta(B, V) * w; Nn = np.einsum('nij,nj->ni', Rm[A], N) * (1 - w) + np.einsum('nij,nj->ni', Rm[B], N) * w; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
    # omuz ve kasık: çok bükülünce kırışan kumaş yayılarak düzelir
    _, tek, geri = np.unique(np.round(V * 20000).astype(np.int64), axis=0, return_index=True, return_inverse=True); geri = geri.ravel(); X = W[tek].copy(); Tt = geri[T]; e = np.concatenate([Tt[:, [0, 1]], Tt[:, [1, 2]], Tt[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); sy = np.bincount(e[:, 0], minlength=len(X)).astype(float); dv = V[tek]; ax = np.abs(dv[:, 0]); mk = np.exp(-(((ax - .165) / .075) ** 2 + ((dv[:, 1] - 1.38) / .115) ** 2)) + (np.exp(-(((ax - .08) / .10) ** 2 + ((dv[:, 1] - .93) / .10) ** 2)) if 'dizS' in p else 0); mk = np.clip(mk * 1.5, 0, 1)[:, None] * .55
    for _ in range(26): O_ = np.stack([np.bincount(e[:, 0], X[e[:, 1], i], len(X)) for i in range(3)], 1) / np.maximum(sy, 1)[:, None]; X = X + (O_ - X) * mk
    W = X[geri]; fn = np.cross(X[Tt[:, 1]] - X[Tt[:, 0]], X[Tt[:, 2]] - X[Tt[:, 0]]); Ny = np.zeros_like(X); [np.add.at(Ny, Tt[:, i], fn) for i in range(3)]; Ny /= np.linalg.norm(Ny, axis=1, keepdims=True) + 1e-12; km_ = np.clip(mk * 3, 0, 1)[geri]; Nn = Nn * (1 - km_) + Ny[geri] * km_; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
    k = KISI_B[by]; el_no = 3; at = np.zeros(len(T), bool); m = bpy.data.materials.get('kumas-' + ad)
    if not m: m = mat('kumas-' + ad, (1, 1, 1), .82 if not cin else .55); i = m.node_tree.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(str(YUZ / f'beden-{by}.jpg'), check_existing=True); m.node_tree.links.new(i.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    rk = tuple(float(v) ** 2.2 for v in (hx(k.eldiven) if k.eldiven else hx(ten_rengi(ad)) * ([.80, .84, .80] if cin else [.94, .90, .86])))
    for y, sg, j in (('S', 1, 7), ('R', -1, 10)):
        h = p.get('kol' + y)
        if not (isinstance(h, dict) and h.get('el')): continue
        at |= (pk[T[:, 0]] == el_no) & (V[T[:, 0], 0] * sg > 0); k.el_sik = getattr(k, 'el_sik', 1.0); ev, en, et = el_ozel(k, h['el'], 1.22 if cin else 1.0, cin); ev, en = ev * [sg, 1, 1], en * [sg, 1, 1]
        if cin: ev = np.where((ev - BILEK * [sg, 1, 1])[:, 1:2] < 0, ev, ev)
        ev = ev + [(o - .182) * sg, 0, 0]; et = et if sg > 0 else et[:, ::-1]; nesne(f'el-{ad}{y}', ev @ Rm[j].T + tm[j], en @ Rm[j].T, et, mat(f'el-{ad}{y}', rk, .7 if k.eldiven else .5))
    nesne('beden-' + ad, W, Nn, T[~at], m, U)
    D = {}; q = np.load(GUL / f'{ad}.npz'); [D.setdefault(a.rsplit('_', 1)[0], [None] * 5).__setitem__(int(a[-1]), q[a]) for a in q.files]; bn = lambda v: ss(1.500, 1.575, v[:, 1:2]).astype(float)
    def bas(v, n): w = bn(v); a = (v @ Rm[3].T + tm[3]) * (1 - w) + (v @ Rm[4].T + tm[4]) * w; b = (n @ Rm[3].T) * (1 - w) + (n @ Rm[4].T) * w; return a, b / (np.linalg.norm(b, axis=1, keepdims=True) + 1e-9)
    for mt_, (v, n, u, c, t) in D.items(): v, n = bas(v.astype(float), n.astype(float)); nesne(f'{ad}_{mt_}', v, n, t, kafalar.malz(ad, mt_, GUL / 'yuz' if mt_ == 'ten' else YUZ), u, c)
    q = np.load(GUL / f'dis-{ad}.npz'); v, n = bas(q['V'].astype(float), q['N'].astype(float)); ic = int(q['ic']); nesne('dis-' + ad, v, n, q['T'][:ic], bpy.data.materials.get('dis') or mat('dis', (1, 1, 1), .24, kose=True), None, q['C']); mi = bpy.data.materials.get('agizici')
    if not mi: mi = mat('agizici', (1, 1, 1), 1, kose=True); mi.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    nesne('agizici-' + ad, v, n, q['T'][ic:], mi, None, q['C'])
    return G, Rm, tm
# ---- araba: oyundan dökülen dünyadaki SRT ----
def araba(yer, yon):
    K = KOK / 'motor' / 'dunya'; J = json.loads((K / 'dunya.json').read_text()); B = gzip.decompress((K / 'dunya.bin.gz').read_bytes()); L = [n for n in J['nesne'] if n['yer'] == 'arabalar' and n['grup'] == 'srt']; P = []
    for n in L:
        g = J['ag'][n['ag']]; v = np.frombuffer(B, np.int16, g['v'] * 4, g['p']).reshape(-1, 4)[:, :3].astype(float); v = (v + 32767) * g['ol'] + g['lo']; nn = np.frombuffer(B, np.int8, g['v'] * 4, g['n']).reshape(-1, 4)[:, :3] / 127.; u = np.frombuffer(B, np.float16, g['v'] * 2, g['u']).reshape(-1, 2).astype(float); t = np.frombuffer(B, np.uint16 if g['b'] == 2 else np.uint32, g['t'], g['i']).reshape(-1, 3).astype(int); m = np.array(n['m']).reshape(3, 4); P.append((v @ m[:, :3].T + m[:, 3], nn @ m[:, :3].T, u, t, n['malzeme']))
    a = np.concatenate([p[0] for p in P]); o = np.array([(a[:, 0].min() + a[:, 0].max()) / 2, a[:, 1].min(), (a[:, 2].min() + a[:, 2].max()) / 2]); R = np.asarray(roty(D_(yon)), float); print('araba boyu', a.max(0) - a.min(0), len(P))
    for i, (v, n, u, t, mi) in enumerate(P):
        q = J['malzeme'][mi]; ad = f'araba{mi}'; m = bpy.data.materials.get(ad)
        if not m:
            m = mat(ad, q['renk'], max(.05, q['puruz']), q['metal'], q['isima'] if sum(q['isima']) > .02 else None, 2.0)
            if q['doku'] >= 0: d = J['doku'][q['doku']]; x = m.node_tree.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(str(K / 'doku' / d['dosya']), check_existing=True); m.node_tree.links.new(x.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
            if q['saydam'] < 1: m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = max(.25, q['saydam'])
        nesne(f'araba-{i}', (v - o) @ R.T + yer, n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9) @ R.T, t, m, np.stack([u[:, 0], 1 - u[:, 1]], 1))
def telsiz(R, t, sg, up, on, b=1.22):
    """Kavrayan elin içindeki el telsizi: gövde, anten, düğme, ızgara, yanan ekran. up: antenin yönü, on: ön yüzün baktığı yön"""
    d = np.asarray(birim((.075 * sg, -.985, .085)), float); f = np.asarray(birim(np.array([0, 0, 1.]) - d * d[2]), float); n = np.cross(d, f); n = n if n[0] * sg < 0 else -n; O = R @ (BILEK * [sg, 1, 1] + d * .080 + n * .034) + t; X = cerc(np.array(up, float), np.array(on, float)); X = np.stack([np.cross(X[:, 0], X[:, 1]), X[:, 0], X[:, 1]], 1) # en, boy, derinlik
    kara, gri, isk = mat('telsiz', (.014, .015, .016), .38), mat('telsiz-gri', (.09, .09, .10), .5), mat('telsiz-isik', (.6, .02, .01), .3, isima=(1, .05, .02), guc=14)
    def kutu(w, h, k, c, m, p=.006):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(q, 'co', Vector((q.co.x * w, q.co.y * h, q.co.z * k))) for q in bm.verts]; bmesh.ops.bevel(bm, geom=list(bm.edges), offset=p, segments=3, affect='EDGES'); bmesh.ops.triangulate(bm, faces=list(bm.faces)); bm.verts.ensure_lookup_table(); v = np.array([q.co[:] for q in bm.verts]); t_ = np.array([[q.index for q in g.verts] for g in bm.faces]); bm.free(); return nesne('telsiz', O + (v + c) * b @ X.T, None, t_, m)
    kutu(.058, .132, .034, (0, .026, 0), kara); kutu(.050, .118, .002, (0, .026, .0172), gri, .0008); [kutu(.036, .0026, .003, (0, .000 - i * .0072, .0182), kara, .0006) for i in range(5)]; kutu(.036, .022, .003, (0, .056, .0182), mat('telsiz-ekran', (.02, .04, .02), .2, isima=(.55, 1, .45), guc=2.6), .001); [kutu(.009, .006, .004, (-.013 + i * .013, .034, .0185), kara, .001) for i in range(3)]
    kutu(.012, .19, .012, (.018, .185, -.004), kara, .0055); kutu(.013, .015, .013, (-.014, .099, -.002), gri, .003); kutu(.006, .005, .006, (.002, .094, .004), isk, .0015)
# ---- ekip ----
yuk = np.array([0, 1., 0]); kamya = lambda p: (KAM - np.array(p, float)) / np.linalg.norm(KAM - np.array(p, float))
def TEK(kal=0., ic='S', dis=None):
    """TEKNOFEST pozu: kollar göğüste kenetli. ic: altta kalan kol, kal: kalın montta öne pay, dis: üstteki kolun yerine geçecek değerler"""
    a = 1 if ic == 'S' else -1; alt = dict(yerel=1, w=(.034 * a, 1.208, .166 + kal), dir=(.07 * a, -.24, .075), f=(-a, .03, -.12), n=(0, -.05, -1), omuz=(-.015 * a, 0, .03)); ust = dict(yerel=1, w=(-.014 * a, 1.262, .232 + 1.6 * kal), dir=(-.07 * a, -.24, .075), f=(a, .14, -.20), n=(0, -.10, -1), omuz=(.015 * a, 0, .03)); return {'kolS' if a > 0 else 'kolR': alt, 'kolR' if a > 0 else 'kolS': {**ust, **(dis or {})}}
EKIP = {
    'cin': dict(yer=(.17, .02, .24), yon=-6, egik=9, gogus=(4, 6, 0), kafa=-8, goz=(0, -.02, 0), kolS=dict(w=(.50, 1.95, .96), dir=(.7, -.8, .1), f=(-.4, .5, .3), n=(-1, -.2, .2), el='kavra', omuz=(.01, .02, .03)), kolR=dict(yerel=1, w=(-.010, 1.335, .148), dir=(-.10, -.24, .06), f=(1, .30, -.10), n=(0, -.1, -1), omuz=(.01, 0, .02))),
    'yigit': dict(yer=(-.22, -.02, -.12), yon=8, egik=8, yan=-8, kafa=-7, **TEK()),
    'kadir': dict(yer=(-.62, -.05, -.18), yon=20, egik=11, yan=-13, kafa=17, **TEK()),
    'erdem': dict(yer=(.60, .0, -.20), yon=-18, egik=7, yan=12, kafa=-15, **TEK(ic='R', dis=dict(w=(.165, 1.405, .235), dir=(.10, -.24, .06), f=(-.22, .95, .10), n=(-.25, .10, 1), el='kavra'))),
    'omer': dict(yer=(-.78, .02, -.82), yon=14, egik=6, yan=5, kafa=-9, kolS=dict(w=(-.38, 1.45, -.50), dir=(.3, -1, -.5), f=(.5, -.3, .8), n=(0, -.9, .2)), kolR=dict(w=(-.96, 1.53, -.82), dir=(-1, -.6, -.4), f=(-.45, -.45, .78), n=(-.1, -.85, -.5))),
    'alperen': dict(yer=(.08, .10, -.60), yon=0, egik=8, kafa=9, **TEK()),
    'devrim': dict(yer=(-1.02, .02, -.70), yon=26, egik=8, yan=-10, kafa=14, **TEK()),
    'ahmet': dict(yer=(1.00, .03, -.74), yon=-24, egik=8, yan=10, kafa=-14, **TEK(ic='R')),
    'okbi': dict(yer=(-.42, .04, -1.32), yon=8, egik=13, gogus=(-3, 0, 0), kafa=6, kolS=dict(w=(-.18, 1.02, -1.27), dir=(1, -.4, -.8), f=(.1, -.3, -1), n=(0, .9, -.3)), kolR=dict(w=(-.74, 1.02, -1.27), dir=(-1, -.4, -.8), f=(-.1, -.3, -1), n=(0, .9, -.3)), bacakS=(-6, 0, 5), bacakR=(8, 0, -5)),
    'ozan': dict(yer=(-.46, .39, -1.58), yon=8, egik=13, kafa=-11, bacakS=(-74, 0, 24), dizS=(78, 0, 0), bacakR=(-74, 0, -24), dizR=(78, 0, 0), **TEK(.022)),
    'mehdi': dict(yer=(.62, .04, -1.28), yon=-10, egik=13, gogus=(-3, 0, 0), kafa=-7, kolS=dict(w=(.92, 1.02, -1.24), dir=(1, -.4, -.8), f=(.1, -.3, -1), n=(0, .9, -.3)), kolR=dict(w=(.32, 1.02, -1.24), dir=(-1, -.4, -.8), f=(-.1, -.3, -1), n=(0, .9, -.3)), bacakS=(8, 0, 5), bacakR=(-6, 0, -5)),
    'berk': dict(yer=(.68, .38, -1.55), yon=-10, egik=17, kafa=10, kolR=dict(w=(.50, 1.46, -.96), dir=(-.9, -1, 0), f=(.7, -.6, .3), n=(0, 0, -1)), kolS=dict(w=(.80, 1.44, -.93), dir=(.9, -1, 0), f=(-.75, -.55, .3), n=(0, 0, -1)), bacakS=(-74, 0, 24), dizS=(78, 0, 0), bacakR=(-74, 0, -24), dizR=(78, 0, 0)),
}
def cek(yol, W, H, ornek):
    global s; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; sec = os.environ.get('SEC', '').split(',') if os.environ.get('SEC') else list(EKIP)
    for ad in sec:
        G, Rm, tm = kisi(ad, EKIP[ad])
        if ad == 'erdem': telsiz(Rm[7], tm[7], 1, (.14, 1, .16), kamya(G['elS'][1]) + np.array([-.25, 0, 0]))
    araba(np.array([.25, .42, -4.5]), 62)
    # zemin: önde çamur, arkada yol bankı
    m = mat('camur', (.030, .023, .016), .85); n, l = m.node_tree.nodes, m.node_tree.links; t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 2.2; t.inputs['Detail'].default_value = 8; b = n.new('ShaderNodeBump'); b.inputs['Distance'].default_value = .06; g = n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], b.inputs['Height']); l.new(b.outputs[0], n['Principled BSDF'].inputs['Normal']); r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .40, .58, .22, .9; l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], n['Principled BSDF'].inputs['Roughness'])
    P = np.array([(-60, 0, 8), (60, 0, 8), (60, 0, -2.5), (-60, 0, -2.5), (60, .42, -3.5), (-60, .42, -3.5), (60, .42, -90), (-60, .42, -90)], float); nesne('yer', P, None, np.array([(0, 1, 2), (0, 2, 3), (3, 2, 4), (3, 4, 5), (5, 4, 6), (5, 6, 7)]), m)
    # çamlar
    from PIL import ImageDraw
    rr = np.random.default_rng(12); KL = []
    for i in range(6):
        I = Image.new('L', (420, 1000), 0); c = ImageDraw.Draw(I); gv = rr.uniform(6, 9); c.polygon([(210 - gv, 1000), (210 + gv, 1000), (212, 6), (208, 6)], fill=255); y = rr.uniform(14, 30); alt = rr.uniform(560, 820)
        while y < alt:
            for yan in (-1, 1):
                if rr.random() < .10: continue
                L = rr.uniform(70, 185) * min(1, .10 + y / 420); sark = rr.uniform(.15, .55); u, vo = 210., y + rr.uniform(-9, 9); v0 = vo
                for k in range(16):
                    f = (k + 1) / 16; un, vn = 210 + yan * L * f, v0 + L * sark * f ** 1.5; c.line([(u, vo), (un, vn)], fill=250, width=max(1, int(4 - 3 * f)))
                    for _ in range(7): a_, b_ = un - yan * rr.uniform(0, L / 14), vn + rr.uniform(-3, 4); c.polygon([(a_, b_), (a_ + yan * rr.uniform(5, 15), b_ + rr.uniform(4, 13)), (a_ - yan * 2, b_ + (1 - f) * 12 + rr.uniform(4, 12))], fill=int(rr.uniform(190, 255)))
                    u, vo = un, vn
            y += rr.uniform(13, 34)
        A = np.asarray(I, np.float32) / 255; im = bpy.data.images.new(f'cam{i}', 420, 1000, alpha=True); R_ = np.zeros((1000, 420, 4), np.float32); R_[..., 3] = A; im.pixels.foreach_set(R_[::-1].ravel()); m = mat(f'cam{i}', (.020, .032, .026), .9); ti = m.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = im; m.node_tree.links.new(ti.outputs['Alpha'], m.node_tree.nodes['Principled BSDF'].inputs['Alpha']); KL.append(m)
    k = 0
    while k < 120:
        x, z = rr.uniform(-34, 34), rr.uniform(-46, -7.2)
        if abs(x) > (1.1 - z) * 1.15: continue
        h = rr.uniform(12, 19); y = KAM - np.array([x, 0, z]); y = np.array([y[2], 0, -y[0]]) / np.hypot(y[0], y[2]); w = h * .21; q = np.array([x, .1, z]); o = nesne('cam', np.array([q - y * w, q + y * w, q + y * w + [0, h, 0], q - y * w + [0, h, 0]]), None, np.array([(0, 1, 2), (0, 2, 3)]), KL[k % 6], np.array([(0, 0), (1, 0), (1, 1), (0, 1)])); o.visible_shadow = False; k += 1
    def isik(yer, hedef, rk, g, b, tur='AREA', **e):
        l = bpy.data.lights.new('l', tur); l.energy, l.color = g, rk
        if tur == 'AREA': l.size = b
        else: l.shadow_soft_size = b
        for a, v in e.items(): setattr(l, a, v)
        o = bpy.data.objects.new('l', l); o.location = Z(yer); o.rotation_euler = (Z(hedef) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); return o
    isik(KAM + [.05, .07, .02], BAKIS, (1, .93, .84), 5.2, .05); isik((-1.4, 3.3, 2.6), (0, 1.4, -.9), (1, .80, .60), 84, 1.5); isik((2.8, 3.0, 1.4), (.3, 1.4, -1), (.62, .76, 1), 46, 1.6); isik((.2, 3.6, -2.6), (.2, .9, -4.5), (.80, .88, 1), 130, 1.8) # flaş, yumuşak dolgu
    isik((-3.4, 4.2, -4.6), (-.4, 1.6, -1.2), (.46, .64, 1), 330, 1.6); isik((3.6, 3.6, -4.4), (.5, 1.6, -1.2), (1, .74, .46), 210, 1.2) # arkadan kenar ışığı
    isik((2.9, 1.25, -5.6), (4.6, .6, -7.6), (1, .05, .02), 42, .5); isik((-2.0, 1.15, -3.6), (-6, .6, -2.2), (1, .92, .78), 160, .3) # stop ve far
    for q, (zz, gk, rk) in enumerate(((-7.0, .30, (.17, .22, .30)), (-11, .42, (.15, .20, .29)), (-18, .60, (.13, .18, .27)))): # sis katları: yere yakın yoğun, yukarı doğru seyrelir
        gy, gx = np.mgrid[0:96, 0:192]; a = np.clip(1.02 - gy / 96, 0, 1) ** 1.25 * (.62 + .55 * gur(np.stack([gx.ravel() / 26., gy.ravel() / 20., np.full(gx.size, q * 3.)], 1).astype(np.float32), 1.0, 5 + q).reshape(gx.shape)); R_ = np.zeros((96, 192, 4), np.float32); R_[..., 0:3] = 1; R_[..., 3] = np.clip(a * gk * 1.5, 0, .92); im = bpy.data.images.new(f'sis{q}', 192, 96, alpha=True, float_buffer=True); im.pixels.foreach_set(R_.ravel()); m = mat(f'sis{q}', (0, 0, 0), 1, isima=rk, guc=.55); ti = m.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = im; m.node_tree.links.new(ti.outputs['Alpha'], m.node_tree.nodes['Principled BSDF'].inputs['Alpha']); g_ = -zz * 1.5 + 4; o = nesne('sis', np.array([(-g_, .3, zz), (g_, .3, zz), (g_, 10 - zz * .25, zz), (-g_, 10 - zz * .25, zz)], float), None, np.array([(0, 1, 2), (0, 2, 3)]), m, np.array([(0, 0), (1, 0), (1, 1), (0, 1)])); o.visible_shadow = False
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value, bg.inputs[1].default_value = (.030, .050, .088, 1), .85
    c = bpy.data.cameras.new('Kamera'); c.lens = float(os.environ.get('LENS', 22.5)); c.clip_start, c.clip_end = .03, 300; c.dof.use_dof = True; c.dof.focus_distance = 1.75; c.dof.aperture_fstop = 5.6; o = bpy.data.objects.new('Kamera', c); o.location = Z(KAM); o.rotation_euler = (Z(BAKIS) - o.location).to_track_quat('-Z', 'Y').to_euler(); o.rotation_euler.rotate_axis('Z', D_(-4.5)); s.collection.objects.link(o); s.camera = o
    s.render.engine = 'CYCLES'; s.cycles.samples = ornek; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 20; s.cycles.sample_clamp_indirect = 4; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .42; s.render.image_settings.file_format = 'PNG'; s.render.filepath = yol
    if os.environ.get('KES'): x0, y0, x1, y1 = (float(v) for v in os.environ['KES'].split(',')); s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x0, x1, 1 - y1, 1 - y0
    bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    W, H = (int(v) for v in sys.argv[3].split('x')); cek(sys.argv[2], W, H, int(sys.argv[4]) if len(sys.argv) > 4 else 32)
