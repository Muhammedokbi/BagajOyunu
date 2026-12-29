"""Karakter kafası: ölçülerden yontulan yüz (SDF), boyanan ten dokusu, gözler, gözlük. Ölçüler kisi.py'de elle yazılıdır, fotoğraf okunmaz.
Çerçeve oyundaki figürün dinlenme duruşudur: y yukarı, z öne, göz çizgisi y=1.683, çene ucu 1.567, tepe 1.80."""
from sdf import *
from types import SimpleNamespace
import scipy.ndimage as nd
from PIL import Image, ImageDraw
EY, TW, TH, Y0, Y1 = 1.683, 1536, 1024, 1.440, 1.815
V0 = dict(en=1, ust=1, boy=1, elma=1, elma_c=0, yanak=0, cene=1, cene_uc=1, cene_z=0, cene_kare=0, goz_ara=.0325, goz_en=.0146, goz_ust=.0052, goz_alt=.0040, goz_eg=.05, goz_der=0, kapak=.0044, torba=.3,
          kas_y=1.6997, kas_cik=1, burun_en=1, burun_kop=1, burun_cik=0, burun_kem=0, burun_uc=1, burun_kalk=0, burun_boy=0, agiz_en=1, ust_d=1, alt_d=1, gul=0, agiz_y=0, kulak=1, kulak_ac=.42, kulak_y=0, boyun=1, kivrim=.6)
def ns(**k): return SimpleNamespace(**{**V0, **k})

def olc(q, P):
    """Yüz boyu: göz çizgisinin altı ve üstü ayrı ayrı uzar"""
    y = P[:, 1]; alt = EY - y; c = .116; return np.stack([np.abs(P[:, 0]), np.where(alt <= 0, EY + (y - EY) / q.ust, np.where(alt < c * q.boy, EY - alt / q.boy, y + c * q.boy - c)), P[:, 2]], 1).astype(np.float32)
def goz_mer(q): return np.array([q.goz_ara, EY, .0735 - q.goz_der], np.float32)
def goz_cer(q, Q): p = Q - goz_mer(q); c, s = math.cos(q.goz_eg), math.sin(q.goz_eg); return np.stack([p[:, 0] * c + p[:, 1] * s, -p[:, 0] * s + p[:, 1] * c, p[:, 2]], 1)
def acik(q, p):
    """Göz açıklığı (eksi: içeride), üst ve alt kapak eğrisi. t: iç köşe -1, dış köşe +1"""
    t = np.clip(p[:, 0] / q.goz_en, -1, 1); k = np.maximum(1 - t * t, 0) ** .72; yu = q.goz_ust * k * (1 - .10 * t); yl = -q.goz_alt * k * (1 + .20 * t); return np.maximum(np.maximum(p[:, 1] - yu, yl - p[:, 1]), np.abs(p[:, 0]) - q.goz_en), yu, yl, t
def agiz_cizgi(q, x): u = np.clip(x / (.0268 * q.agiz_en), 0, 1.3); return 1.6124 + q.agiz_y + q.gul * .0052 * u ** 2 - .00035 * np.cos(np.clip(x / .008, 0, 1) * PI) * (1 - q.gul * .5)
def dudak_n(q):
    m, g, a = .0268 * q.agiz_en, q.gul, q.agiz_y; ku, ka = q.ust_d, q.alt_d
    ust = ([(0, 1.6166 + a, .1012), (.0058, 1.6180 + a, .1008), (m * .60, 1.6156 + a + g * .0016, .0962 - g * .001), (m * .97, 1.6126 + a + g * .0050, .0862 - g * .003)], [.0031 * ku, .0035 * ku, .0028 * ku, .0012])
    alt = ([(0, 1.6070 + a, .1002), (.0085, 1.6073 + a, .0990), (m * .66, 1.6090 + a + g * .0022, .0935 - g * .001), (m * .95, 1.6118 + a + g * .0050, .0864 - g * .003)], [.0047 * ka, .0046 * ka, .0035 * ka, .0012]); return ust, alt
def dudak(q, Q): (a, ra), (b, rb) = dudak_n(q); return zincir(Q, a, ra, .002), zincir(Q, b, rb, .003)
def kulak(q, Q):
    k = 1 / q.kulak; c, s = math.cos(q.kulak_ac), math.sin(q.kulak_ac); g = np.array([s, 0, -c]); w = np.array([c, 0, s]); yk = np.array([0, .985, -.17]); p = (Q - np.array([.0640 * q.en, 1.672 + q.kulak_y, -.004], np.float32)) * k; K = np.stack([p @ yk, p @ g, p @ w], 1).astype(np.float32)
    d = elips(K, (.002, .0130, 0), (.0290, .0155, .0026)); sar = [(.002, .0050, .0010), (.014, .0010, .0012), (.0255, .0055, .0022), (.0300, .0140, .0026), (.0245, .0235, .0030), (.0110, .0285, .0030), (-.0040, .0268, .0026), (-.0165, .0190, .0016), (-.0235, .0120, .0006)]
    d = smin(d, zincir(K, sar, [.0022, .0025, .0028, .0030, .0030, .0029, .0027, .0025, .0024], .001), .0022); d = smin(d, zincir(K, [(.0200, .0125, .0016), (.0125, .0182, .0030), (.0000, .0192, .0034), (-.0110, .0150, .0030), (-.0145, .0098, .0026)], [.0018, .0024, .0027, .0026, .0022], .001), .0020)
    d = smax(d, -elips(K, (-.0010, .0092, .0052), (.0115, .0072, .0058)), .0020); d = smin(d, elips(K, (-.0050, .0022, .0030), (.0048, .0028, .0034)), .0020); d = smin(d, elips(K, (-.0240, .0072, .0004), (.0078, .0072, .0034)), .0040); return d / k
def kafa_sdf(q):
    m = .0268 * q.agiz_en; ck = .0385 * q.cene
    def f(P):
        Q = olc(q, P); x, y, z = Q[:, 0], Q[:, 1], Q[:, 2]
        d = elips(Q, (0, 1.716, -.008), (.0752 * q.en, .0865, .0980)); d = smin(d, elips(Q, (0, 1.722, .026), (.0590 * q.en, .0560, .0640)), .020); d = smin(d, elips(Q, (0, 1.654, .025), (.0585 * q.elma, .0780, .0615)), .022)
        d = smin(d, kapsul(Q, (ck, 1.6215 + .004 * q.cene_kare, .002), (.0120 * q.cene_uc, 1.5845, .0730 + q.cene_z), .0170 + .002 * q.cene_kare, .0140), .024); d = smin(d, elips(Q, (0, 1.5850, .0765 + q.cene_z), (.0205 * q.cene_uc, .0180, .0190)), .015)
        d = smin(d, elips(Q, (.0435 * q.elma, 1.6620, .0550 + .003 * q.elma_c), (.0215, .0170, .0235)), .020); yn = q.yanak; d = smin(d, elips(Q, (.0350, 1.6310, .0500), (.0235 + .008 * yn, .0260 + .004 * yn, .0275 + .007 * yn)), .022)
        d = smin(d, kapsul(Q, (.0090, 1.7015, .0828), (.0440, 1.7015, .0650), .0105 * q.kas_cik, .0088 * q.kas_cik), .014); d = smax(d, -elips(Q, (.0880, 1.7120, .0420), (.0150, .0300, .0330)), .018); d = smax(d, -elips(Q, (q.goz_ara + .0005, 1.6840, .0958), (.0220, .0150, .0162)), .012)
        # burun
        by, cz = q.burun_boy, q.burun_cik; uc = np.array([0, 1.6465 + by + q.burun_kalk * .003, .1118 + cz]); kp = q.burun_kop
        d = smin(d, zincir(Q, [(0, 1.6885, .0838), (0, 1.6685 + by * .5, .1002 + cz * .60 + q.burun_kem * .0035), uc + (0, .0012, -.0010)], [.0050 * kp, .0054 * kp, .0064 * q.burun_uc], .006), .010); d = smin(d, elips(Q, (0, 1.6590 + by * .6, .0880 + cz * .3), (.0140 * q.burun_en ** .5, .0220, .0140)), .009); d = smin(d, elips(Q, uc + (0, -.0004, -.0016), (.0094 * q.burun_uc, .0078 * q.burun_uc, .0098)), .008)
        be = q.burun_en; d = smin(d, elips(Q, (.0112 * be, 1.6420 + by, .0982 + cz * .4), (.0068 * be ** .4, .0068, .0108)), .0052); d = smin(d, kapsul(Q, (0, 1.6395 + by, .1080 + cz * .8), (0, 1.6375 + by, .0960), .0036, .0040), .0030); d = smax(d, -kapsul(Q, (.0060 * be, 1.6352 + by, .1060 + cz * .6), (.0074 * be, 1.6440 + by, .0985 + cz * .4), .0034, .0027), .0020)
        # ağız
        d = smin(d, elips(Q, (0, 1.6115 + q.agiz_y, .0740), (.0275 * q.agiz_en, .0195, .0258)), .014); d = smin(d, elips(Q, (0, 1.6270 + q.agiz_y * .5 + by * .5, .0755), (.0215 * q.agiz_en ** .5, .0165, .0232)), .012); a, b = dudak(q, Q); d = smin(d, np.minimum(a, b), .0046); on = ss(m * 1.10, m * .86, x) * ss(.078, .086, z); d = d + .0024 * np.exp(-((y - agiz_cizgi(q, x)) / .00100) ** 2) * on
        d = d + .0007 * np.exp(-(x / .0032) ** 2 - ((y - 1.6265 - q.agiz_y * .5) / .0055) ** 2) * (z > .08) # burun altı oluğu
        kv = kapsul(Q, (.0168 * be ** .5, 1.6460 + by, .0920), (.0300 * q.agiz_en ** .5 + .002 * q.gul, 1.6170 + q.gul * .003, .0800), 0); d = d + (.0009 * q.kivrim + .0010 * q.gul) * np.exp(-(kv / .0036) ** 2) # burundan ağza inen çizgi
        d = d + .0008 * np.exp(-(x / .013) ** 2 - ((y - 1.5985 - q.agiz_y) / .0035) ** 2) * (z > .07)
        # göz kapakları
        p = goz_cer(q, Q); on = p[:, 2] > -.001; e = elips(p, (0, 0, 0), (.0170, .0148, .0147)); s, yu, yl, t = acik(q, p); d = smin(d, e, .0065); kat = np.exp(-((p[:, 1] - yu - q.kapak) / .0011) ** 2) * ss(1.15, .8, np.abs(p[:, 0]) / q.goz_en) * on; d = d + .0012 * kat; d = d + .0006 * q.torba * np.exp(-((p[:, 1] - yl + .0052) / .0016) ** 2) * ss(1.1, .5, np.abs(t)) * on
        d = smin(d, elips(p, (-q.goz_en * .93, -.0006, .0088), (.0026, .0020, .0022)), .0012); d = np.where(on, smax(d, -np.maximum(s, -p[:, 2]), .0011), d)
        # kulak, boyun
        d = smin(d, kulak(q, Q), .0045); bn = q.boyun; d = smin(d, kapsul(Q, (0, 1.590, -.016), (0, 1.420, -.024), .0500 * bn, .0565 * bn), .018); d = smin(d, kapsul(Q, (.0470, 1.620, -.024), (.0125, 1.452, .0270 * bn), .0088, .0075), .014); return smin(d, elips(Q, (0, 1.5320, .0325 * bn), (.0070, .0120, .0080)), .018)
    return f

# ---- ağ: göz, ağız ve kulak çevresi ince, öbür yerler kaba ----
def _eksen(*p):
    a = [p[0]]
    for s, h in p[1:]: n = max(1, round((s - a[-1]) / h)); a += list(np.linspace(a[-1], s, n + 1)[1:])
    return np.array(a, np.float32)
def yuz_agi(f, ucgen):
    X, Y, Z = _eksen(0, (.056, .0012), (.106, .0021)), _eksen(1.440, (1.594, .0032), (1.726, .0011), (1.818, .0032)), _eksen(-.116, (-.044, .0034), (.004, .0015), (.040, .0030), (.128, .0012)); K = 3
    g = lambda x, y, z: np.stack([a.ravel() for a in np.meshgrid(x, y, z, indexing='ij')], 1).astype(np.float32); kx, ky, kz = [np.unique(np.append(a[::K], a[-1])) for a in (X, Y, Z)]; C = f(g(kx, ky, kz)).reshape(len(kx), len(ky), len(kz))
    from scipy.interpolate import RegularGridInterpolator as RG; P = g(X, Y, Z); D = RG((kx, ky, kz), C)(P).astype(np.float32); y = np.abs(D) < .0085; D[y] = f(P[y]); D = D.reshape(len(X), len(Y), len(Z)); D = np.concatenate([D[:0:-1], D], 0); X2 = np.concatenate([-X[:0:-1], X])
    V, T, _, _ = marching_cubes(D, 0, gradient_direction='ascent', allow_degenerate=False); V = np.stack([np.interp(V[:, k], np.arange(len(a)), a) for k, a in enumerate((X2, Y, Z))], 1).astype(np.float32); return sade(V, T, ucgen)
def ao_isin(V, N, P, F, menzil=.05, isin=20, tohumu=3):
    """Köşe başına örtülme"""
    r = np.random.default_rng(tohumu); u = r.random((isin, 2)); fi = u[:, 0] * TAU; z = np.sqrt(1 - u[:, 1] * .96); s = np.sqrt(1 - z * z); Y = np.stack([np.cos(fi) * s, np.sin(fi) * s, z], 1); at = BVHTree.FromPolygons(P.tolist(), F.tolist(), all_triangles=True).ray_cast; A = np.ones(len(V), np.float32)
    x = np.where((np.abs(N[:, 1]) < .9)[:, None], np.array([0, 1, 0]), np.array([1, 0, 0])); tx = np.cross(x, N); tx /= np.linalg.norm(tx, axis=1, keepdims=True) + 1e-9; ty = np.cross(N, tx); O = (V + N * .0012).tolist()
    for i in range(len(V)):
        h = 0.0
        for y in (Y[:, :1] * tx[i] + Y[:, 1:2] * ty[i] + Y[:, 2:] * N[i]).tolist():
            c = at(O[i], y, menzil)[3]
            if c is not None: h += 1 - (c / menzil) ** .6 * .8
        A[i] = 1 - h / isin
    return np.clip(A * 1.10, .05, 1)

# ---- doku ----
def g_u(a): s = np.abs(a) / PI; return .5 + .5 * np.sign(a) * (.4 * s + .6 * (1 - (1 - s) ** 2))
def g_a(u): v = (u - .5) * 2; s = np.abs(v); return np.sign(v) * (1.6 - np.sqrt(np.maximum(1.6 ** 2 - 2.4 * s, 0))) / 1.2 * PI
def uv(V): return np.stack([g_u(np.arctan2(V[:, 0], V[:, 2])), (V[:, 1] - Y0) / (Y1 - Y0)], 1).astype(np.float32)
def yer_harita(f, w=384, h=256):
    """Dokunun her noktasına düşen yüzey konumu (yarısı hesaplanır, öbür yarısı ayna)"""
    a = np.maximum(g_a((np.arange(w // 2) + .5) / w + .5), 0); y = Y1 - (np.arange(h) + .5) / h * (Y1 - Y0); A, Y = np.meshgrid(a, y); S, C = np.sin(A).ravel(), np.cos(A).ravel(); r = np.full(S.shape, .150, np.float32); Yr = Y.ravel(); can = np.ones(len(r), bool)
    for _ in range(46):
        i = np.flatnonzero(can); d = f(np.stack([S[i] * r[i], Yr[i], C[i] * r[i]], 1).astype(np.float32)); r[i] -= np.maximum(d * .8, .0003); can[i] = (d > .0006) & (r[i] > .002)
    P = np.stack([S * r, Yr, C * r], 1).reshape(h, w // 2, 3).astype(np.float32); Q = P[:, ::-1].copy(); Q[..., 0] *= -1; P = np.concatenate([Q, P], 1); return np.stack([nd.zoom(P[..., k], (TH / h, TW / w), order=1, mode='nearest', grid_mode=True) for k in range(3)], -1)
def gurultu2(w, h, f, r, okt=4):
    """Yumuşak lekeli gürültü, ortalaması 0"""
    s = np.zeros((h, w), np.float32); g = 1.0
    for _ in range(okt): n = r.standard_normal((max(3, int(h / w * f)) + 3, f + 3)).astype(np.float32); z = nd.zoom(n, (h / (n.shape[0] - 3), w / (n.shape[1] - 3)), order=3)[:h, :w]; s += z * g; g *= .55; f *= 2
    return s / 1.6
class Boya:
    """Kıl çizgileri için iki kat büyük maske"""
    def __init__(s): s.i = Image.new('L', (TW * 2, TH * 2), 0); s.c = ImageDraw.Draw(s.i)
    def cizgi(s, N, k, g):
        """N: [(x,y,z)...] yüzey noktaları; k kalınlık (piksel, 2x), g koyuluk 0-255"""
        p = [(float(g_u(np.float64(math.atan2(a, c)))) * TW * 2, (Y1 - b) / (Y1 - Y0) * TH * 2) for a, b, c in N]
        if max(q[0] for q in p) - min(q[0] for q in p) < TW: s.c.line(p, fill=int(g), width=max(1, int(round(k))))
    def al(s): return np.asarray(s.i.resize((TW, TH), Image.BOX), np.float32) / 255
def yuzde(P, x, y): # (x,y) önden bakışta: dokudaki en yakın yüzey z'si
    j = int(np.clip((Y1 - y) / (Y1 - Y0) * TH, 0, TH - 1)); s = P[j]; on = s[:, 2] > .02; i = np.argmin(np.abs(s[:, 0] - x) + (~on) * 9); return float(s[i, 2])
def renk(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
def doku(q, k, f, tohumu):
    """Ten dokusu (sRGB). k: renkler, kaş, sakal, ben, sivilce, saç dibi"""
    r = np.random.default_rng(tohumu); P = yer_harita(f); H, W = TH, TW; Pd = P.reshape(-1, 3); Q = olc(q, Pd); x, y, z = Q[:, 0], Q[:, 1], Q[:, 2]; X = Pd[:, 0]; M = lambda v: v.reshape(H, W).astype(np.float32); sh = lambda c, s: M(np.exp(-(((Q - np.asarray(c, np.float32)) / np.asarray(s, np.float32)) ** 2).sum(1)))
    ten = renk(k.ten); C = np.ones((H, W, 3), np.float32) * ten; n1, n2, n3 = gurultu2(W, H, 9, r), gurultu2(W, H, 46, r, 3), gurultu2(W, H, 190, r, 2); C *= (1 + .035 * n1 + .030 * n2 + .028 * n3)[..., None]
    def kar(C, c, m): m = np.clip(m, 0, 1)[..., None]; return C * (1 - m) + np.asarray(c, np.float32) * m
    kiz = ten * np.array([1.05, .76, .72]); koyu = ten * np.array([.62, .52, .50]); al = k.allik; by = q.burun_boy
    C = kar(C, kiz, al * (.55 * sh((.040, 1.655, .070), (.022, .018, .03)) + .75 * sh((0, 1.6455 + by, .116), (.012, .012, .02)) + .5 * sh((.013, 1.642 + by, .1), (.008, .008, .02)) + .35 * sh((0, 1.585, .09), (.018, .012, .03)) + .9 * sh((.078, 1.672, -.02), (.016, .034, .03))) * (1 + .35 * n2)); C = kar(C, ten * np.array([1.05, 1.06, 1.04]), .35 * sh((0, 1.735, .09), (.035, .022, .04)))
    # göz çevresi
    p = goz_cer(q, Q); s, yu, yl, t = acik(q, p); on = p[:, 2] > 0; C = kar(C, koyu * np.array([1.0, .92, 1.02]), k.morluk * M(np.exp(-((p[:, 0] + .003) / .017) ** 2 - ((p[:, 1] + .0085) / .0062) ** 2) * on) + .55 * k.morluk * M(np.exp(-((p[:, 0] + .012) / .010) ** 2 - ((p[:, 1] - .004) / .010) ** 2) * on)); C = kar(C, koyu, .42 * M(np.exp(-((p[:, 1] - yu - q.kapak) / .0011) ** 2) * ss(1.2, .8, np.abs(p[:, 0]) / q.goz_en) * on))
    C = kar(C, np.array([.10, .055, .045]), .92 * M(ss(.0013, .0002, s) * (p[:, 1] > (yu + yl) / 2) * on)); C = kar(C, ten * np.array([.92, .62, .60]), .6 * M(ss(.0012, .0002, s) * (p[:, 1] <= (yu + yl) / 2) * on)); C = kar(C, np.array([.70, .36, .33]), M(np.exp(-((p[:, 0] + q.goz_en * .93) / .0022) ** 2 - ((p[:, 1] + .0006) / .0020) ** 2) * on) * .8)
    # dudaklar
    du, da = dudak(q, Q); cz = agiz_cizgi(q, x); dd = renk(k.dudak); lm = M(np.maximum(ss(.0019, .0002, du) * (y >= cz), ss(.0021, .0002, da) * (y < cz)) * (z > .078)); lm = nd.gaussian_filter(lm, 1.0); C = kar(C, dd * (1 + .10 * n3 + .05 * n2)[..., None], lm * .86); C = kar(C, dd * .80, lm * M(y > cz) * .38); C = kar(C, np.array([.115, .035, .035]), M(np.exp(-((y - cz) / .00075) ** 2) * ss(.0268 * q.agiz_en, .0215 * q.agiz_en, x) * (z > .076)) * .85); C = kar(C, np.array([.10, .035, .03]), .9 * M(np.exp(-(kapsul(Q, (.0060 * q.burun_en, 1.6352 + by, .1060 + q.burun_cik * .6), (.0074 * q.burun_en, 1.6440 + by, .0985 + q.burun_cik * .4), 0) / .0034) ** 4)))
    C = kar(C, koyu, .30 * M(np.exp(-(kapsul(Q, (.0168 * q.burun_en ** .5, 1.6460 + by, .0920), (.0300 * q.agiz_en ** .5, 1.6170 + q.gul * .003, .0800), 0) / .0026) ** 2)) * (q.kivrim + q.gul))
    # sivilce, ben
    for _ in range(int(k.sivilce)): a, b = r.uniform(.012, .058) * r.choice((-1, 1)), r.choice((r.uniform(1.605, 1.665), r.uniform(1.72, 1.75)), p=(.8, .2)); w = r.uniform(.0009, .0021); m = M(np.exp(-((X - a) ** 2 + (Pd[:, 1] - b) ** 2) / w ** 2) * (z > .02)); C = kar(C, ten * np.array([.96, .55, .52]), m * r.uniform(.35, .8))
    for a, b, w in k.ben: C = kar(C, np.array([.16, .09, .07]), M(np.exp(-(((X - a) ** 2 + (Pd[:, 1] - b) ** 2) / w ** 2) ** 2) * (z > .02)) * .85)
    # kaş: iç uçta dik, dışa doğru yatan kıllar
    kr = renk(k.kas_renk); B = Boya(); ky, kk = q.kas_y, k.kas_kal
    for yon in (-1, 1):
        for i in range(int(330 * k.kas_yog)):
            u = r.random() ** .92; u = .0 + u; ox = k.kas_ic + (k.kas_dis - k.kas_ic) * u; ort = ky - .0024 + (k.kas_yay + .0026) * math.sin(min(1, u / .70) * PI / 2) ** 1.15 - k.kas_dus * max(0, u - .62) ** 1.5 * 2.6; ka = kk * (.62 + .55 * math.sin(min(1, u * 1.25) * PI)) * (1 - .72 * max(0, u - .5) * 1.7); e = r.uniform(-1, 1); a0 = ox + r.normal(0, .0004); b0 = ort + e * ka * .5; egm = (1.05 * (1 - u) ** 2.4 + .34 - .95 * u) - e * .45 + r.normal(0, .10); L = r.uniform(.0050, .0082) * (1 - .25 * u); a1, b1 = a0 + math.cos(egm) * L, b0 + math.sin(egm) * L * .72; bz = lambda a, b: (yon * a, b, yuzde(P, a, b)); B.cizgi([bz(a0, b0), bz((a0 + a1) / 2, (b0 + b1) / 2 + .0002), bz(a1, b1)], r.choice((2, 2, 3)), r.uniform(150, 245))
    km = nd.gaussian_filter(B.al(), .45); C = kar(C, kr * 1.3 + ten * .10, nd.gaussian_filter(km, 3.2) * .55); C = kar(C, kr, km * 1.05)
    # sakal gölgesi ve kıllar
    if k.sakal > 0 or k.biyik > 0:
        cb = ss(1.612, 1.590, y) * ss(.066, .050, x); ya = ss(.030, .052, x) * ss(1.652, 1.612, y) * ss(-.012, .010, z); bo = ss(1.535, 1.572, y); bi = np.exp(-((y - 1.6245 - q.agiz_y) / .0062) ** 2) * ss(.030 * q.agiz_en, .022 * q.agiz_en, x) * (z > .06) * (1 - .55 * np.exp(-(x / .0028) ** 2)); alt = np.exp(-(x / .0065) ** 2 - ((y - 1.5965 - q.agiz_y) / .0045) ** 2)
        s = np.clip(np.maximum(cb * .9, ya * k.yan) * bo + alt * .5, 0, 1); yog = M(np.clip(s * k.sakal + bi * k.biyik, 0, 1.4)) * (1 - lm); C = kar(C, ten * np.array([.60, .58, .60]), nd.gaussian_filter(yog, 5) * .42); B = Boya(); sr = renk(k.sakal_renk); ys, xs = np.nonzero(r.random((H, W)) < yog * .115)
        for j, i in zip(ys.tolist(), xs.tolist()): c = B.c; L = r.uniform(1.5, 5.5) * k.kil_boy; e = r.normal(0, .35); c.line([(i * 2, j * 2), (i * 2 + math.sin(e) * L, j * 2 + math.cos(e) * L)], fill=int(r.uniform(90, 215)), width=int(r.choice((1, 1, 2))))
        C = kar(C, sr, nd.gaussian_filter(B.al(), .35) * .95)
    # saç dibi: tutamların altında ten görünmesin; kısa kesimde kıl kıl
    if k.dip is not None:
        c = np.array([0, 1.705, -.005]); v = Pd - c; az = np.abs(np.arctan2(v[:, 0], v[:, 2])); el = np.arctan2(v[:, 1], np.hypot(v[:, 0], v[:, 2])); m = M(k.dip(az, el)); hr = renk(k.sac_renk); gr = r.random((H, W)).astype(np.float32); ky2 = nd.gaussian_filter(gr, (1.5, .55)); ky2 = np.clip((ky2 - ky2.mean()) / ky2.std() * .5 + .5, 0, 1); C = kar(C, hr * 1.15, m * np.clip(.50 + .5 * m - .30 * (1 - m) * ky2 * 2 + (ky2 - .5) * .9 * (1 - m), 0, 1))
    if k.kir > 0: kl = np.clip(gurultu2(W, H, 7, r) * .8 + .1, 0, 1) * np.clip(gurultu2(W, H, 60, r, 3) + .7, 0, 1.3); C = kar(C, np.array([.12, .085, .06]), kl * k.kir)
    if k.kan is not None: C = k.kan(C, kar, P, M, X, Pd, r, n2, n3)
    return np.clip(C, 0, 1)
KAF = dict(ten='c99a7c', dudak='b06a62', allik=.55, morluk=.32, sivilce=2, ben=(), kas_renk='1d1512', kas_kal=.0086, kas_yog=1, kas_ic=.0085, kas_dis=.0485, kas_yay=.0042, kas_dus=.0060, sakal=.25, biyik=.3, yan=.6, sakal_renk='241a16', kil_boy=1, sac_renk='17110f', dip=None, kir=0, kan=None)
def boya_ns(**k): return SimpleNamespace(**{**KAF, **k})

# ---- gözler: gözbebeği, iris, ak; renk köşede ----
def gozler(q, iris='3a2114', ak=(.70, .66, .62), kizil=.25, tohumu=1):
    r = np.random.default_rng(tohumu); R0, n = .0128, 40; ac = [0, 6, 11, 11.8, 16, 21, 25.5, 27.5, 30, 38, 52, 70, 88]; ir = renk(iris) ** 2.2; ak = np.array(ak); Vt, Ct, T = [], [], []; cz = [1 + .45 * r.uniform(-1, 1) for _ in range(n)]
    for a in ac:
        w = math.radians(a); kb = .0009 * max(0, 1 - (a / 29) ** 2) # kornea bombesi
        for j in range(n):
            t = j / n * TAU; d = np.array([math.sin(w) * math.cos(t), math.sin(w) * math.sin(t), math.cos(w)]); Vt.append(d * (R0 + kb))
            if a <= 11: c = np.array([.0015, .0012, .0012])
            elif a <= 27.5: u = (a - 11.8) / 15.7; c = ir * (1.55 - .5 * u) * cz[j] * (1 if u < .8 else .55)
            elif a <= 30: c = ir * .25 + ak * .12
            else: c = ak * (1 - .25 * (a - 30) / 60) * np.array([1, 1 - kizil * .30 * (a - 30) / 58 - .03 * r.random(), 1 - kizil * .34 * (a - 30) / 58 - .03 * r.random()])
            Ct.append(c * (1 - .55 * float(ss(.0012, .0062, d[1] * R0)))) # üst kapağın gölgesi
    for i in range(len(ac) - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; T += [(a, a + n, b + n), (a, b + n, b)]
    Vt, Ct, T = np.array(Vt, np.float32), np.array(Ct, np.float32), np.array(T, np.int32); V, N, C, F = [], [], [], []
    for s in (-1, 1): E = goz_mer(q) * np.array([s, 1, 1]); V.append(Vt + E.astype(np.float32)); N.append(Vt / np.linalg.norm(Vt, axis=1, keepdims=True)); C.append(Ct); F.append(T + len(Vt) * (0 if s < 0 else 1))
    V, N, C, F = map(np.concatenate, (V, N, C, F)); return V, N, np.zeros((len(V), 2), np.float32), np.concatenate([np.clip(C, 0, 1), np.ones((len(C), 1), np.float32)], 1).astype(np.float32), F
def kirpik(q, f, r, n=17):
    """Üst kapaktan öne ve yukarı kıvrılan kirpikler"""
    V, N, C, T = [], [], [], []; E = goz_mer(q); c, s = math.cos(q.goz_eg), math.sin(q.goz_eg)
    for yon in (-1, 1):
        for i in range(n):
            t = -.80 + 1.72 * i / (n - 1); k = max(1 - t * t, 0) ** .72; a, b = q.goz_en * t, q.goz_ust * k * (1 - .10 * t); X, Y = E[0] + a * c - b * s, E[1] + a * s + b * c; z = E[2] + math.sqrt(max(.0146 ** 2 - (a * .87) ** 2 - b * b, 1e-7)); L = .0052 * (.75 + .5 * (t + 1) / 2) * r.uniform(.8, 1.15); p0 = np.array([X, Y, z]); p1 = p0 + np.array([.22 * t, .12, .95]) * L * .55; p2 = p0 + np.array([.42 * t, .58, 1.05]) * L; w = np.array([.00030, 0, 0]); b0 = len(V); V += [p0 - w, p0 + w, p1 - w * .8, p1 + w * .8, p2]; T += [(b0, b0 + 1, b0 + 3), (b0, b0 + 3, b0 + 2), (b0 + 2, b0 + 3, b0 + 4)];
        if yon < 0: K = len(V); V = [v * np.array([-1, 1, 1]) for v in V]
    V = np.array(V, np.float32); return V, np.tile(np.array([0, .5, .87], np.float32), (len(V), 1)), np.zeros((len(V), 2), np.float32), np.tile(np.array([.006, .004, .004, 1], np.float32), (len(V), 1)), np.array(T, np.int32)

# ---- gözlük ----
def hortum_ag(P, r, n=8, kapali=False):
    """Çizgi boyunca boru: V, N, T"""
    P = np.asarray(P, np.float32); m = len(P); t = np.gradient(P, axis=0) if not kapali else np.roll(P, -1, 0) - np.roll(P, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; u = np.cross(t, [0, 0, 1.0]); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9; v = np.cross(t, u); r = np.broadcast_to(np.asarray(r, np.float32), (m,)) if np.ndim(r) < 2 else r; V, N = [], []
    for j in range(n): a = j / n * TAU; d = u * math.cos(a) + v * math.sin(a); N.append(d); V.append(P + d * r[:, None])
    V, N = np.stack(V, 1).reshape(-1, 3), np.stack(N, 1).reshape(-1, 3); T = []
    for i in range(m if kapali else m - 1):
        k = (i + 1) % m
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, k * n + j, k * n + (j + 1) % n; T += [(a, c, d), (a, d, b)]
    return V.astype(np.float32), N.astype(np.float32), np.array(T, np.int32)
def gozluk(q, tur):
    """Dönen: {malzeme: (V, N, U, C, T)}. yuvarlak: saydam çerçeve, altın köprü; ince: üst yarısı koyu ince çerçeve"""
    cx, cy, z0 = q.goz_ara + .0008, EY - (.0035 if tur == 'yuvarlak' else .0005), .1000; rx, ry, us = (.0240, .0215, 2.5) if tur == 'yuvarlak' else (.0245, .0135, 3.4); A = np.linspace(0, TAU, 45)[:-1]; c, s = np.cos(A), np.sin(A); E = np.stack([np.sign(c) * np.abs(c) ** (2 / us) * rx, np.sign(s) * np.abs(s) ** (2 / us) * ry * (1 + .06 * np.sign(s))], 1); O = {'cerceve': [], 'altin': [], 'mercek': []}; za = lambda x: z0 - (np.abs(x) / .072) ** 2 * .0150
    for y in (-1, 1):
        x = (cx + E[:, 0]) * y; R = np.stack([x, cy + E[:, 1], za(x)], 1)
        if tur == 'yuvarlak': O['cerceve'].append(hortum_ag(R, .0013, 7, True)); O['altin'].append(hortum_ag(R * [1, 1, 1] + [0, 0, .0009], .00055, 5, True))
        else: ust = np.concatenate([R[-3:], R[:26]]); O['cerceve'].append(hortum_ag(ust, np.concatenate([[.0008] * 3, np.full(26, .0012)]), 6)); O['altin'].append(hortum_ag(R, .0004, 4, True))
        m = np.array([[cx * y, cy, za(cx * y) + .0010]]); L = np.concatenate([m, R * [1, 1, 1]]); n = len(R); F = np.array([(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], np.int32); O['mercek'].append((L.astype(np.float32), np.tile(np.array([.10 * y, 0, .995], np.float32), (len(L), 1)), F))
        kx = (cx + rx * .97) * y; sx = .0725 * q.en * y; O['cerceve'].append(hortum_ag([(kx, cy + ry * .55, za(kx)), (kx + .0035 * y, cy + ry * .60, za(kx) - .004), (sx * 1.02, cy + ry * .62, .058), (sx, cy + .006, .020), (sx * .985, cy + .004, -.006), (sx * .965, cy - .010, -.026), (sx * .94, cy - .024, -.034)], np.array([.0016, .0017, .0014, .0012, .0013, .0015, .0014]) * (1 if tur == 'yuvarlak' else .85), 6))
        O['altin'].append(hortum_ag([((cx - rx * .80) * y, cy - .004, za(cx) + .0002), ((cx - rx * 1.02) * y, cy - .006, za(cx) - .004), (.0098 * y, cy - .0075, .0905)], .0005, 5))
    kp = [(x, cy + ry * .30 + .0022 * math.cos(x / (cx - rx) * 1.4), z0 + .0012) for x in np.linspace(-(cx - rx * .97), cx - rx * .97, 7)]; O['altin' if tur == 'yuvarlak' else 'cerceve'].append(hortum_ag(kp, .0010, 6)); R = {'cerceve': (.42, .36, .27) if tur == 'yuvarlak' else (.012, .012, .014), 'altin': (.62, .45, .20) if tur == 'yuvarlak' else (.10, .10, .11), 'mercek': (.9, .95, 1)}; S = {}
    for ad, l in O.items():
        V, N, T, k = [], [], [], 0
        for v, n, t in l: V.append(v); N.append(n); T.append(t + k); k += len(v)
        V, N, T = map(np.concatenate, (V, N, T)); S[ad] = (V, N, np.zeros((len(V), 2), np.float32), np.tile(np.array([*R[ad], 1], np.float32), (len(V), 1)), T)
    return S
