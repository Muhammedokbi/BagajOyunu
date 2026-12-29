"""Karakter gövdeleri: üst giyim, pantolon, ayakkabı, eller. Uzaklık işlevleriyle yontulur, dokusu üç boyutlu boyanıp açılıma basılır.
  python beden.py devrim alperen …      model/yer/beden-<ad>.bin.gz + gorsel/yuz/beden-<ad>.jpg      (BAK=1 RESIM=yol: yalnız fotoğraf)
Duruş oyunun iskeletiyle aynıdır (src/dunya/insan.js KEMIK). Köşe renginde kemik bilgisi taşınır: r A kemiği x15, g B kemiği x15, b B'nin payı, a parça."""
import os, sys
from sdf import *
from eller import birim
from PIL import Image
from types import SimpleNamespace
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import time
KOK = pathlib.Path(__file__).resolve().parents[2]; YUZ = KOK / 'gorsel/yuz'; ARA = pathlib.Path(os.environ.get('ARA', '/tmp/kafa-ara'))
O = .182; OMUZ, DIRSEK, BILEK = np.array([O, 1.430, -.012]), np.array([O + .085, 1.175, -.022]), np.array([O + .140, .935, .012]); KALCA, DIZ, AYAK = np.array([.095, .92, 0]), np.array([.102, .50, .014]), np.array([.106, .085, -.02])
def kad(y, *k): return np.interp(y, k[0::2], k[1::2])
OMZ = OMUZ + [-.012, -.027, 0] # kolun yontulduğu yer: eklemin biraz altı, omuz düşük dursun
def tekyan(P): Q = P.copy(); Q[:, 0] = np.abs(P[:, 0]); return Q
def yanno(P): return np.where(P[:, 0] < 0, 7.3, 0).astype(np.float32) # iki yanın kıvrımı ayrı olsun
def boru(P, a, b, ra, rb): # noktanın boru üstündeki yeri: uzaklık, boyu (0..1), açısı
    d = b - a; L = np.linalg.norm(d); d = d / L; q = P - a.astype(np.float32); t = np.clip(q @ d.astype(np.float32) / L, 0, 1); e = q - (t * L)[:, None] * d.astype(np.float32); yx = birim(np.cross(d, (0, 0, 1))); zx = np.cross(yx, d); return np.linalg.norm(e, axis=1) - (ra + (rb - ra) * t), t, np.arctan2(e @ zx.astype(np.float32), e @ yx.astype(np.float32))
# ---- üst giyim ----
def govde_enboy(y, k): # insan gövdesi: kalça, bel, göğüs, omuz
    a = kad(y, .60, .170, .80, .170, .92, .168, 1.04, .146, 1.14, .149, 1.28, .166, 1.37, .166, 1.44, .140, 1.50, .080); b = kad(y, .60, .112, .80, .112, .92, .110, 1.04, .098, 1.14, .103, 1.28, .116, 1.37, .108, 1.44, .084, 1.50, .062); return a + k.bol, b + k.bol * .95
def ust_parca(P, k):
    Q = tekyan(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = Q[:, 0]; s = yanno(P); a, b = govde_enboy(y, k); etek = ss(k.etek + .17, k.etek, y); a = a + k.acilma * etek; b = b + k.acilma * etek; ac = np.arctan2((z + .006) / b, x / a); n1 = gur(P, 5.5, k.no); n2 = gur(P, 13, k.no + 4)
    d = (np.hypot(x / a, (z + .006) / b) - 1) * np.minimum(a, b) * .90
    # kumaş: belde yatay toplanma, eteğe doğru dikey düşüş, koltuk altından göğse çekme
    kat = k.kat; bel = np.exp(-((y - k.bel) / .075) ** 2); d = d + kat * (.0052 * bel * np.sin(y * 105 + 1.9 * np.sin(ac * 2 + k.no) + n1 * 5) + .0044 * etek * np.sin(ac * 8 + n1 * 4) + .0024 * n2 + .0034 * np.exp(-((y - 1.30) / .07) ** 2) * ss(.085, .14, ax) * np.sin((ax * .7 + y) * 95 + n1 * 3))
    d = smin(d, kapsul(Q, (.026, 1.494, -.016), (.158, 1.424, -.014), .042 + k.bol * .3, .047 + k.bol * .72), .040); d = smax(d, y - 1.470 + .25 * np.maximum(0, z), .030); d = smin(d, elips(Q, (.085, 1.300, .030), (.075 + k.bol, .072, .078 + k.bol)), .035); d = smax(d, k.etek - y, .006)
    # kol
    rk = k.bol * .72; d1, t1, a1 = boru(Q, OMZ, DIRSEK, .0560 + rk, .0465 + rk); d2, t2, a2 = boru(Q, DIRSEK, BILEK + [0, k.kolagiz, 0], .0465 + rk, .0350 + rk * .75); K1 = gur(np.stack([t1 * 2.6 + s, np.cos(a1), np.sin(a1)], 1), 1.1, k.no + 9)
    kv = lambda t, an, f, faz: np.sin(t * f + 1.5 * np.sin(an + faz) + K1 * 4.5 + s); d1 = d1 + kat * (.0042 * ss(.45, .95, t1) * kv(t1, a1, 27, 1) * (.55 + .45 * np.cos(a1 - .6)) + .0030 * ss(.35, .0, t1) * kv(t1, a1, 15, 2)); d2 = d2 + kat * (.0046 * ss(.42, .02, t2) * kv(t2, a2, 25, 3) * (.55 + .45 * np.cos(a2 - .6)) + .0046 * ss(.62, .96, t2) * np.sin(t2 * 58 + 1.4 * np.sin(a2 + 1) + K1 * 5))
    kol = smin(d1, d2, .016); kol = smin(kol, elips(Q, OMZ, (.057 + rk, .056 + rk, .058 + rk)), .02)
    if k.manset: kol = np.where(t2 > .925, np.minimum(kol, d2 + .0012 * np.sin(a2 * 26) - .0010), kol)
    kol = smax(kol, (P[:, 1] * 0) + (tekyan(P) - (BILEK + [0, k.kolagiz, 0]).astype(np.float32)) @ birim(BILEK - DIRSEK), .004); return d, kol, ac, (t1, a1, t2, a2)
def yaka_sdf(P, k): # dik yaka ya da gömlek yakası: önü açık halka
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; r = np.hypot(x, (z + .010) * 1.06); on = np.maximum(0, z - .015); ust = k.yaka_ust - on * k.yaka_egim; R = k.yaka_r + (y - 1.47) * k.yaka_ac; d = np.maximum(np.abs(r - R) - k.yaka_kal, np.maximum(y - ust, 1.445 - y)); ag = np.abs(x) - (.004 + np.maximum(0, y - 1.455) * k.yaka_yarik); return np.where(z > 0, smax(d, -ag, .003), d)
def ust_sdf(k):
    def f(P):
        d, kol, ac, _ = ust_parca(P, k); Q = tekyan(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = Q[:, 0]; d = smin(d, kol, .042)
        if k.sisme: q = (y + .010 * np.cos(ac * 2)) / k.sisme; d = d - .0085 * np.abs(np.sin(q * PI)) ** .55 * ss(1.50, 1.44, y) + .004
        if k.lastik: d = np.where(y < k.etek + .048, d + .0030 + .0010 * np.sin(ac * 70), d)
        if k.on: # önü: fermuar şeridi ya da açık yaka
            yr = k.on * ss(k.on_alt, 1.46, y) * .062 + .0035; ic = smax(np.abs(x) - yr, -(z - .02), .004); d = smax(d, -np.maximum(ic, -(d + .0085)), .003)
        if k.cep:
            for cx, cy, w, h in k.cep: m = np.maximum(np.abs(ax - cx) - w, np.abs(y - cy) - h); d = d - .0045 * ss(.004, -.003, m) * (z > 0); kap = np.maximum(np.abs(ax - cx) - w - .002, np.abs(y - cy - h * .72) - h * .30); d = d - .0030 * ss(.003, -.002, kap) * (z > 0)
        d = smin(d, yaka_sdf(P, k), .006)
        if k.kapuson: # sırta düşen kapüşon
            r = np.hypot(x / 1.18, (z + .052) / .92); e = np.abs(np.hypot(r - .092, (y - 1.475 + .30 * np.maximum(0, -z - .05) - .10 * np.maximum(0, z + .02)) * .90) - .026) - .0055; e = np.where(z > .055, e + (z - .055) * 1.2, e); e = np.minimum(e, elips(P, (0, 1.405, -.122 - k.bol * .6), (.088, .080, .034))); d = smin(d, e + .0022 * np.sin(P @ np.array([60, 90, 40], np.float32) + gur(P, 9, 3) * 4), .012)
        if k.kemer: d = np.minimum(d, np.maximum(np.abs((np.hypot(x / (govde_enboy(y, k)[0] + .007), (z + .006) / (govde_enboy(y, k)[1] + .007)) - 1) * .12) - .0030, np.abs(y - k.kemer) - .021))
        return d
    return f
# ---- pantolon ----
def pan_sdf(k):
    def f(P):
        Q = tekyan(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = Q[:, 0]; s = yanno(P); r = k.paca; d1, t1, a1 = boru(Q, np.array([.088, .90, -.004]), DIZ, .0830 + r * .5, .0590 + r); d2, t2, a2 = boru(Q, DIZ, np.array([.106, .075, -.018]), .0590 + r, .0480 + r * 1.2 + .0125 * k.bot); K1 = gur(np.stack([y * 5 + s, np.cos(a1), np.sin(a1)], 1), 1.0, k.no + 21); n = gur(P, 12, k.no + 30)
        dz = np.exp(-((y - .50) / .075) ** 2); w = .0040 * dz * np.sin(y * 92 + 1.6 * np.sin(a1 + 1) + K1 * 5) + .0058 * ss(.25, .11, y) * np.sin(y * 150 + 1.8 * np.sin(a2 + s) + K1 * 4) + .0030 * n * ss(.95, .7, y); d = smin(d1 + w, d2 + w, .018)
        a, b = kad(y, .70, .150, .86, .160, .96, .157, 1.03, .150), kad(y, .70, .098, .86, .108, .96, .104, 1.03, .096); ks = (np.hypot(x / a, (z + .006) / b) - 1) * .098; ks = smax(ks, np.abs(y - .915) - .105, .02); ks = ks + .0030 * np.sin((np.abs(ax - .02) * 1.3 - y) * 100 + K1 * 3) * ss(.75, .82, y) * ss(.92, .84, y); ks = ks + .016 * ss(k.etek + .002, k.etek + .035, y); d = smin(d, ks, .030); d = smax(d, -(kapsul(P, (0, .60, -.06), (0, .60, .06), .0)) * 0 - 1, .001)
        if k.kargo: m = np.maximum(np.abs(y - .625) - .075, np.abs(z - .000) - .058); d = d - .0080 * ss(.005, -.003, m) * (ax > .13); kp = np.maximum(np.abs(y - .682) - .024, np.abs(z) - .061); d = d - .0032 * ss(.003, -.002, kp) * (ax > .13)
        if k.askili: m = np.maximum(ax - (.105 - .55 * np.maximum(0, y - 1.14)), np.abs(y - 1.12) - .165) # tulumun göğüslüğü
        return smax(d, k.pan_alt - y, .004)
    return f
# ---- ayakkabı ----
def ayak_sdf(k):
    def f(P, etiket=False):
        Q = tekyan(P); y = P[:, 1]; X = np.stack([Q[:, 0], Q[:, 2]], 1); N = np.array([(.106, -.058), (.1065, .02), (.113, .096), (.117, .135)], np.float32); R = (.0350, .0325, .0445, .0350); d2 = None
        for i in range(3): p, q = N[i], N[i + 1]; e = q - p; t = np.clip((X - p) @ e / (e @ e), 0, 1); c = np.linalg.norm(X - p - t[:, None] * e, axis=1) - (R[i] + (R[i + 1] - R[i]) * t); d2 = c if d2 is None else smin(d2, c, .02)
        tb = k.taban; taban = smax(d2 - .0025, np.abs(y - tb / 2) - tb / 2, .003); taban = taban - .0010 * np.sign(np.sin(np.arctan2(X[:, 1] - .03, X[:, 0] - .11) * 40)) * (y < tb * .7) * k.bot
        if k.bot: taban = smax(taban, -np.maximum(np.abs(X[:, 1] + .005) - .018, y - .008), .004)
        u = zincir(Q, [(.106, .062, -.046), (.1065, .078, .000), (.112, .054, .080), (.1165, .044, .126)], (.0385, .0385, .0385, .0300), .02); h = .215 if k.bot else .118; u = smin(u, kapsul(Q, (.106, .090, -.030), (.106, h, -.022), .0400, .0400 if k.bot else .0390), .022); u = smax(u, y - h - (.012 * ss(.0, .05, P[:, 2] + .02)), .006); u = smax(u, .010 - y, .004); u = u + .0014 * gur(P, 26, 5) + (.0016 * np.sin(y * 190) * ss(.10, .16, y) if k.bot else 0); d = smin(np.minimum(taban, u), smax(u - .0022, y - tb - .010, .002), .002)
        ana = d; bag = np.full(len(P), 1.0, np.float32)
        for i in range(6 if k.bot else 5): # bağcık
            v = i / 5; c = np.array([.1085 - .001 * i, .0925 + .003 + i * (.024 if k.bot else .0085), .052 - i * (.0145 if not k.bot else (.021 if i < 3 else .008))]); c[2] = (.060, .042, .026, .018, .0165, .0155)[i] if k.bot else (.066, .054, .041, .029, .018)[i]; c[1] = (.093, .112, .132, .153, .174, .195)[i] if k.bot else (.0865, .0945, .102, .109, .1155)[i]; w = .017 + .001 * i; bag = np.minimum(bag, kapsul(Q, c + [-w, 0, 0], c + [w, .003 * (-1) ** i, 0], .0024))
        if etiket: return np.where(bag < ana + .0006, 2, np.where(y < tb + .0015, 0, 1))
        return np.minimum(ana, bag)
    return f
# ---- çıplak ya da eldivenli el: kol yanda sarkarken, avuç uyluğa bakar ----
def el_nokta(sik=1.0):
    d = birim((.075, -.985, .085)); f = birim(np.array([0, 0, 1.]) - d * d[2]); n = np.cross(d, f); n = n if n[0] < 0 else -n; W = BILEK + d * .004; J = {}; B = {'isaret': (.026, .089, (.042, .025, .021), (12, 30, 44)), 'orta': (.0085, .092, (.046, .029, .022), (15, 36, 52)), 'yuzuk': (-.0095, .089, (.042, .027, .022), (18, 42, 60)), 'serce': (-.0262, .082, (.034, .020, .019), (20, 46, 66))}
    for a, (y, u, L, A) in B.items():
        p = W + d * u + f * y; l = [p]
        for q, g in zip(L, A): g = math.radians(g * sik); p = p + (d * math.cos(g) + n * math.sin(g) + f * y * .10) * q; l.append(p)
        J[a] = l
    J['bas'] = [W + d * .020 + f * .020 + n * .006, W + d * .046 + f * .040 + n * .014, W + d * .080 + f * .050 + n * .022, W + d * .106 + f * .050 + n * .030]; return J, W, -d, -n
def el_sdf(k):
    J, W, on, sirt = el_nokta(k.el_sik); g = 1.08 if k.eldiven else .97
    def f(P):
        Q = tekyan(P); r = {'isaret': (.0100, .0088, .0078, .0066), 'orta': (.0102, .0091, .0080, .0068), 'yuzuk': (.0098, .0086, .0076, .0065), 'serce': (.0088, .0076, .0067, .0056), 'bas': (.0138, .0116, .0100, .0080)}; yan = birim(np.asarray(J['serce'][0]) - np.asarray(J['isaret'][0])); av = None; F = {}
        for a in J:
            N = J[a]; R = [v * g for v in r[a]]; e = zincir(Q, N, R, .003)
            for i in (1, 2): t = birim(N[i + 1] - N[i - 1]); q = Q - N[i].astype(np.float32); u = q @ t; v = q @ sirt; e = e - np.exp(-(u / .0050) ** 2) * .0010 * np.clip(v / R[i], 0, 1) + .0005 * np.exp(-(u / .008) ** 2) * np.sin(u * 2100) * np.clip(-v / R[i] * 1.4 + .25, 0, 1)
            F[a] = e
        for i, a in enumerate(('isaret', 'orta', 'yuzuk', 'serce')): w = W + yan * (-.0125 + i * .0085); e = kapsul(Q, w, J[a][0], .0118 * g, .0110 * g); av = e if av is None else smin(av, e, .011); av = smin(av, kapsul(Q, w * .35 + J[a][0] * .65 + sirt * .0078, J[a][0] + sirt * .0068, .0022, .0034), .006)
        T0, T1 = J['bas'][0], J['bas'][1]; av = smin(av, kapsul(Q, T0 - sirt * .003, T0 * .35 + T1 * .65 - sirt * .002, .0165 * g, .0135 * g), .012); av = smin(av, kapsul(Q, W + yan * .013 - sirt * .005, J['serce'][0] * .75 + W * .25 - sirt * .006, .0130 * g, .0115 * g), .010); av = smin(av, kapsul(Q, T0 * .3 + T1 * .7, J['isaret'][0] * .8 + W * .2, .0072, .0085), .012); d = av
        for a in ('isaret', 'orta', 'yuzuk', 'serce'): d = smin(d, F[a], .0032)
        d = smin(d, F['bas'], .006); A = np.stack([on, np.cross(sirt, on), sirt], 1).astype(np.float32); q = (Q - W.astype(np.float32)) @ A; u = q[:, 0]; bl = (np.hypot(q[:, 1] / (.0262 * g), q[:, 2] / (.0192 * g)) - 1) * .0192; bl = np.maximum(bl, np.abs(u - .028) - .046); d = smin(d, bl, .012)
        if k.eldiven: ag = (np.hypot(q[:, 1] / .0345, q[:, 2] / .0285) - 1) * .0285; d = smin(d, smax(np.abs(ag) - .0022, np.abs(u - .040) - .016, .002), .004)
        return d
    return f, J, W, on, sirt
# ---- önlük, atkı, askı ----
def onluk_sdf(k):
    kg = SimpleNamespace(**{**vars(k), 'on': 0, 'cep': None, 'kapuson': 0})
    def f(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); d, kol, ac, _ = ust_parca(P, kg); y2 = np.maximum(y, k.etek + .03); P2 = P.copy(); P2[:, 1] = y2; d2, _, _, _ = ust_parca(P2, kg); d = np.where(y < k.etek + .03, d2 + .010 * ss(k.etek + .03, .55, y), d); en = np.where(y > 1.10, .112 - .25 * (y - 1.10), .112 + .085 * ss(1.10, 1.02, y)); m = np.maximum(ax - en, np.maximum(y - 1.300, k.onluk - y)); p = smax(np.abs(d - .0085) - .0030, m, .003); p = np.where(z > -.03, p, 1.0)
        bag = np.maximum(np.maximum(np.abs(d - .0065) - .0030, np.abs(y - 1.045) - .012), .02 - np.abs(ax) * 0 - .02); as_ = np.maximum(np.abs(d - .0065) - .0030, np.abs(ax - (.082 + np.maximum(0, 1.40 - y) * .02)) - .012); as_ = np.where((y > 1.30) & (z > -.02), as_, 1.0); sir = np.maximum(np.abs(d - .0065) - .0030, np.abs(ax - np.abs(1.46 - y) * .36) - .012); sir = np.where((y > 1.04) & (z < .0), sir, 1.0); cep = np.maximum(np.maximum(ax - .070, np.abs(y - .93) - .055), np.abs(d - .0125) - .0030); cep = np.where(z > .02, cep, 1.0); return np.minimum(np.minimum(np.minimum(p, bag), np.minimum(as_, sir)), cep)
    return f
def atki_sdf(k):
    def f(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; r = np.hypot(x, (z + .006) * .98); an = np.arctan2(z, x); d = None
        for R, Y, rr, fz in ((.084, 1.512, .0215, 0), (.078, 1.543, .0195, 2.1)): e = np.hypot(r - R - .004 * np.sin(an * 3 + fz), (y - Y - .008 * np.sin(an + fz)) * .82) - rr; d = e if d is None else smin(d, e, .006)
        d = d + .0026 * np.sin(an * 21 + y * 70 + gur(P, 8, 4) * 4); u = elips(P, (.045, 1.405, .112 + k.bol), (.038, .105, .017), rotz(.10)); return smin(d, u + .0020 * np.sin(x * 190), .012)
    return f

# ---- kemik payları ----
KEM = {a: i for i, a in enumerate('kalca bel gogus boyun bas kolS onS elS kolR onR elR bacakS dizS ayakS bacakR dizR ayakR'.split())}
def paylar(P, tur, k):
    """Her köşe en çok iki kemiğe bağlı: A, B ve B'nin payı"""
    Q = tekyan(P); x, y = P[:, 0], P[:, 1]; ax = Q[:, 0]; yan = lambda a: np.where(x < 0, KEM[a + 'R'], KEM[a + 'S']); n = len(P)
    if tur in ('ust', 'onluk', 'atki'):
        A = np.where(y > 1.19, 1, 0); B = np.where(y > 1.19, 2, 1); w = np.where(y > 1.19, ss(1.20, 1.34, y), ss(1.03, 1.17, y)); e = y < 1.0; B = np.where(e, yan('bacak'), B); w = np.where(e, .62 * ss(.96, .66, y) * ss(.0, .075, ax), w); A = np.where(e, 0, A)
        b = (y > 1.47) & (np.hypot(P[:, 0], P[:, 2]) < .15); A = np.where(b, 2, A); B = np.where(b, 3, B); w = np.where(b, .62 * ss(1.47, 1.56, y), w)
        if tur == 'ust':
            d, kol = cin_ust(P, True) if getattr(k, 'cin', 0) else ust_parca(P, k)[:2]; km = ss(-.016, .014, d - kol) * ss(-.055, .050, (Q - OMUZ) @ birim((.80, -.60, 0))); m = km > .002; A = np.where(m, 2, A); B = np.where(m, yan('kol'), B); w = np.where(m, km, w); s2 = (Q - DIRSEK) @ birim(birim(DIRSEK - OMUZ) + birim(BILEK - DIRSEK)); m = (km > .98) & (s2 > -.05); A = np.where(m, yan('kol'), A); B = np.where(m, yan('on'), B); w = np.where(m, ss(-.045, .045, s2), w)
    elif tur == 'pan': d = y > .70; A = np.where(d, 0, yan('bacak')); B = np.where(d, yan('bacak'), yan('diz')); w = np.where(d, ss(1.0, .84, y) * ss(-.02, .045, ax), ss(.565, .435, y)); w = np.where(d & (y < .80), np.maximum(w, ss(-.02, .045, ax)), w)
    elif tur == 'bacak': d = y > .30; A = np.where(d, yan('bacak'), yan('diz')); B = np.where(d, yan('diz'), yan('ayak')); w = np.where(d, ss(.565, .435, y), ss(.125, .055, y))
    elif tur == 'ayak': A, B, w = yan('diz'), yan('ayak'), ss(.155, .075, y)
    else: _, W, on, _ = el_nokta(); u = (Q - W) @ on; A, B, w = yan('on'), yan('el'), ss(.020, -.012, u)
    return A.astype(np.int32), B.astype(np.int32), np.clip(w, 0, 1).astype(np.float32)
# ---- açılım: altı yöne bölünen parçalar dokuya dizilir ----
YONLER = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], np.float32)
def acilim(V, T, PB, boy, kat=None):
    """PB: üçgenin parça numarası (ayrı parçalar ayrı yamaya düşer). Dönen: köşe sırası, uv (piksel), yeni üçgenler"""
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; fn = np.cross(b - a, c - a); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12; S = fn @ YONLER.T; Y = (S * [1, 1, .85, .85, 1.12, 1.12]).argmax(1); F = len(T)
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); fi = np.tile(np.arange(F), 3); o = np.lexsort((E[:, 1], E[:, 0])); E, fi = E[o], fi[o]; es = np.nonzero((E[1:] == E[:-1]).all(1))[0]; p, q = fi[es], fi[es + 1]; ay = PB[p] == PB[q]; p, q = p[ay], q[ay]
    def cogunluk(esik):
        nonlocal Y; H = np.zeros((F, 6), np.int32); np.add.at(H, (p, Y[q]), 1); np.add.at(H, (q, Y[p]), 1); m = H.argmax(1); d = (H.max(1) >= 2) & (m != Y) & (S[np.arange(F), m] > esik); Y = np.where(d, m, Y)
    for _ in range(6): cogunluk(.30)
    for tur in range(4):
        es2 = Y[p] == Y[q]; _, L = connected_components(coo_matrix((np.ones(es2.sum()), (p[es2], q[es2])), (F, F)), directed=False); sy = np.bincount(L); kucuk = sy[L] < 14
        if not kucuk.any() or tur == 3: break
        H = np.zeros((F, 6), np.int32); m = kucuk[p] & ~kucuk[q]; np.add.at(H, (p[m], Y[q[m]]), 1); m = kucuk[q] & ~kucuk[p]; np.add.at(H, (q[m], Y[p[m]]), 1); g = H.copy(); g[S < .02] = 0; d = g.max(1) > 0; Y = np.where(d, g.argmax(1), Y)
    n = L.max() + 1; key = T.astype(np.int64) + L[:, None].astype(np.int64) * len(V); u, geri = np.unique(key, return_inverse=True); T2 = geri.reshape(-1, 3); kos = (u % len(V)).astype(int); ky = (u // len(V)).astype(int); yon = np.zeros(n, int); yon[L] = Y; W = V[kos]; e = yon[ky] // 2; UV = np.where((e == 0)[:, None], W[:, [2, 1]], np.where((e == 1)[:, None], W[:, [0, 2]], W[:, [0, 1]])).astype(np.float64)
    if kat is not None: UV = UV * kat[PB[np.array([np.nonzero(L == i)[0][0] for i in range(n)])]][ky][:, None] # bazı parçalara daha sık doku (el)
    lo = np.full((n, 2), 9.); hi = np.full((n, 2), -9.); np.minimum.at(lo, ky, UV); np.maximum.at(hi, ky, UV); wh = hi - lo; o = np.argsort(-wh[:, 1]); s = math.sqrt(boy * boy * .80 / (wh.prod(1).sum() + 1e-9)); G = 4
    while True:
        x = y = sat = 0; yer = np.zeros((n, 2)); ok = True
        for i in o:
            w, h = math.ceil(wh[i, 0] * s) + G, math.ceil(wh[i, 1] * s) + G
            if x + w > boy: x = 0; y += sat; sat = 0
            if w > boy or y + h > boy: ok = False; break
            yer[i] = x + G / 2, y + G / 2; x += w; sat = max(sat, h)
        if ok: break
        s *= .97
    return kos, (UV - lo[ky]) * s + yer[ky], T2, s
def bas(U, T, D, boy):
    """Köşe değerlerini (D: n x m) doku piksellerine yayar. Dönen: piksel numaraları, değerler"""
    ix, dg = [], []; A = U[T]
    for t in range(len(T)):
        a, b, c = A[t]; x0, y0 = np.floor(A[t].min(0) - 1).astype(int); x1, y1 = np.ceil(A[t].max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, boy - 1), min(y1, boy - 1); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0: continue
        X, Yy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Yy - a[1])) / d; v = ((b[0] - a[0]) * (Yy - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; e = .75 / math.sqrt(abs(d)) + .02; m = (u > -e) & (v > -e) & (u + v < 1 + e)
        if not m.any(): continue
        u, v = np.clip(u[m], 0, 1), np.clip(v[m], 0, 1); g = np.maximum(u + v, 1); u, v = u / g, v / g; ix.append((np.floor(Yy[m]).astype(int) * boy + np.floor(X[m]).astype(int))); i, j, k = T[t]; dg.append(D[i] * (1 - u - v)[:, None] + D[j] * u[:, None] + D[k] * v[:, None])
    ix, dg = np.concatenate(ix), np.concatenate(dg); u, y = np.unique(ix, return_index=True); return u, dg[y].astype(np.float32)
# ---- boya: her piksel üç boyutlu yerine göre boyanır ----
def hx(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
def kt(c, m, renk): return c * (1 - m[:, None]) + (renk if np.ndim(renk) == 2 else np.asarray(renk, np.float32)[None]) * m[:, None]
def cz(d, w, y=.0009): return 1 - ss(w - y, w + y, np.abs(d))
def dks(d, u, w=.0008, adim=.0075): return cz(d, w, .0007) * (np.mod(u / adim, 1) < .60) # dikiş: kesik çizgi
def dok(P, c, tur, no=0):
    """Kumaşın kendi dokusu"""
    x, y, z = P.T; n1, n2, n3 = gur(P, 7, no), gur(P, 38, no + 3), gur(P, 120, no + 5)
    if tur == 'kot': k = 1 + .10 * n1 + .11 * n2 + .13 * n3 + .05 * np.sin((x + z) * 900 + n2 * 3) * (.5 + n2)
    elif tur == 'yun': k = 1 + .07 * n1 + .12 * n2 + .20 * n3
    elif tur == 'orgu': k = 1 + .07 * n1 + .06 * n2 + .10 * n3 + .07 * np.sin((np.arctan2(z, x) * .15) * 1400)
    elif tur == 'deri': k = 1 + .13 * n1 + .13 * n2 + .08 * n3 - .10 * (np.abs(gur(P, 30, no + 9)) < .010) # çatlaklar
    elif tur == 'naylon': k = 1 + .06 * n1 + .05 * n2 + .04 * n3
    else: k = 1 + .08 * n1 + .08 * n2 + .10 * n3
    return c * np.clip(k, .3, 1.8)[:, None]
def kir(P, c, guc, alt=.0, ust=.55, renk='3a2c1e', no=0): m = np.clip(ss(ust, alt, P[:, 1]) * (.55 + .75 * gur(P, 14, no + 40)) + .35 * ss(.25, .6, gur(P, 6, no + 41)), 0, 1) * guc; return kt(c, m, hx(renk))
def boya_ust(P, N, k):
    d, kol, ac, (t1, a1, t2, a2) = ust_parca(P, k); x, y, z = P.T; ax = np.abs(x); on = z > 0; K = ss(-.003, .003, d - kol); c = k.renk(P, K, k) if callable(k.renk) else np.tile(hx(k.renk), (len(P), 1)); c = dok(P, c, k.kumas, k.no); koyu = c * .55
    if k.roba: m = ss(1.385, 1.390, y + .02 * np.cos(ac)) * (1 - K * ss(.10, .13, t1)); c = kt(c, m, dok(P, np.tile(hx(k.roba), (len(P), 1)), k.kumas, 2)); c = kt(c, cz(y + .02 * np.cos(ac) - 1.387, .0012) * (1 - K), koyu); c = kt(c, dks(y + .02 * np.cos(ac) - 1.392, x), c * 1.5)
    c = kt(c, cz(d - kol, .0009) * (y > 1.28) * (ax > .11) * .8, koyu); c = kt(c, dks(d - kol - .006, y) * (y > 1.30) * (ax > .11), np.clip(c * 1.45, 0, 1)) # kol dikişi
    c = kt(c, cz(z + .006, .0011) * (1 - K) * (y < 1.33), koyu); c = kt(c, cz(a1 + 2.6, .035, .02) * K * (t1 < .98), koyu)
    if k.lastik: m = ss(k.etek + .050, k.etek + .046, y); c = kt(c, m, c * (.72 + .22 * np.sin(ac * 70))[:, None])
    else: c = kt(c, dks(y - k.etek - .022, ac * .15), np.clip(c * 1.5, 0, 1)); c = kt(c, cz(y - k.etek - .025, .0009), koyu)
    if k.manset: m = K * ss(.918, .926, t2); c = kt(c, m, c * (.74 + .20 * np.sin(a2 * 26))[:, None])
    else: c = kt(c, cz(t2 - .945, .006, .004) * K, koyu)
    if k.on or k.fermuar: # açık yakadan içerisi görünür, fermuar iki kenarda
        yr = k.on * ss(k.on_alt, 1.46, y) * .062; e = (z > .02) & (K < .5); ic = (ax < yr) & e; icr = dok(P, np.tile(hx(k.ic), (len(P), 1)), 'orgu', 6); icr = icr * (.55 + .45 * ss(yr, yr - .022, ax))[:, None]; c = np.where((ic & (yr > .004))[:, None], icr, c)
        f = cz(ax - yr, .0034, .001) * e * (y < k.yaka_ust - .01); dis = .5 + .5 * np.sign(np.sin(y * TAU / .0072)); c = kt(c, f, hx(k.fermuar or '6d6a60') * (.45 + .75 * dis)[:, None]); c = kt(c, dks(ax - yr - .015, y) * e, np.clip(c * 1.5, 0, 1)); c = kt(c, cz(ax - yr - .0062, .0011) * e, koyu * .7)
    bo = ss(.55, .85, N[:, 1]) * (np.hypot(x, z + .01) < k.yaka_r + .003) * (y > 1.47) * (K < .5); c = kt(c, bo, dok(P, np.tile(hx(k.ic), (len(P), 1)), 'orgu', 6)) # boynun dibi: içteki tişört
    if k.dugme: # gömlek önü
        e = (z > .02) & (K < .5); c = kt(c, cz(x - .016, .0010) * e, koyu); c = kt(c, dks(x - .012, y) * e, np.clip(c * 1.4, 0, 1)); q = np.mod(y - .02, .085) - .0425; r = np.hypot(x - .002, q); c = kt(c, (1 - ss(.0056, .0066, r)) * e * (y < 1.45), hx(k.dugme)); c = kt(c, (1 - ss(.0010, .0018, np.hypot(np.abs(x - .002) - .0018, np.abs(q) - .0018))) * e * (y < 1.45), hx('151210'))
    if k.cep:
        for cx, cy, w, h in k.cep:
            u, v = ax - cx, y - cy; e = on * (K < .5); m = np.maximum(np.abs(u) - w, np.abs(v) - h); c = kt(c, cz(m, .0012) * e, koyu * .7); c = kt(c, dks(m + .0045, u + v) * e * (m < 0), np.clip(c * 1.5, 0, 1)); kv = np.abs(v - h * .44) ; c = kt(c, cz(v - h * .42, .0014) * e * (np.abs(u) < w), koyu * .6); r = np.hypot(u, v - h * .56); c = kt(c, (1 - ss(.0048, .0058, r)) * e, hx(k.cep_dugme))
    if k.kapcep: m = np.maximum(ax - .098 - .05 * np.clip(.98 - y, 0, .1), np.abs(y - .97) - .072); e = on * (K < .5); c = kt(c, cz(m, .0014) * e, koyu); c = kt(c, dks(m + .005, y + ax) * e * (m < 0), np.clip(c * 1.5, 0, 1))
    if k.sisme: q = np.mod((y + .010 * np.cos(ac * 2)) / k.sisme, 1); c = c * (1 - .34 * cz(q - np.round(q), .035, .05) * ss(1.50, 1.44, y) * (1 - .3 * K))[:, None]
    if k.arma: # kol arması: kalkan içinde çam
        u, v = z + .020, y - 1.330; kal = np.maximum(np.abs(u) - .0265 + np.maximum(0, -v) * .55 * (v < -.004), np.abs(v) - .032); e = (x > .16) * K * (N[:, 0] > .15); c = kt(c, ss(.0006, -.0006, kal) * e, hx('c9b46a')); c = kt(c, ss(-.0028, -.0040, kal) * e, hx('24452c')); cam = np.maximum(np.abs(u) - .0036 - np.mod(.016 - v, .010) * .95, np.abs(v - .003) - .017); c = kt(c, ss(.0004, -.0006, cam) * e, hx('dfe3cf')); c = kt(c, (np.maximum(np.abs(u) - .0018, np.abs(v + .019) - .005) < 0) * e, hx('dfe3cf'))
    if k.serit: # iş güvenliği şeritleri: sarı, ortası gümüş
        for yy, w in k.serit: m = ss(w + .0008, w - .0008, np.abs(y - yy)); c = kt(c, m, hx('d5cf2b') * (.92 + .1 * gur(P, 30, 2))[:, None]); c = kt(c, ss(w * .46, w * .40, np.abs(y - yy)), hx('b9bdbb')); c = kt(c, dks(np.abs(y - yy) - w + .0025, ac * .15), hx('5c5a18'))
    if k.kemer: m = ss(.0225, .0205, np.abs(y - k.kemer)) * (1 - K); c = kt(c, m, dok(P, np.tile(hx('3a2717'), (len(P), 1)), 'deri', 3)); c = kt(c, dks(np.abs(y - k.kemer) - .017, ac * .15) * m, hx('8a7048')); t = np.maximum(np.abs(x) - .026, np.abs(y - k.kemer) - .024); c = kt(c, ss(.0008, -.0008, t) * on * m, hx('9a8752')); c = kt(c, ss(.0008, -.0008, np.maximum(np.abs(x) - .017, np.abs(y - k.kemer) - .014)) * on * m, hx('241a10'))
    if k.kan: c = kt(c, np.clip(ss(1.20, 1.50, y + .10 * gur(P, 9, 4)) * ss(-.02, .10, x + .05 * gur(P, 12, 8)) * (.7 + .5 * gur(P, 30, 6)), 0, 1) * .85, hx('3a0807'))
    return kir(P, c, k.kir * .55, k.etek - .1, k.etek + .30, no=k.no)
def boya_pan(P, N, k):
    x, y, z = P.T; ax = np.abs(x); c = np.tile(hx(k.pan), (len(P), 1)); Q = tekyan(P); _, t1, a1 = boru(Q, np.array([.088, .90, -.004]), DIZ, .083, .059); _, t2, a2 = boru(Q, DIZ, np.array([.106, .075, -.018]), .059, .048); an = np.where(y > .5, a1, a2); dis = ax > np.where(y > .5, .092, .104)
    if k.pan_tur == 'kot': ag = np.exp(-((y - .64) / .15) ** 2) * ss(-.1, .75, N[:, 2]) * .55 + np.exp(-((y - .50) / .05) ** 2) * ss(0, .8, N[:, 2]) * .35 + .20 * np.exp(-((y - .80) / .08) ** 2) * ss(.2, .9, -N[:, 2]); c = kt(c, np.clip(ag * (.75 + .5 * gur(P, 18, 3)), 0, 1), np.clip(c * 1.75 + .05, 0, 1))
    c = dok(P, c, k.pan_tur, k.no + 60); koyu = c * .5; dk = hx('a8763a') if k.pan_tur == 'kot' else None; ac_ = lambda: np.tile(dk, (len(P), 1)) if dk is not None else np.clip(c * 1.5, 0, 1)
    c = kt(c, cz(z + .004 + .006 * (y < .5), .0011) * dis * (y < .99), koyu); c = kt(c, dks(z + .010, y) * dis * (y < .99), ac_()); c = kt(c, cz(z + .004, .0011) * ~dis * (y < .80), koyu)
    c = kt(c, cz(x, .0012) * (y > .80), koyu); m = np.maximum(np.abs(ax - .076) - .045 + .10 * np.maximum(0, .87 - y), np.abs(y - .885) - .052); e = z < -.02; c = kt(c, cz(m, .0011) * e, koyu); c = kt(c, dks(m + .0045, y + ax) * e * (m < 0), ac_()) # arka cepler
    c = kt(c, dks(y - k.pan_alt - .016, an * .06), ac_())
    if k.kargo: e = (N[:, 0] * np.sign(x) > .1) * (ax > .12); m = np.maximum(np.abs(y - .625) - .075, np.abs(z) - .058); c = kt(c, cz(m, .0013) * e, koyu); c = kt(c, dks(m + .005, y + z) * e * (m < 0), ac_()); c = kt(c, cz(y - .660, .0016) * e * (np.abs(z) < .061), koyu * .8); c = kt(c, (np.hypot(z, y - .672) < .0055) * e * 1., hx('1c1a15'))
    if k.serit_pan: yy, w = k.serit_pan; c = kt(c, ss(w + .0008, w - .0008, np.abs(y - yy)), hx('d5cf2b') * (.92 + .1 * gur(P, 30, 2))[:, None]); c = kt(c, ss(w * .46, w * .40, np.abs(y - yy)), hx('b9bdbb'))
    return kir(P, c, k.kir, .02, .48, no=k.no)
def boya_ayak(P, N, k):
    e = ayak_sdf(k)(P, etiket=True); y = P[:, 1]; c = dok(P, np.tile(hx(k.bot_renk), (len(P), 1)), 'deri' if k.bot else 'pamuk', 7); X = tekyan(P); b = ss(.105, .118, P[:, 2]) * (y < .062); c = kt(c, b * .5, c * .55) # burun
    c = kt(c, cz(P[:, 2] - .098 + .25 * (y - .05), .0011), c * .5); c = kt(c, cz(P[:, 2] + .012 + .2 * (y - .06), .0011) * (y > .035), c * .5); c = kt(c, dks(P[:, 2] - .093 + .25 * (y - .05), y), np.clip(c * 1.7, 0, 1)); tb = np.tile(hx(k.taban_renk), (len(P), 1)) * (.86 + .2 * gur(P, 30, 1))[:, None]; tb = kt(tb, cz(y - k.taban * .55, .0010), tb * .5); c = np.where((e == 0)[:, None], tb, c); c = np.where((e == 2)[:, None], np.tile(hx(k.bagcik), (len(P), 1)) * (.8 + .3 * gur(P, 160, 2))[:, None], c); return kir(P, c, min(1, k.kir * 1.25), .0, .15, no=k.no + 3)
def boya_el(P, N, k, f):
    J, W, on, sirt = f; Q = tekyan(P); Nq = N.copy(); Nq[:, 0] *= np.sign(P[:, 0]); s = Nq @ sirt.astype(np.float32)
    if k.eldiven: c = dok(P, np.tile(hx(k.eldiven), (len(P), 1)), 'deri', 11); c = kt(c, ss(.15, -.25, s) * .7, c * .62); u = (Q - W.astype(np.float32)) @ on; c = kt(c, cz(u - .026, .0012), c * .4); c = kt(c, dks(u - .031, Q[:, 2]), np.clip(c * 1.8, 0, 1)); return kir(P, c, .35, .75, .9, no=2)
    ten = hx(k.ten); c = np.tile(ten, (len(P), 1)) * (1 + .06 * gur(P, 40, 3) + .05 * gur(P, 110, 8))[:, None]; c = kt(c, ss(.1, -.5, s) * .55, np.clip(ten * [1.10, 1.02, .98], 0, 1)) # avuç daha açık
    for a in J: # boğumlar kızarık, tırnaklar
        for i in (1, 2): g = np.exp(-(np.linalg.norm(Q - J[a][i] - sirt * .004, axis=1) / .0075) ** 2) * ss(0, .5, s); c = kt(c, g * .45, ten * [.98, .70, .64])
        u0, u1 = np.asarray(J[a][2]), np.asarray(J[a][3]); yn = birim(u1 - u0); sr = birim(sirt - yn * (sirt @ yn)) if a != 'bas' else birim(np.cross(yn, birim(np.cross(sirt, yn))) * -1); ya = np.cross(yn, sr); q = Q - (u1 - yn * .0020 + sr * .004).astype(np.float32); a_, b_, h_ = q @ yn, q @ ya, q @ sr; w = .0050 if a != 'bas' else .0066; t = np.maximum(np.abs(b_) - w, np.abs(a_) - w * 1.05); m = ss(.0006, -.0006, t) * (h_ > -.002) * (h_ < .008); c = kt(c, m * .85, np.clip(ten * [1.16, 1.02, .98] + .03, 0, 1)); c = kt(c, cz(t, .0005, .0005) * (h_ > -.002) * (h_ < .008) * .6, ten * [.55, .40, .36])
    for q in range(3): c = kt(c, np.exp(-((gur(P * [1, .25, 1], 60, 20 + q)) / .05) ** 2) * .10 * ss(.2, .8, s), ten * [.72, .74, .86]) # damarlar
    return kir(P, c, k.el_kir, .72, .86, '2a1d14', no=9)
def boya_onluk(P, N, k): x, y, z = P.T; c = dok(P, np.tile(hx('5b4029'), (len(P), 1)), 'deri', 13); en = np.where(y > 1.10, .112 - .25 * (y - 1.10), .112 + .085 * ss(1.10, 1.02, y)); c = kt(c, dks(np.abs(x) - en + .008, y) * (z > 0), hx('c0995a')); c = kt(c, dks(y - k.onluk - .010, x) * (z > 0), hx('c0995a')); m = np.maximum(np.abs(x) - .070, np.abs(y - .93) - .055); c = kt(c, cz(m, .0013) * (z > .05), c * .45); c = kt(c, dks(m + .005, x + y) * (z > .05) * (m < 0), hx('c0995a')); c = kt(c, cz(x, .0010) * (z > .05) * (np.abs(y - .93) < .055), c * .45); c = kt(c, np.clip(ss(.15, .75, gur(P, 11, 31) + .3 * gur(P, 40, 32)), 0, 1) * .55, hx('2c1b10')); return c * (1 + .18 * np.maximum(0, gur(P * [1, .3, 1], 45, 17)))[:, None]
def boya_atki(P, N, k): c = dok(P, np.tile(hx(k.atki), (len(P), 1)), 'yun', 3); an = np.arctan2(P[:, 2], P[:, 0]); return c * (1 + .22 * np.sin(an * 38 + P[:, 1] * 260))[:, None]
# ---- Bertuğ: bir deri bir kemik, çıplak göğüslü, paçası lime lime ----
def yk(y, *k): return sum_kademe(y, np.array(k[0::2]), np.array(k[1::2]))
def sum_kademe(y, X, V): i = np.clip(np.searchsorted(X, y) - 1, 0, len(X) - 2); t = np.clip((y - X[i]) / (X[i + 1] - X[i]), 0, 1); t = t * t * (3 - 2 * t); return (V[i] + (V[i + 1] - V[i]) * t).astype(np.float32)
CO = .176
def cin_ust(P, ayri=False):
    Q = tekyan(P); x, y, z = P.T; ax = Q[:, 0]; s = yanno(P); a = yk(y, .86, .134, .97, .122, 1.07, .098, 1.17, .124, 1.31, .154, 1.41, .142, 1.50, .05); b = yk(y, .86, .096, .97, .080, 1.07, .058, 1.17, .086, 1.31, .104, 1.41, .074, 1.50, .045); d = (np.hypot(x / a, (z + .008) / b) - 1) * np.minimum(a, b) * .9; d = smax(d, np.abs(y - 1.215) - .265, .03)
    k = ss(1.085, 1.14, y) * ss(1.435, 1.36, y) * ss(.010, .040, ax) * ss(.170, .150, ax); f = (y + ax * .48 - np.maximum(0, -z) * .55) * 152 + .5 * gur(P, 14, 3); d = d + k * .0062 * (np.abs(np.sin(f * .5)) ** .7 - .55) * -1.0 # kaburgalar
    d = smax(d, -(np.sqrt((x * 1.2) ** 2 + ((y - 1.085) * .52) ** 2 + (z - .088) ** 2) - .040), .045); d = smax(d, -(np.sqrt((x * 2.6) ** 2 + ((y - 1.32) * .34) ** 2 + (z - .118) ** 2) - .020), .026) # çökük karın, göğüs kemiği
    d = smin(d, elips(Q, (.062, 1.335, .064), (.060, .034, .026)), .03); d = smin(d, kapsul(Q, (.016, 1.440, .060), (.150, 1.452, .004), .0100, .0078), .010); d = smin(d, kapsul(Q, (.018, 1.498, -.020), (CO - .016, 1.440, -.020), .030, .029), .030) # köprücük, omuz
    sk = elips(Q, (.078, 1.318, -.082), (.036, .066, .014), rotz(-.22)); d = smin(d, sk, .016); d = smax(d, -(kapsul(Q, (.030, 1.42, -.112), (.036, 1.22, -.112), .010) + .002), .02); om = kapsul(P, (0, 1.47, -.072), (0, .96, -.078), .013); d = smin(d, om - .0045 * np.maximum(0, np.sin(y * 158)), .014) # kürek kemiği, omurga
    d = smin(d, kapsul(Q, (.060, .985, .060), (.118, .975, .006), .0125, .0110), .018); d = smin(d, kapsul(P, (0, 1.555, -.004), (0, 1.440, -.016), .0340, .0520), .022); d = smin(d, kapsul(Q, (.026, 1.548, .004), (.012, 1.446, .038), .0085, .0105), .012) # kalça kemiği, boyun
    o1, e1, w1 = np.array([CO, 1.425, -.012]), np.array([CO + .085, 1.175, -.022]), np.array([CO + .131, .975, .004]); kol = kapsul(Q, o1, e1, .0385, .0255); kol = smin(kol, elips(Q, o1 + [-.004, .005, 0], (.045, .043, .046)), .030); kol = smin(kol, kapsul(Q, o1 + [.022, -.075, .024], o1 + [.056, -.175, .016], .0265, .0190), .026); kol = smin(kol, kapsul(Q, o1 + [.018, -.09, -.022], o1 + [.060, -.19, -.022], .0190, .0140), .02)
    kol = smin(kol, np.linalg.norm(Q - (e1 + [.002, -.005, -.022]).astype(np.float32), axis=1) - .0150, .012); kol = smin(kol, kapsul(Q, e1, w1, .0290, .0180), .012); kol = smin(kol, kapsul(Q, e1 + [.015, -.025, .022], e1 + [.028, -.100, .020], .0245, .0170), .018); kol = kol - .0016 * np.maximum(0, np.sin((np.arctan2(z - .0, ax - .28)) * 7 + y * 12)) * ss(1.10, 1.02, y) * (y < 1.14)
    if ayri: return d, kol
    return smin(d, kol, .012 + .038 * ss(1.27, 1.38, y)) + .0010 * gur(P, 34, 6)
def cin_pan(P):
    Q = tekyan(P); x, y, z = P.T; ax = Q[:, 0]; ac = np.arctan2(z, ax - .1); s = yanno(P); n = gur(P, 13, 4); w = (.0048 * np.sin(y * 62 + 1.8 * np.sin(ac * 2 + s) + n * 5) * ss(.98, .60, y) + .0040 * n) * 1.0; d = np.minimum(kapsul(Q, (.082, .90, -.002), (.100, .50, .012), .085, .066), kapsul(Q, (.100, .50, .012), (.106, .16, -.012), .066, .072)) + w; d = smin(d, smax((np.hypot(x / .142, (z + .006) / .106) - 1) * .095, np.abs(y - .918) - .068, .012), .035); kem = np.maximum(np.abs(np.hypot(x / .147, (z + .006) / .111) - 1) * .1 - .0075, np.abs(y - .962 - .004 * np.sin(x * 60)) - .008 - .003 * np.sin(ac * 9)); d = np.minimum(d, kem)
    paca = .265 + .055 * np.sin(ac * 3 + s * 1.7) + .036 * np.sin(ac * 8 + 1 + s) + .030 * gur(P, 26, 9); yr = np.sqrt((ax - .118) ** 2 * .6 + ((y - .545) * .8) ** 2 + (z - .075) ** 2) - .034 - .014 * gur(P, 40, 12); d = np.maximum(d, np.maximum(paca - y, y - .985)); d = np.maximum(d, -np.maximum(d + .0075, np.maximum(y - .47, -1)) if False else -np.maximum(d + .0085, y - .42)); return smax(d, -yr, .002)
def cin_bacak(P): # baldır, kaval kemiği, ayak ve parmaklar
    Q = tekyan(P); ax, y, z = Q.T; b = np.minimum(kapsul(Q, (.095, .70, 0), (.100, .50, .014), .050, .038), kapsul(Q, (.100, .50, .014), (.104, .085, -.020), .037, .0265)); b = smin(b, elips(Q, (.101, .505, .040), (.026, .032, .018)), .014); b = smin(b, elips(Q, (.103, .355, -.022), (.031, .085, .032)), .03); b = smin(b, kapsul(Q, (.099, .46, .038), (.103, .13, .008), .0090, .0080), .014); b = smin(b, kapsul(Q, (.105, .046, -.040), (.114, .030, .120), .031, .0190), .028); b = smin(b, np.linalg.norm(Q - np.array([.127, .080, -.018], np.float32), axis=1) - .0125, .012); b = smin(b, np.linalg.norm(Q - np.array([.083, .085, -.016], np.float32), axis=1) - .0125, .012)
    for i in range(5): u = (.091, .1035, .115, .126, .137)[i]; L = (.170, .170, .164, .155, .143)[i]; r = (.0108, .0080, .0076, .0072, .0072)[i]; b = smin(b, kapsul(Q, (u, .022, .118 - i * .004), (u + .001, .019, (.118 - i * .004 + L) / 2), r, r * .92), .006); b = smin(b, kapsul(Q, (u + .001, .019, (.118 - i * .004 + L) / 2), (u + .001, .011, L), r * .92, r * .78), .003); b = smin(b, kapsul(Q, (u * .6 + .108 * .4, .050, .050), (u, .030, .112 - i * .004), .0040, .0050), .008)
    return smax(b, -y, .005)
def cin_el(P): # uzun, tırnaklı parmaklar
    Q = tekyan(P); X = Q - np.array([CO, 0, 0], np.float32); e = kapsul(X, (.126, 1.004, .000), (.140, .935, .012), .0140, .0188); e = smin(e, kapsul(X, (.142, .925, .016), (.150, .874, .026), .0250, .0232), .014)
    for i in range(4):
        q = .053 - i * .0185; k = abs(i - 1.3); A = [(.152 - k * .002, .868, q - .004), (.1525, .808, q + .008), (.140, .762 + k * .007, q + .018), (.120, .724 + k * .009, q + .024)]; e = smin(e, kapsul(X, (.146, .915, .012 + (q - .02) * .5), A[0], .0050, .0070), .008); e = smin(e, kapsul(X, A[0], A[1], .0090, .0070), .005); e = smin(e, np.linalg.norm(X - np.array(A[1], np.float32), axis=1) - .0086, .003); e = smin(e, kapsul(X, A[1], A[2], .0072, .0056), .002); e = smin(e, np.linalg.norm(X - np.array(A[2], np.float32), axis=1) - .0066, .002); e = smin(e, kapsul(X, A[2], A[3], .0056, .0040), .002); u = np.array(A[3]); e = smin(e, kapsul(X, u, u + [-.013, -.017, .003], .0036, .0010), .001)
    e = smin(e, kapsul(X, (.135, .912, .043), (.126, .872, .064), .0115, .0090), .012); e = smin(e, kapsul(X, (.126, .872, .064), (.116, .838, .078), .0082, .0050), .003); return smin(e, kapsul(X, (.116, .838, .078), (.108, .822, .084), .0040, .0010), .001)
def boya_cin(P, N, k, tur):
    x, y, z = P.T; Q = tekyan(P); ax = Q[:, 0]; n1, n2, n3 = gur(P, 7, 3), gur(P, 17, 5), gur(P, 60, 7)
    if tur == 'pan': c = np.tile(hx('2a2622'), (len(P), 1)) * (1 + .22 * n2 + .25 * n3 + .10 * n1)[:, None]; c = kt(c, ss(.75, .30, y) * .55, hx('3d2c1d')); c = kt(c, (np.abs(y - .962) < .014) * 1., dok(P, np.tile(hx('54462f'), (len(P), 1)), 'yun', 2)); return c * (1 + .12 * np.sin(y * 900) * np.sin((x + z) * 900))[:, None]
    t = hx(k.ten) * [.97, 1.0, .95]; c = np.tile(t, (len(P), 1)) * (1 + .10 * n1 + .09 * n2 + .08 * n3)[:, None]; c = kt(c, ss(.05, .55, gur(P, 5, 11)) * .48, t * [.66, .62, .68]); c = kt(c, ss(.15, .6, gur(P, 9, 13)) * .40, t * [.62, .68, .58]) # morluk, çürük yeşili
    for f, no, g in ((9, 21, .50), (19, 23, .40), (34, 27, .28)): q = np.abs(gur(P + .012 * np.stack([n2, n1, n3], 1), f, no)); c = kt(c, ss(.050, .008, q) * g, t * [.46, .48, .58]) # damarlar
    if tur == 'ust':
        kb = ss(1.085, 1.14, y) * ss(1.435, 1.36, y) * ss(.010, .040, ax) * ss(.170, .150, ax); f = (y + ax * .48 - np.maximum(0, -z) * .55) * 152 + .5 * gur(P, 14, 3); c = kt(c, kb * ss(.60, .10, np.abs(np.sin(f * .5))) * .55, t * [.45, .36, .36]); kan = ss(1.30, 1.47, y + .05 * gur(P * [3, .5, 1], 16, 31)) * ss(.055, .010, np.abs(x + .012 * gur(P, 12, 33))) * (z > .0) + ss(.020, .004, np.abs(x - .018 - .010 * gur(P * [0, 1, 0], 14, 35))) * ss(1.12, 1.30, y) * (z > .03) * .8; c = kt(c, np.clip(kan, 0, 1) * .88, hx('2a0706'))
        for y0, x0, u, eg in ((1.24, -.05, .09, .5), (1.20, -.04, .08, .5), (1.27, .09, .06, -.7), (1.33, -.10, .05, .9)): v = (y - y0) - (x - x0) * eg; c = kt(c, cz(v, .0016, .0012) * ss(u * .5, u * .4, np.abs(x - x0)) * (z > .02), hx('3a0a08')) # tırnak yaraları
        c = kt(c, ss(1.06, .98, y) * (ax > .22) * .55, hx('2b2018'))
    if tur == 'el': c = kt(c, ss(.90, .78, y) * .62, hx('1d1613')); r = np.linalg.norm((Q - np.array([CO + .137, .955, .012], np.float32)) * [1, 1, .7], axis=1); c = kt(c, ss(.017, .010, r), hx('220504')); c = kt(c, ss(.030, .014, r) * .7, hx('3f0c0a')); c = kt(c, ss(.742, .728, y) * 1., hx('15100d'))
    if tur == 'bacak': c = kt(c, ss(.34, .04, y + .06 * n2) * .72, hx('241a12')); r = np.hypot(ax - .111, z - .034); c = kt(c, ss(.017, .010, r) * (y < .12), hx('220504')); c = kt(c, ss(.170, .176, z + (ax - .091) * .55) * (y < .03) * .9, hx('120e0b'))
    return np.clip(c, 0, 1)
# ---- kıyafetler ----
def ekose(a, b, c, olcu=.074): 
    def f(P, K, k):
        _, _, ac, (t1, a1, t2, a2) = ust_parca(P, k); u = np.where(K > .5, a1 * .055, ac * .155) / olcu; v = np.where(K > .5, np.where(t2 > .001, .26 + t2 * .245, t1 * .26), P[:, 1]) / olcu; fu, fv = np.mod(u, 1), np.mod(v, 1); m = (.5 * ss(.02, .04, fu) * ss(.50, .48, fu) + .5 * ss(.02, .04, fv) * ss(.50, .48, fv)); r = kt(np.tile(hx(a), (len(P), 1)), np.clip(m * 1.0, 0, 1), hx(b)); i = np.maximum(cz(fu - .75, .022, .012), cz(fv - .75, .022, .012)); return kt(r, i * .55, hx(c))
    return f
def kamuflaj(P, K, k): n, m, q = gur(P, 9, 1) + .45 * gur(P, 21, 2), gur(P, 8, 5) + .45 * gur(P, 24, 6), gur(P, 11, 11) + .4 * gur(P, 30, 12); c = np.tile(hx('6b6a43'), (len(P), 1)); c = kt(c, ss(.10, .14, n), hx('4a5530')); c = kt(c, ss(.22, .26, m), hx('8f8058')); return kt(c, ss(.34, .37, q), hx('2c2c1f'))
TEMEL = dict(no=0, bol=.012, acilma=.0, etek=.86, kat=1.0, bel=1.03, kolagiz=-.014, manset=0, lastik=0, sisme=0, on=0, on_alt=1.20, fermuar=None, dugme=None, cep=None, cep_dugme='b08a3a', kapcep=0, kapuson=0, kemer=0, arma=0, serit=None, serit_pan=None, kan=0, roba=None, kir=.45, renk='555555', kumas='pamuk', ic='77736a',
    yaka_r=.069, yaka_ust=1.552, yaka_egim=.55, yaka_ac=.14, yaka_kal=.0052, yaka_yarik=.55, paca=.0, pan='2f3a4e', pan_tur='kot', pan_alt=.075, kargo=0, askili=0, bot=1, taban=.026, bot_renk='3a2c1f', taban_renk='17130f', bagcik='6b5a3c', eldiven=None, el_sik=1.0, el_kir=.25, ten='b98d72', onluk=0, atki=None)
def kiyafet(**e): return SimpleNamespace(**{**TEMEL, **e})
_MUH = dict(renk='4e5a41', kumas='naylon', bol=.016, etek=.845, on=.55, on_alt=1.24, fermuar='a8955c', roba='39432f', cep=[(.078, 1.262, .038, .046)], arma=1, manset=0, yaka_ust=1.556, ic='3c3f3a', pan='46463a', pan_tur='pamuk', kargo=1, bot_renk='2e241a')
KISI_B = {
    'devrim': kiyafet(**{**_MUH, 'no': 1, 'kemer': .985, 'kir': .5}),
    'kadir': kiyafet(**{**_MUH, 'no': 2, 'on': .30, 'on_alt': 1.36, 'kir': .3, 'renk': '465339'}),
    'alperen': kiyafet(no=3, renk=kamuflaj, kumas='pamuk', bol=.018, etek=.850, on=.45, on_alt=1.27, fermuar='3b3a30', cep=[(.078, 1.262, .038, .044), (.098, .955, .050, .060)], cep_dugme='23221a', kapuson=1, manset=1, ic='4a4f45', pan='6a5f43', pan_tur='pamuk', kargo=1, bot_renk='54402a', kir=.6),
    'omer': kiyafet(no=4, renk='24262a', kumas='orgu', bol=.014, etek=.900, lastik=1, manset=1, kapcep=1, kapuson=1, fermuar='77756e', on=.18, on_alt=1.38, ic='8b8a86', yaka_ust=1.530, pan='34445e', bot=0, taban=.024, bot_renk='2b2b2d', taban_renk='c9c6be', bagcik='d9d6cc', kan=1, kir=.75),
    'ozan': kiyafet(no=5, renk='2c395a', kumas='naylon', bol=.030, etek=.905, sisme=.078, kat=.55, on=.32, on_alt=1.33, fermuar='8d9096', yaka_ust=1.562, yaka_r=.076, yaka_kal=.0095, lastik=0, manset=1, ic='8f9194', pan='2a2f3a', bot=0, taban=.027, bot_renk='8f8c86', taban_renk='dcd9d1', bagcik='e2dfd6', kir=.35),
    'berk': kiyafet(no=6, renk='37322f', kumas='yun', bol=.018, etek=.560, acilma=.030, on=.50, on_alt=1.20, dugme=None, fermuar='1c1917', yaka_ust=1.545, ic='5a5750', cep=[(.105, .930, .052, .034)], cep_dugme='1a1715', pan='23262d', bot_renk='211a15', atki='7a2420', kir=.5),
    'ahmet': kiyafet(no=7, renk='2d4473', kumas='pamuk', bol=.013, etek=.93, kat=.9, fermuar='8d9096', on=.25, on_alt=1.34, ic='b9b5ab', cep=[(.078, 1.285, .037, .040)], cep_dugme='8d9096', kemer=.985, serit=[(1.175, .026)], serit_pan=(.355, .026), pan='2d4473', pan_tur='pamuk', kargo=1, bot_renk='3a2b1c', eldiven='c4702a', kir=.5),
    'okbi': kiyafet(no=8, renk=ekose('a5261f', '231614', 'c9a24a'), kumas='yun', bol=.013, etek=.86, dugme='d8cdb4', cep=[(.080, 1.262, .036, .042)], cep_dugme='d8cdb4', yaka_ust=1.540, yaka_r=.070, yaka_yarik=1.2, onluk=.62, pan='33415a', bot_renk='4a3420', kir=.4, el_kir=.5),
    'cin': kiyafet(no=10, cin=1),
    'mehdi': kiyafet(no=9, renk='8b8982', kumas='orgu', bol=.014, etek=.885, lastik=1, manset=1, kapuson=1, yaka_ust=1.530, kapcep=0, pan='43546f', bot_renk='4a3622', kir=.55, el_kir=.55),
}
def ten_rengi(ad): # yüzün yanak rengi: el de aynı ten
    a = np.asarray(Image.open(YUZ / f'{ad}.jpg').convert('RGB').resize((384, 256)), np.float32) / 255; b = a[118:150, 150:234].reshape(-1, 3); l = b.sum(1); b = b[(l > np.percentile(l, 35)) & (l < np.percentile(l, 85))]; return ''.join(f'{int(v * 255):02x}' for v in b.mean(0))
def boyun_rengi(ad): a = np.asarray(Image.open(YUZ / f'{ad}.jpg').convert('RGB').resize((384, 256)), np.float32) / 255; b = a[222:240, 150:234].reshape(-1, 3); return ''.join(f'{int(v * 255):02x}' for v in np.median(b, 0))
def kur(ad, boy=1536):
    from kafa import ao_isin
    t0 = time.time(); k = KISI_B[ad]; k.ten = ten_rengi(ad); ef = el_sdf(k); Y = [('ust', ust_sdf(k), (-.42, k.etek - .03, -.25), (.42, 1.62, .24), .0060, 7200 if k.etek > .7 else 7800), ('pan', pan_sdf(k), (-.24, .04, -.17), (.24, 1.05, .17), .0060, 3000), ('ayak', ayak_sdf(k), (.045, -.006, -.12), (.175, .235, .19), .0040, 1300), ('el', ef[0], (.24, .70, -.05), (.36, 1.02, .12), .0024, 1700)]
    if k.onluk: Y.append(('onluk', onluk_sdf(k), (-.30, k.onluk - .02, -.24), (.30, 1.50, .24), .0050, 2600))
    if ad == 'cin': k.ten = boyun_rengi(ad); Y = [('ust', cin_ust, (-.36, .94, -.17), (.36, 1.58, .15), .0056, 9000), ('pan', cin_pan, (-.24, .13, -.17), (.24, 1.0, .18), .0058, 4600), ('bacak', cin_bacak, (.045, -.006, -.09), (.165, .62, .185), .0046, 2000), ('el', cin_el, (CO + .10, .70, -.03), (CO + .185, 1.01, .11), .0024, 1900)]
    if k.atki: Y.append(('atki', atki_sdf(k), (-.14, 1.27, -.14), (.14, 1.58, .19), .0050, 1500))
    Vs, Ns, Ts, Ks, PB, m = [], [], [], [], [], 0
    for tur, f, lo, hi, h, uc in Y:
        V, T = yuzey(f, lo, hi, h, uc); N = egim(f, V, h * .30)
        if tur in ('ayak', 'el', 'bacak'): V = np.concatenate([V, V * [-1, 1, 1]]).astype(np.float32); N = np.concatenate([N, N * [-1, 1, 1]]).astype(np.float32); T = np.concatenate([T, T[:, ::-1] + len(V) // 2])
        a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; fn = np.cross(b - a, c - a); g = (fn * (N[T[:, 0]] + N[T[:, 1]] + N[T[:, 2]])).sum(1) < 0; T = T.copy(); T[g] = T[g][:, ::-1]
        Ks.append(paylar(V, tur, k)); Vs.append(V); Ns.append(N); Ts.append(T + m); PB.append(np.full(len(T), len(PB))); m += len(V)
    V, N, T, PB = np.concatenate(Vs).astype(np.float32), np.concatenate(Ns).astype(np.float32), np.concatenate(Ts), np.concatenate(PB); A, B, w = [np.concatenate([q[i] for q in Ks]) for i in range(3)]; t1 = time.time(); ao = ao_isin(V, N, V, T, .11, 16); t2 = time.time()
    kos, U, T2, s = acilim(V, T, PB, boy, np.array([{'el': 1.7, 'ayak': 1.15}.get(y[0], 1.0) for y in Y])); pk = np.zeros(len(V), np.int32)
    for i in range(len(Y)): pk[T[PB == i]] = i
    ix, D = bas(U, T2, np.concatenate([V, N, ao[:, None]], 1)[kos], boy); pp = np.zeros(boy * boy, np.int32); ix2, D2 = bas(U, T2, np.eye(len(Y), dtype=np.float32)[pk[kos]], boy); tur = D2.argmax(1); P, Nn, a = D[:, :3], D[:, 3:6], D[:, 6]; Nn = Nn / (np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9); R = np.zeros((len(ix), 3), np.float32)
    for i, y in enumerate(Y): m = tur == i; R[m] = {'ust': boya_ust, 'pan': boya_pan, 'ayak': boya_ayak, 'onluk': boya_onluk, 'atki': boya_atki}[y[0]](P[m], Nn[m], k) if y[0] != 'el' and ad != 'cin' else boya_cin(P[m], Nn[m], k, y[0]) if ad == 'cin' else boya_el(P[m], Nn[m], k, ef[1:])
    R = np.clip(R * (.34 + .66 * a ** .9)[:, None], 0, 1); I = np.zeros((boy * boy, 3), np.float32); I[ix] = R; dolu = np.zeros(boy * boy, bool); dolu[ix] = True
    from scipy import ndimage as nd; e = nd.distance_transform_edt(~dolu.reshape(boy, boy), return_distances=False, return_indices=True); I = I.reshape(boy, boy, 3)[e[0], e[1]]; Image.fromarray((I * 255 + .5).astype(np.uint8)).save(YUZ / f'beden-{ad}.jpg', quality=86)
    C = np.stack([A * 15 / 255, B * 15 / 255, w, pk / 15], 1)[kos].astype(np.float32); UV = np.stack([U[:, 0] / boy, 1 - U[:, 1] / boy], 1).astype(np.float32); G = {'kumas': (V[kos], N[kos], UV, C, T2)}; M = Model('beden-' + ad, None); M.ek = {'parca': [y[0] for y in Y]}; M.yaz({'beden': G}); np.savez_compressed(ARA / f'beden-{ad}.npz', V=V[kos], N=N[kos], U=UV, C=C, T=T2); print(ad, len(T2), 'üçgen', len(kos), 'köşe,', f'{s:.0f} px/m, yontma {t1 - t0:.0f} gölge {t2 - t1:.0f} boya {time.time() - t2:.0f} sn')
def sahneye_beden(ad, kol, kay=(0, 0, 0), don=0.0):
    z = np.load(ARA / f'beden-{ad}.npz'); q = roty(don); W = z['V'] @ q.T + np.asarray(kay, np.float32); Nn = z['N'] @ q.T; T, U = z['T'], z['U']; me = bpy.data.meshes.new('beden-' + ad); me.from_pydata(np.stack([W[:, 0], -W[:, 2], W[:, 1]], 1).tolist(), [], T.tolist()); u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', U[T.ravel()].ravel()); me.normals_split_custom_set_from_vertices(np.stack([Nn[:, 0], -Nn[:, 2], Nn[:, 1]], 1).tolist())
    m = bpy.data.materials.new('kumas-' + ad); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(str(YUZ / f'beden-{ad}.jpg'), check_existing=True); l.new(i.outputs[0], n['Principled BSDF'].inputs['Base Color']); n['Principled BSDF'].inputs['Roughness'].default_value = .82; me.materials.append(m); o = bpy.data.objects.new('beden-' + ad, me); kol.objects.link(o); return o
def fotograf(l, yol, boy=(1500, 1000), ornek=16, donler=(0.35, 2.9), yakin=None):
    from kafalar import sahneye, isik_kamera
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; i = 0; ar = .78
    for dn in donler:
        for ad in l: x = (i - (len(l) * len(donler) - 1) / 2) * ar; sahneye_beden(ad, s.collection, (x, 0, 0), dn); sahneye(ad, s.collection, (x, 0, 0), dn); i += 1
    en = len(l) * len(donler) * ar; h = yakin or (0, .92, 0); uz = max(en, (1.9 if not yakin else .85) * boy[0] / boy[1]) * 85 / 36 * 1.03; isik_kamera(s, (h[0], h[1] + .3, 0), (h[0], h[1] + .1, uz), 85, 2.2 if not yakin else 1.4)
    for o in s.objects:
        if o.type == 'LIGHT': o.data.size *= 2.2
    s.camera.rotation_euler = (Vector((h[0], 0, h[1])) - s.camera.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = boy; s.cycles.samples = ornek; s.render.filepath = yol; s.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    L = sys.argv[1:] or list(KISI_B)
    if not os.environ.get('BAK'): [kur(a) for a in L]
    if os.environ.get("RESIM"): fotograf(L, os.environ["RESIM"], tuple(int(v) for v in os.environ.get('BOY', '1500,1000').split(',')), donler=tuple(float(v) for v in os.environ.get('DON', '.35,2.9').split(',')), yakin=(0, float(os.environ['YAKIN'])) if os.environ.get('YAKIN') else None)
