"""Karaçam Camii: kereste atölyesinin üst katı. Kuzeyde taş merdiven ve son cemaat yeri, güneyde (kıblede) mihrap ve minber, ortada kubbe, kuzeybatıda minare.
Yerel çerçeve atölyeninkiyle aynıdır (src/oyun/yer/hizar.js). Haritada kuzey -z'dir: model kıble +z'ye gelecek biçimde en sonda z'ye göre aynalanır (aşağıdaki yorumlarda kuzey +z diye okunur). Çarpışma ölçüleri oradaki CAMI sabitiyle bir tutulur."""
from esyalar import *
FY, X0, X1, Z, WT, CX = 4.75, -5.6, 11.0, 5.5, 8.25, 2.7      # döşeme, batı ve doğu duvarı, yarı derinlik, duvar üstü, kubbe ekseni
MX, MZ = -6.6, 6.75                                           # minare
def kemer(w, y0, ys, sivri=1.18, n=12):
    """Sivri kemer eğrisi: (x, y) noktaları, soldan sağa"""
    r = w * sivri; c = r - w; T = math.acos(c / r); L = [(-w, y0), (-w, ys)] + [(c - r * math.cos(t), ys + r * math.sin(t)) for t in np.linspace(0, T, n)[1:]]; return L + [(-p, q) for p, q in L[:-1][::-1]]
def levha(k, K, z, mat, ton=.5, ters=False): V = [(x, y, z) for x, y in K]; f = tuple(range(len(V))); k.M.ekle(V, [f if ters else f[::-1]], [(x, y) for x, y in K], mat, ton=ton)
def pencere(k, w=.80, h=1.5):
    """Duvarın orta düzleminde: taban ortası (0,0,0), dışarısı +z. Altta demir parmaklıklı pencere, üstte alçı kafesli renkli cam"""
    for x in (-1, 1): k.kutu(.09, h + .14, .40, (x * (w / 2 + .02), h / 2, 0), None, 'kereste2', pah=.012)
    k.kutu(w + .30, .09, .46, (0, h + .05, 0), None, 'kereste2', pah=.012); k.kutu(w + .34, .07, .54, (0, -.03, .0), None, 'kereste2', pah=.012); [k.kutu(w, .035, .04, (0, y, .02), None, 'kereste2', pah=.004) for y in (h * .34, h * .68)]; k.kutu(.035, h, .04, (0, h / 2, .02), None, 'kereste2', pah=.004)
    k.M.ekle([(-w / 2, 0, .012), (w / 2, 0, .012), (w / 2, h, .012), (-w / 2, h, .012)], [(0, 1, 2, 3)], [(0, 0), (w, 0), (w, h), (0, h)], 'cam_sicak'); k.M.ekle([(-w / 2, 0, .004), (w / 2, 0, .004), (w / 2, h, .004), (-w / 2, h, .004)], [(3, 2, 1, 0)], [(0, 0), (w, 0), (w, h), (0, h)], 'cam')
    [k.cubuk((x, 0, .15), (x, h, .15), .009, 'demir', n=6) for x in (-.24, -.08, .08, .24)]; [k.cubuk((-w / 2, y, .15), (w / 2, y, .15), .009, 'demir', n=6) for y in (h * .2, h * .4, h * .6, h * .8)]
    K = kemer(.30, 1.88, 2.30, 1.05)
    for q, mt in ((.158, 'vitray_dis'), (-.158, 'vitray')): levha(k, K, q, mt, ters=q > 0); k.hortum([(x, y, q) for x, y in K], .030, 'kereste2' if q > 0 else 'siva', n=6); k.kutu(.66, .05, .07, (0, 1.86, q), None, 'kereste2' if q > 0 else 'siva', pah=.01)
def duvar(k, x0, z0, x1, z1, pen, kapi=None):
    """Hımış duvar: sıva, ahşap çatkı, içte lambri. Dışarısı +n tarafı. pen: pencere ortaları (duvar boyunca m)"""
    L, d, n = k.cerceve(x0, z0, x1, z1); D = np.stack([d, (0, 1, 0), n], 1); ac = [(u - .42, u + .42, .70, 2.24) for u in pen] + ([(kapi - .78, kapi + .78, 0, 2.42)] if kapi else []); k.dolgu(x0, z0, x1, z1, FY, WT - FY, .26, ac, 'siva'); yer = lambda u, y, o: tuple(np.array([x0, y, z0]) + d * u + n * o)
    for u in pen:
        with k.yerde(yer(u, FY + .72, 0), don=D): pencere(k)
    sin = sorted([0.0, L] + [u + s * .62 for u in pen for s in (-1, 1)] + ([kapi - .95, kapi + .95] if kapi else []))
    for u in sin: k.dikme(WT - FY, .15, .10, yer(u, FY, .13), don=D, yosun=.12)
    for y in (FY + .04, FY + 2.52, WT - .10): k.kiris(L + .1, .10, .16, yer(L / 2, y, .135), D, yosun=.12) if y != FY + 2.52 or not kapi else [k.kiris(b - a, .10, .13, yer((a + b) / 2, y, .135), D) for a, b in ((0, kapi - .95), (kapi + .95, L))]
    for a, b in zip(sin, sin[1:]): # köşe payandaları, pencere altı kuşak
        if b - a > .9 and not (kapi and a < kapi < b): m = min(b - a, 1.6); k.arada(yer(a + .05, FY + .15, .125), yer(a + m - .05, FY + 2.45, .125), .12, .07, yukari=tuple(n)) if R() < .5 else k.arada(yer(b - .05, FY + .15, .125), yer(b - m + .05, FY + 2.45, .125), .12, .07, yukari=tuple(n))
    for a, b in cikar(0, L, [(kapi - .84, kapi + .84)] if kapi else []): # içte lambri ve çini kuşak
        for p, q in bol(a, b, .20, .24): k.kutu(q - p - .004, .64, .02, yer((p + q) / 2, FY + .33, -.142), D, 'kereste2', pah=.004)
        k.kutu(b - a, .05, .05, yer((a + b) / 2, FY + .67, -.150), D, 'kereste2', pah=.010); k.kutu(b - a, .08, .03, yer((a + b) / 2, FY + .04, -.150), D, 'kereste2', pah=.006)
        k.M.ekle([yer(a, WT - .52, -.134), yer(b, WT - .52, -.134), yer(b, WT - .22, -.134), yer(a, WT - .22, -.134)], [(3, 2, 1, 0)], [(a, 0), (b, 0), (b, .3), (a, .3)], 'cini'); [k.kutu(b - a, .03, .03, yer((a + b) / 2, y, -.14), D, 'kereste2', pah=.006) for y in (WT - .53, WT - .21)]
def kasnak8(k, r, y0, y1, kal, mat, ax=CX, **kw):
    for a in range(8):
        t = (a + .5) / 8 * TAU; en = 2 * r * math.tan(PI / 8)
        with k.yerde((ax + math.cos(t) * r, 0, math.sin(t) * r), -t + PI / 2): k.kutu(en + kal * .8, y1 - y0, kal, (0, (y0 + y1) / 2, 0), None, mat, **kw)
def kubbe(k, r, y0, yuk, n, mat, ax=CX, az=0.0, dilim=4, kat=12, kaburga=.020, ic=False):
    for i in range(n):
        a0, a1 = i / n * TAU, (i + 1) / n * TAU; k.yuzey(lambda u, v: (ax + math.cos(a0 + (a1 - a0) * (1 - u)) * math.cos(v * PI / 2 * .985) * r, y0 + math.sin(v * PI / 2) * yuk, az + math.sin(a0 + (a1 - a0) * (1 - u)) * math.cos(v * PI / 2 * .985) * r), dilim, kat, mat, ton=R(.3, .7), yosun=.3)
        if kaburga: k.hortum([(ax + math.cos(a0) * math.cos(p) * (r + .012), y0 + math.sin(p) * (yuk + .012), az + math.sin(a0) * math.cos(p) * (r + .012)) for p in np.linspace(0, PI / 2 * .97, 12)], kaburga, mat, n=5)
def alem(k, x, y, z, b=1.0):
    with k.yerde((x, y, z)): k.torna([(.17 * b, -.05 * b), (.13 * b, .05 * b), (.05 * b, .10 * b), (.042 * b, .16 * b), (.11 * b, .24 * b), (.13 * b, .31 * b), (.11 * b, .38 * b), (.035 * b, .43 * b), (.03 * b, .48 * b), (.07 * b, .53 * b), (.075 * b, .58 * b), (.055 * b, .63 * b), (.018 * b, .67 * b), (.014 * b, .80 * b)], (0, 0, 0), None, 'pirinc', n=16); k.hortum([(math.sin(t) * .14 * b, .94 * b - math.cos(t) * .14 * b, 0) for t in np.linspace(-2.55, 2.55, 24)], .020 * b, 'pirinc', n=7, sivri=lambda t: .18 + .82 * math.sin(t * PI) ** .7)
def kur():
    tohum(1893); M = Model('cami', None); M.ic, M.icmal = [((X0 + .12, 4.7, -Z + .12), (X1 - .12, 8.2, Z - .12))], {'kubbe', 'kandil', 'hali', 'hali2', 'pirinc'}; k = Esya(M)
    # ---- döşeme, halı, tavan ----
    k.kutu(X1 - X0, .20, Z * 2, ((X0 + X1) / 2, FY - .11, 0), None, 'kereste', pah=.01, ton=.3); [k.kiris(X1 - X0 + .5, .24, .34, ((X0 + X1) / 2, FY - .19, s * (Z + .04)), yosun=.1) for s in (-1, 1)]; [k.kiris(Z * 2 + .2, .24, .34, (x, FY - .19, 0), roty(PI / 2), yosun=.1) for x in (X0 - .02, X1 + .02)]
    k.yuzey(lambda u, v: (X0 + .15 + u * (X1 - X0 - .30), FY + .006 + .004 * mn.noise((u * 22, v * 14, 2)), Z - .15 - v * (Z * 2 - .30)), 40, 26, 'hali', ton=.5, kay=False)
    r8 = 3.45
    for x0, x1, z0, z1 in ((X0, CX - r8, -Z, Z), (CX + r8, X1, -Z, Z), (CX - r8, CX + r8, -Z, -r8), (CX - r8, CX + r8, r8, Z)): k.kutu(x1 - x0, .04, z1 - z0, ((x0 + x1) / 2, WT + .05, (z0 + z1) / 2), None, 'kereste2', pah=.004, ton=.4)
    for x in np.arange(X0 + .35, X1, .52):
        for a, b in cikar(-Z, Z, [(-r8, r8)] if abs(x - CX) < r8 else []): k.kutu(.055, .035, b - a, (float(x), WT + .015, (a + b) / 2), None, 'kereste', pah=.006)
    for a in range(4): # köşe üçgenleri: kare açıklıktan sekizgene
        c = r8 * (1 - math.tan(PI / 8)); s0, s1 = [(1, 1), (1, -1), (-1, -1), (-1, 1)][a]; V = [(CX + s0 * r8, WT + .03, s1 * r8), (CX + s0 * (r8 - c), WT + .03, s1 * r8), (CX + s0 * r8, WT + .03, s1 * (r8 - c))]; k.M.ekle(V, [(0, 1, 2), (2, 1, 0)], [(v[0], v[2]) for v in V], 'kereste2')
    # ---- duvarlar ----
    duvar(k, X0, Z, X1, Z, [1.7, 4.4, 12.0, 14.8], 8.3); duvar(k, X1, Z, X1, -Z, [2.4, 5.5, 8.6]); duvar(k, X1, -Z, X0, -Z, [1.8, 4.6, 12.0, 14.8]); duvar(k, X0, -Z, X0, Z, [2.4, 5.5, 8.6])
    # ---- direkler, kubbe ----
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = CX + sx * 3.62, sz * 3.62; k.torna([(.0, 0), (.21, 0), (.21, .10), (.18, .13), (.16, .16), (.145, .24), (.135, 1.5), (.125, 2.75), (.15, 2.80), (.15, 2.86), (.13, 2.90)], (x, FY, z), None, 'boya_yesil', n=16, ovl=lambda a: 1 + .025 * math.cos(a * 12)); [k.torna([(.13 + i * .035, 2.90 + i * .085), (.165 + i * .035, 2.93 + i * .085), (.165 + i * .035, 2.985 + i * .085)], (x, FY, z), roty(PI / 8 * i), 'kereste2', n=8) for i in range(6)]; k.kutu(.62, .08, .62, (x, WT - .03, z), None, 'kereste2', pah=.012)
    for s in (-1, 1): k.kiris(X1 - X0 - .3, .20, .18, ((X0 + X1) / 2, WT - .06 + .0, s * 3.62), None, 'kereste2'); k.kiris(Z * 2 - .3, .20, .18, (CX + s * 3.62, WT - .06, 0), roty(PI / 2), 'kereste2')
    for a in range(8): # iç kasnak: sıva, renkli cam
        t = (a + .5) / 8 * TAU; r = r8 - .02; en = 2 * r * math.tan(PI / 8)
        with k.yerde((CX + math.cos(t) * r, 0, math.sin(t) * r), -t - PI / 2):
            k.kutu(en + .04, 1.15, .08, (0, WT + .60, -.05), None, 'siva', pah=.004, ton=.7); k.kutu(en, .06, .07, (0, WT + .06, .0), None, 'kereste2', pah=.01); k.M.ekle([(-en / 2, WT + .09, .0), (en / 2, WT + .09, .0), (en / 2, WT + .33, .0), (-en / 2, WT + .33, .0)], [(0, 1, 2, 3)], [(0, 0), (en, 0), (en, .24), (0, .24)], 'cini'); K = kemer(.24, WT + .42, WT + .78, 1.05, 8); levha(k, K, .004, 'vitray', ters=True); k.hortum([(x, y, .004) for x, y in K], .024, 'siva', n=6); k.kutu(en, .05, .08, (0, WT + 1.16, .0), None, 'kereste2', pah=.01)
    n = 48; kt = 14; r, yk = r8 + .05, 3.05; V = [(CX + math.cos(i / n * TAU) * math.cos(j / kt * PI / 2) * r, WT + 1.17 + math.sin(j / kt * PI / 2) * yk, math.sin(i / n * TAU) * math.cos(j / kt * PI / 2) * r) for j in range(kt + 1) for i in range(n + 1)]; U = [(i / n, j / kt) for j in range(kt + 1) for i in range(n + 1)]; k.M.ekle(V, [(i + j * (n + 1), i + 1 + j * (n + 1), i + 1 + (j + 1) * (n + 1), i + (j + 1) * (n + 1)) for j in range(kt) for i in range(n)], U, 'kubbe', ton=.5) # içi boyalı kubbe (yüzü içeri)
    kasnak8(k, 3.90, 8.80, 10.05, .22, 'siva', pah=.02, ton=.4, yosun=.3); kasnak8(k, 3.98, 10.02, 10.16, .34, 'mermer', pah=.03, yosun=.4); kasnak8(k, 4.02, 10.14, 10.22, .46, 'mermer', pah=.02, yosun=.5)
    for a in range(8):
        t = (a + .5) / 8 * TAU
        with k.yerde((CX + math.cos(t) * 4.02, 0, math.sin(t) * 4.02), -t + PI / 2): K = kemer(.24, 9.28, 9.62, 1.05, 8); levha(k, K, .006, 'vitray_dis', ters=True); k.hortum([(x, y, .006) for x, y in K], .034, 'mermer', n=6); [k.kutu(.13, 1.2, .10, (s * 1.62, 9.42, -.02), None, 'mermer', pah=.02) for s in (-1, 1)]
    kubbe(k, 4.02, 10.20, 3.05, 24, 'kursun', kat=12); alem(k, CX, 13.24, 0, 1.35)
    # ---- kiremit çatı ----
    p = .384; sa = .70; run = Z + sa; top_ = (X1 - X0) / 2 - Z; L = run / math.cos(p); ty = WT + .02 + run * math.tan(p); OX = (X0 + X1) / 2; ic = lambda q: math.hypot(q[0] - CX, q[2]) < 3.98
    for yn, W, at in (((0, 1), X1 - X0 + sa * 2, top_), ((0, -1), X1 - X0 + sa * 2, top_), ((1, 0), Z * 2 + sa * 2, 0), ((-1, 0), Z * 2 + sa * 2, 0)):
        z = np.array([yn[0] * math.cos(p), -math.sin(p), yn[1] * math.cos(p)]); y = np.array([yn[0] * math.sin(p), math.cos(p), yn[1] * math.sin(p)]); D = np.stack([np.cross(y, z), y, z], 1); T = np.array([OX + (yn[0] * top_ if yn[0] else 0), ty, 0]); yer = lambda u, v, c=0: tuple(T + D @ np.array([u, c, v])); 
        def bas(u): kk = math.sqrt(max(0, 3.96 ** 2 - u * u)) - (top_ if yn[0] else 0) if abs(u) < 3.96 else 0; return max(0, abs(u) - at, kk) / math.cos(p) # tahtanın başladığı yer: mahya, köşe ya da kasnak
        k.kiremit_yamac(W, L, T, D, .012, .55, a=.23, g=.36, v0=bas, atla=ic); m = 48
        for i in range(m):
            u0, u1 = -W / 2 + W * i / m, -W / 2 + W * (i + 1) / m; b0, b1 = min(L, bas(u0)), min(L, bas(u1))
            if min(b0, b1) < L - .01: k.M.ekle([yer(u0, L, -.02), yer(u1, L, -.02), yer(u1, b1, -.02), yer(u0, b0, -.02)], [(0, 1, 2, 3), (3, 2, 1, 0)], [(L, u0), (L, u1), (b1, u1), (b0, u0)], 'kereste', ton=.35 + .1 * (i % 3))
        k.tahta(W, .16, .026, yer(0, L + .006, -.05), D @ rotx(PI / 2), 'kereste2'); [k.kiris(sa + .5, .08, .11, yer(float(u), L - (sa + .5) / 2 - .01, -.10), np.stack([D[:, 2], D[:, 1], np.cross(D[:, 2], D[:, 1])], 1), 'kereste2', seg=1) for u in np.arange(-W / 2 + .3, W / 2 - .2, .55)]
    for sx in (-1, 1):
        for sz in (-1, 1): # mahya kiremitleri: köşeden kasnağa
            a, b = np.array([OX + sx * ((X1 - X0) / 2 + sa), WT + .10, sz * run]), np.array([OX + sx * top_, ty + .08, 0]); m = int(np.linalg.norm(b - a) / .34); d = (b - a) / np.linalg.norm(b - a)
            for i in range(m): q = a + d * .34 * (i + .5); (k.torna([(.115, -.20), (.095, .20)], tuple(q), yonel(d) @ rotz(-PI / 2), 'kiremit', n=9, yosun=.6) if not ic(q) else None)
    # ---- kuzey: son cemaat yeri, merdiven, taç kapı ----
    k.doseme(X0 + .45, 4.98, Z + .10, 7.52, FY, (.18, .26), 'kereste2', True, t=.05, yosun=.15); [k.kiris(2.05, .12, .18, (float(x), FY - .15, 6.55), roty(PI / 2), yosun=.2) for x in np.arange(-5.0, 5.0, .82)]; k.kiris(10.2, .18, .24, (-.10, FY - .34, 7.36), yosun=.2); k.kiris(10.2, .10, .22, (-.10, FY - .12, 7.54), yosun=.2)
    P = (-5.08, -.32, 4.78)
    for x in P: # direkler: yerden çatıya
        k.tas_blok(.46, .40, .46, (x, .02, 7.36), roty(R(-.1, .1)), yosun=.6); k.dikme(FY - .60, .20, .20, (x, .15, 7.36), yosun=.2); k.dikme(2.72, .16, .16, (x, FY, 7.40), yosun=.1); [k.arada((x, FY - 1.25, 7.36), (x + s * .8, FY - .42, 7.36), .11, .11, yukari=(0, 0, 1)) for s in (-1, 1) if -5.6 < x + s * .8 < 5.0]; [k.arada((x, FY + 2.0, 7.40), (x + s * .60, FY + 2.62, 7.40), .08, .08, yukari=(0, 0, 1)) for s in (-1, 1) if -5.6 < x + s * .6 < 5.0]
    k.kiris(10.3, .16, .18, (-.10, FY + 2.74, 7.40)); a = .20; Le = 2.75; z = np.array([0, -math.sin(a), math.cos(a)]); y = np.array([0, math.cos(a), math.sin(a)]); D = np.stack([np.cross(y, z), y, z], 1); T = np.array([-.10, WT - .16, 5.62]); k.kiremit_yamac(10.9, Le, T, D, .012, .6, a=.23, g=.36); k.kutu(10.9, .024, Le, tuple(T + D @ np.array([0, -.022, Le / 2])), D, 'kereste2', pah=.004, ton=.4); [k.kiris(Le, .08, .10, tuple(T + D @ np.array([float(u), -.085, Le / 2])), np.stack([D[:, 2], D[:, 1], np.cross(D[:, 2], D[:, 1])], 1), 'kereste2', seg=1) for u in np.arange(-5.3, 5.4, .62)]; k.tahta(10.9, .14, .026, tuple(T + D @ np.array([0, -.04, Le + .006])), D @ rotx(PI / 2), 'kereste2')
    for x0, x1 in zip(P, P[1:]): # torna parmaklıklı korkuluk
        k.kiris(x1 - x0 - .16, .09, .07, ((x0 + x1) / 2, FY + .98, 7.40), None, 'kereste2'); k.kiris(x1 - x0 - .16, .08, .06, ((x0 + x1) / 2, FY + .14, 7.40), None, 'kereste2'); n = int((x1 - x0) / .17); [k.torna([(.017, 0), (.017, .10), (.030, .14), (.016, .20), (.034, .40), (.016, .60), (.030, .66), (.017, .70), (.017, .80)], (x0 + (x1 - x0) * (i + .5) / n, FY + .16, 7.40), None, 'kereste2', n=7) for i in range(n)]
    N, bx, gx = 26, 11.5, .255 # 26 taş basamak, doğudan batıya çıkar
    for i in range(N):
        y1 = FY * (i + 1) / N; x = bx - gx * (i + .5)
        for a, b in bol(5.72, 7.16, .55, .85): k.tas_blok(gx + .05, .19, b - a - .008, (x, y1 - .095, (a + b) / 2), None, 'mermer', yosun=.35, kir=.006)
    for j in range(17): # merdivenin yan duvarı: örgü basamak eğimini izler
        h = .27; y0 = j * h - .25; x1 = bx - gx * max(0, (y0 + h + .05) / (FY / N)); 
        if x1 < 4.95: continue
        for a, b in bol(4.92, x1, .38, .75): k.tas_blok(b - a - .010, h - .010, .22, ((a + b) / 2, y0 + h / 2, 7.10), None, yosun=.55); 
        for a, b in bol(5.75, 7.05, .4, .7): k.tas_blok(.20, h - .010, b - a - .010, (4.98, y0 + h / 2, (a + b) / 2), None, yosun=.4)
    Pm = [11.35, 9.75, 8.15, 6.55, 4.94]; Ym = lambda x: min(FY, FY * max(0, (bx - x) / gx) / N)
    for x in Pm: k.dikme(1.08, .09, .09, (x, Ym(x) - .06, 7.20), 'kereste2', yosun=.2)
    for a, b in zip(Pm, Pm[1:]): k.arada((a, Ym(a) + .98, 7.20), (b, Ym(b) + .98, 7.20), .10, .07, 'kereste2', ek=.05); k.arada((a, Ym(a) + .50, 7.20), (b, Ym(b) + .50, 7.20), .07, .05, 'kereste2')
    k.dikme(1.08, .09, .09, (4.98, FY - .02, 5.72), 'kereste2') if False else None
    with k.yerde((CX, FY, Z)): # taç kapı
        for w, r_, dz, mt in ((.80, .075, .17, 'mermer'), (.93, .06, .15, 'mermer'), (1.03, .045, .13, 'cini2')): k.hortum([(x, y, dz) for x, y in kemer(w, 0, 2.02)], r_, mt, n=8, ton=.6)
        [k.kutu(.14, 3.2, .10, (s * 1.20, 1.6, .14), None, 'mermer', pah=.015, yosun=.15) for s in (-1, 1)]; k.kutu(2.6, .09, .16, (0, 3.24, .15), None, 'mermer', pah=.02, yosun=.2)
        U0 = [q for q in kemer(.80, 0, 2.02, n=16) if q[1] > 2.42]; V = [(x, y, .145) for x, y in U0]; k.M.ekle(V, [tuple(range(len(V)))[::-1]], [(v[0], v[1]) for v in V], 'mermer', ton=.7); k.kutu(1.6, .07, .34, (0, 2.42, .02), None, 'mermer', pah=.012, yosun=.1); 
        for s in (-1, 1): # açık duran iki kanat, içeri dönük
            with k.yerde((s * .76, 0, -.10), 0, roty(1.45 if s < 0 else PI - 1.45)): k.kutu(.74, 2.38, .055, (.37, 1.20, 0), None, 'kereste2', pah=.008); [[k.kutu(.30, h, .020, (.20 + i * .34, y, z), None, 'kereste2', pah=.008) for i in range(2) for z in (-.032, .032)] for y, h in ((.36, .50), (1.05, .66), (1.86, .76))]; [k.kutu(.10, .10, .012, (.20 + i * .34, y, z), rotz(PI / 4), 'pirinc', pah=.004) for i in range(2) for y in (1.05, 1.86) for z in (-.045, .045)]; k.hortum([(.68, 1.10, .03), (.68, 1.12, .07), (.68, 1.26, .07), (.68, 1.28, .03)], .010, 'pirinc', n=7)
        k.tas_blok(1.6, .06, .60, (0, .02, .05), None, 'mermer', yosun=0, kir=.004)
    with k.yerde((-1.0, FY, 5.88)): # ayakkabılık, oturak
        for y in (.06, .36, .66): k.tahta(1.5, .30, .025, (0, y, 0), None, 'kereste2')
        for x in (-.74, 0, .74): k.tahta(.72, .30, .025, (x, .36, 0), rotz(PI / 2), 'kereste2')
        for x, y, a in ((-.52, .08, .1), (.30, .08, -.1), (-.25, .38, .05), (.52, .38, 0)):
            for q in (-.055, .055): k.minder(.085, .075, .26, (x + q, y + .04, .0), roty(a), 'siyah', (.7, .7, .7), .003, (14, 8), .03, .2, False)
    with k.yerde((-3.5, FY, 5.86)): k.tahta(1.5, .30, .045, (0, .45, 0), None, 'kereste2'); [k.tahta(.42, .28, .04, (x, .22, 0), rotz(PI / 2), 'kereste2') for x in (-.62, .62)]
    k.zincir([(CX, FY + 2.95, 6.75), (CX, FY + 2.36, 6.75)], .003, .03)
    with k.yerde((CX, FY + 2.03, 6.75), .3): k.gemici_feneri(asili=True)
    # ---- mihrap ----
    with k.yerde((CX, FY, -Z + .13)): # ön yüz z=0, içeri bakan yön +z
        for x, w in ((-1.02, .34), (1.02, .34)): k.kutu(w, 3.05, .07, (x, 1.525, .03), None, 'mermer', pah=.008); k.M.ekle([(x - w / 2 + .04, .12, .068), (x + w / 2 - .04, .12, .068), (x + w / 2 - .04, 2.95, .068), (x - w / 2 + .04, 2.95, .068)], [(0, 1, 2, 3)], [(0, 0), (.26, 0), (.26, 2.83), (0, 2.83)], 'cini')
        k.kutu(2.38, .30, .07, (0, 3.16, .03), None, 'mermer', pah=.008); k.M.ekle([(-1.12, 3.05, .068), (1.12, 3.05, .068), (1.12, 3.28, .068), (-1.12, 3.28, .068)], [(0, 1, 2, 3)], [(0, 0), (2.24, 0), (2.24, .23), (0, .23)], 'cini'); k.kutu(2.60, .09, .14, (0, 3.36, .05), None, 'mermer', pah=.02)
        K = kemer(.55, 0, 1.75); G = [(-.86, 0), (-.86, 3.02), (.86, 3.02), (.86, 0)] # niş çevresi: kemer ile çerçeve arası çini
        yt = max(q[1] for q in K)
        for s in (-1, 1):
            H = K[:len(K) // 2 + 1] if s < 0 else K[len(K) // 2:][::-1]
            for (xa, ya), (xb, yb) in zip(H, H[1:]):
                if yb - ya > 1e-5: P4 = [(s * .86, ya), (xa, ya), (xb, yb), (s * .86, yb)]; k.M.ekle([(x, y, .030) for x, y in P4], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], P4, 'cini')
        P4 = [(-.86, yt), (.86, yt), (.86, 3.02), (-.86, 3.02)]; k.M.ekle([(x, y, .030) for x, y in P4], [(0, 1, 2, 3)], P4, 'cini')
        k.hortum([(x, y, .035) for x, y in K], .040, 'mermer', n=8)
        for i in range(10): t0, t1 = PI * i / 10, PI * (i + 1) / 10; V = [(-.55 * math.cos(t), y, -.50 * math.sin(t)) for y in (0, 1.75) for t in (t0, t1)]; k.M.ekle(V, [(0, 1, 3, 2)], [(t * .55, y) for y in (0, 1.75) for t in (t0, t1)], 'cini', ton=.4)
        for j in range(7): # mukarnas: basamak basamak daralan kavsara
            y0, y1 = 1.75 + j * .135, 1.75 + (j + 1) * .135; r0, r1 = .55 * math.sqrt(max(.02, 1 - (j / 7.4) ** 2)), .55 * math.sqrt(max(.02, 1 - ((j + 1) / 7.4) ** 2)); m = 10 - (j % 2)
            for i in range(m): t = PI * (i + .5) / m; k.torna([(0, -.13), (.018, -.12), (.055 - j * .003, -.03), (.060 - j * .003, 0), (0, .004)], (-r1 * math.cos(t) * .98, y1, -r1 * .92 * math.sin(t)), None, 'siva', n=6, ton=.8)
            V = [(-r0 * math.cos(PI * i / 14), y0, -r0 * .92 * math.sin(PI * i / 14)) for i in range(15)] + [(-r1 * math.cos(PI * i / 14), y1, -r1 * .92 * math.sin(PI * i / 14)) for i in range(15)]; k.M.ekle(V, [(i, i + 1, i + 16, i + 15) for i in range(14)], [(v[0], v[1]) for v in V], 'siva', ton=.7)
        for s in (-1, 1): k.torna([(0, 0), (.17, 0), (.18, .02), (.10, .06), (.045, .10), (.040, .40), (.065, .44), (.040, .48), (.036, .82), (.060, .86), (.11, .92), (.115, .95), (0, .95)], (s * 1.62, 0, .38), None, 'pirinc', n=20); k.torna([(0, .95), (.052, .95), (.050, 1.52), (.044, 1.55), (0, 1.545)], (s * 1.62, 0, .38), None, 'kagit', n=14) # şamdan
        k.yuzey(lambda u, v: ((u - .5) * .74, .022 + .004 * mn.noise((u * 4, v * 6, 1)), 1.45 - v * 1.20), 8, 12, 'hali2', kay=False, kal=.008) # imam seccadesi
        for s in (-1, 1): k.torna([(.545, -.012), (.575, 0), (.585, .012), (.575, .022), (.545, .026)], (s * 2.35, 2.62, .02), rotx(PI / 2), 'pirinc', n=36); k.torna([(0, .004), (.55, .004)], (s * 2.35, 2.62, .02), rotx(PI / 2), 'siyah', n=36) # hat levhalarının çerçevesi (yazı oyunda basılır)
    k.yuzey(lambda u, v: (CX - math.cos(u * PI) * .78, FY - .1 + v * 2.75, -Z - .13 - math.sin(u * PI) * .62), 14, 3, 'siva', ton=.4, yosun=.4); kubbe(k, .84, FY + 2.65, .62, 12, 'kursun', CX, -Z - .10, 2, 6, .014); k.torna([(.0, -.85), (.12, -.80), (.40, -.45), (.76, -.12), (.80, -.06), (.80, .02)], (CX, FY, -Z - .10), None, 'siva', n=22, yosun=.5) # dıştaki mihrap çıkıntısı
    # ---- minber: girişi kuzeyde, köşkü kıblede ----
    with k.yerde((.15, FY, -2.55)): # basamaklar -z'ye çıkar
        n, g, h = 8, .235, .20
        for i in range(n): k.tahta(.72, g + .03, .03, (0, h * (i + 1) - .015, -.28 - g * (i + .5)), None, 'kereste2', egri=.2); k.kutu(.72, h, .016, (0, h * (i + .5), -.28 - g * i), None, 'kereste2', pah=.003)
        zs = -.28 - n * g; k.kutu(.74, .04, .60, (0, h * n - .02, zs - .28), None, 'kereste2', pah=.006)
        for s in (-1, 1):
            x = s * .39; V = [(x, 0, -.10), (x, 0, zs - .58), (x, h * n + .04, zs - .58), (x, h * n + .04, zs), (x, .14, -.10)]; V2 = [(x - s * .03, v[1], v[2]) for v in V]; m = len(V); F = [tuple(range(m))[::-s], tuple(range(m, 2 * m))[::s]]; k.M.ekle(V + V2, F, [(v[2], v[1]) for v in V + V2], 'kereste2', duz=True, ton=.4)
            for i in range(5): # kündekâri: kayıtlar ve baklava göbekler
                z = -.42 - i * .44; ht = min(h * n, .14 + (-.10 - z) / (n * g + .18) * h * n) - .06; k.kutu(.03, ht, .035, (x + s * .012, ht / 2 + .03, z), None, 'kereste', pah=.006)
                if ht > .5: [k.kutu(.02, .20, .20, (x + s * .012, y, z - .22), rotx(PI / 4), 'kereste', pah=.006) or k.kutu(.026, .09, .09, (x + s * .016, y, z - .22), rotx(PI / 4), 'pirinc', pah=.004) for y in np.arange(.28, ht - .10, .40)]
            k.kutu(.05, .10, abs(zs) + .46, (x, .05, (zs - .66) / 2), None, 'kereste', pah=.01); k.arada((x, .82, -.10), (x, h * n + .84, zs), .06, .05, 'kereste'); k.arada((x, .16, -.10), (x, h * n + .10, zs), .08, .05, 'kereste')
            for i in range(13): t = (i + .5) / 13; z = -.10 + (zs + .10) * t; y = .18 + (h * n - .04) * t; k.torna([(.012, 0), (.020, .10), (.010, .18), (.022, .32), (.010, .46), (.020, .54), (.012, .64)], (x, y, z), None, 'kereste2', n=6)
            for z in (-.06, ): k.dikme(2.55, .09, .09, (x, 0, z), 'kereste2'); k.torna([(.05, 0), (.07, .03), (.03, .08), (.055, .14), (0, .24)], (x, 2.55, z), None, 'pirinc', n=12)
            for z in (zs - .04, zs - .56): k.dikme(1.45, .06, .06, (x * .95, h * n, z), 'kereste2')
        k.hortum([(x, y, -.06) for x, y in kemer(.36, 1.55, 1.86, 1.05, 8)], .03, 'kereste2', n=6); k.kutu(.90, .34, .06, (0, 2.42, -.06), None, 'kereste2', pah=.012); k.kutu(1.0, .06, .12, (0, 2.60, -.06), None, 'kereste2', pah=.015); k.yuzey(lambda u, v: ((u - .5) * .66 + .02 * math.sin(v * 9 + u * 7), 2.24 - v * 1.75, -.05 + .035 * math.sin(u * 26) * (.3 + .7 * v)), 22, 8, 'boya_yesil2', ton=.5) if False else None
        k.kutu(.86, .10, .66, (0, h * n + 1.48, zs - .30), None, 'kereste2', pah=.015); k.torna([(.52, h * n + 1.52), (.50, h * n + 1.62), (.30, h * n + 1.80)], (0, 0, zs - .30), roty(PI / 8), 'kereste2', n=8) if False else None; k.torna([(.40, 1.52), (.34, 1.66), (.17, 2.02), (.07, 2.36), (.03, 2.52)], (0, h * n - .05, zs - .30), roty(PI / 8), 'boya_yesil', n=8); alem(k, 0, h * n + 2.44, zs - .30, .42)
    # ---- vaaz kürsüsü, rahleler, kitaplık, saat ----
    with k.yerde((6.55, FY, -4.55)):
        for i in range(8): t = (i + .5) / 8 * TAU; k.yerde((0, 0, 0)); [k.kutu(.40, .95, .03, (math.cos(t) * .47, .55, math.sin(t) * .47), roty(-t + PI / 2), 'kereste2', pah=.006), k.kutu(.22, .22, .02, (math.cos(t) * .49, .62, math.sin(t) * .49), roty(-t + PI / 2) @ rotz(PI / 4), 'kereste', pah=.006), k.kutu(.10, .10, .02, (math.cos(t) * .495, .62, math.sin(t) * .495), roty(-t + PI / 2) @ rotz(PI / 4), 'pirinc', pah=.003)]
        k.torna([(0, .06), (.55, .06), (.57, .02), (.57, .0)], (0, 0, 0), roty(PI / 8), 'kereste2', n=8); k.torna([(0, 1.02), (.54, 1.02), (.57, 1.05), (.57, 1.10), (.52, 1.12), (0, 1.12)], (0, 0, 0), roty(PI / 8), 'kereste2', n=8); k.minder(.62, .14, .62, (0, 1.17, 0), None, 'boya_k2', (.5, .6, .5), .014, (24, 12), .03, .5)
        [k.kutu(.23, .735 - i * .32, .42, (-.66 - i * .23, (.735 - i * .32) / 2, .10), None, 'kereste2', pah=.008) for i in range(2)] # iki basamak, yere kadar dolu
    for x, z, a in ((4.9, -3.95, .2), (8.1, -3.7, -.3), (-2.0, -4.1, .4)):
        with k.yerde((x, FY + .01, z), a): rahle(k)
    with k.yerde((X1 - .32, FY, -4.55), -PI / 2): # kitaplık
        for x in (-.62, .62): k.tahta(1.7, .28, .03, (x, .85, 0), rotz(PI / 2), 'kereste2')
        for y in (.08, .55, 1.02, 1.49, 1.69): k.tahta(1.24, .28, .028, (0, y, 0), None, 'kereste2')
        for y in (.10, .57, 1.04):
            u = -.57
            while u < .52: w = R(.028, .062); h = R(.25, .36); k.kutu(w, h, R(.17, .21), (u + w / 2, y + h / 2, R(-.02, .02)), rotz(R(-.03, .03)), ('boya_y', 'boya_k2', 'deri', 'siyah', 'boya_yesil')[int(R(0, 5))], pah=.004); u += w + .004 + (.10 if R() < .08 else 0)
    with k.yerde((X0 + .20, FY + 2.02, 1.62), PI / 2): k.kutu(.34, .95, .15, (0, -.10, .05), None, 'kereste2', pah=.012); k.torna([(.0, 0), (.13, 0), (.14, .012), (.13, .02)], (0, .14, .125), rotx(PI / 2), 'pirinc', n=26); k.torna([(0, 0), (.12, 0)], (0, .14, .140), rotx(PI / 2), 'kagit', n=24); k.kutu(.006, .08, .003, (.015, .17, .145), rotz(-.5), 'siyah', pah=.001); k.kutu(.005, .11, .003, (-.02, .19, .147), rotz(.4), 'siyah', pah=.001); k.kutu(.22, .40, .006, (0, -.32, .128), None, 'cam', pah=.002); k.cubuk((0, -.12, .135), (.02, -.40, .135), .003, 'pirinc'); k.torna([(0, 0), (.042, 0), (.036, .012), (0, .016)], (.021, -.42, .13), rotx(PI / 2), 'pirinc', n=18)
    for i, x in enumerate((-4.9, -4.72, -4.55)): k.hortum([(x, FY + 1.62, Z - .20), (x, FY + 1.60, Z - .15), (x, FY + 1.64, Z - .145)], .006, 'pirinc', n=6); k.hortum([(x + math.sin(t) * .035, FY + 1.60 - .13 + math.cos(t) * .13, Z - .15) for t in np.linspace(0, TAU, 26)], .0075, ('kereste2', 'siyah', 'boya_yesil')[i], n=5)
    # ---- avize: iki halka, kandiller (alevi oyunda yanar) ----
    ay = FY + 2.72
    for r, m in ((1.18, 12), (.62, 6)):
        y = ay + (.22 if m == 6 else 0); k.hortum([(CX + math.cos(a) * r, y, math.sin(a) * r) for a in np.linspace(0, TAU, 49)], .016, 'demir', n=7)
        for i in range(m): a = (i + .5) / m * TAU; x, z = CX + math.cos(a) * r, math.sin(a) * r; k.torna([(.0, -.115), (.012, -.11), (.030, -.07), (.036, -.03), (.030, .0), (.040, .035), (.037, .035), (.027, .0)], (x, y - .03, z), None, 'kandil', n=12); k.torna([(.031, -.004), (.034, 0), (.031, .006)], (x, y - .03, z), None, 'pirinc', n=12); k.cubuk((x, y, z), (x, y - .03, z), .003, 'demir', n=4)
    for i in range(6): a = i / 6 * TAU; k.hortum([(CX + math.cos(a) * 1.18, ay, math.sin(a) * 1.18), (CX + math.cos(a) * .62, ay + .22, math.sin(a) * .62), (CX + math.cos(a) * .16, ay + 1.25, math.sin(a) * .16), (CX, ay + 1.75, 0)], .006, 'demir', n=5)
    k.torna([(0, 1.70), (.05, 1.70), (.08, 1.78), (.03, 1.86), (.0, 1.86)], (CX, ay, 0), None, 'pirinc', n=14); k.cubuk((CX, ay + 1.85, 0), (CX, WT + 1.17 + 3.0, 0), .007, 'demir', n=6)
    # ---- minare ----
    with k.yerde((MX, 0, MZ)):
        for i in range(17):
            y = -.35 + i * .295; s = 1.02
            for a in range(4):
                with k.yerde((0, 0, 0), a * PI / 2): [k.tas_blok(q - p_ - .008, .285, .30, ((p_ + q) / 2, y + .145, s - .15), None, 'tas', yosun=.45 if i < 6 else .15, kir=.010) for p_, q in bol(-s + (.30 if (i + a) % 2 else 0), s - (0 if (i + a) % 2 else .30), .45, .8)]
        k.kutu(2.16, .12, 2.16, (0, 4.70, 0), None, 'mermer', pah=.03, yosun=.3); n = 16
        for i in range(n): # pabuç: kareden onaltıgene
            a0, a1 = i / n * TAU, (i + 1) / n * TAU; kr = lambda a: (lambda c, s_: (c / max(abs(c), abs(s_)), s_ / max(abs(c), abs(s_))))(math.cos(a), math.sin(a)); (c0, s0), (c1, s1) = kr(a0), kr(a1); V = [(c0 * 1.0, 4.76, s0 * 1.0), (c1 * 1.0, 4.76, s1 * 1.0), (math.cos(a1) * .76, 6.05, math.sin(a1) * .76), (math.cos(a0) * .76, 6.05, math.sin(a0) * .76)]; k.M.ekle(V, [(3, 2, 1, 0)], [(i * .39, 0), (i * .39 + .39, 0), (i * .39 + .3, 1.3), (i * .39, 1.3)], 'tas', duz=True, ton=R(.4, .7), yosun=.3)
        def govde(r0, r1, y0, y1, h=.42):
            m = int(round((y1 - y0) / h))
            for j in range(m):
                ya, yb = y0 + (y1 - y0) * j / m, y0 + (y1 - y0) * (j + 1) / m; ra, rb = r0 + (r1 - r0) * j / m, r0 + (r1 - r0) * (j + 1) / m
                for i in range(n): a0, a1 = i / n * TAU, (i + 1) / n * TAU; V = [(math.cos(a) * r_, yy, math.sin(a) * r_) for a, r_, yy in ((a0, ra, ya + .006), (a1, ra, ya + .006), (a1, rb, yb - .006), (a0, rb, yb - .006))]; k.M.ekle(V, [(3, 2, 1, 0)], [(i * .29 + j * .7, ya), (i * .29 + .29 + j * .7, ya), (i * .29 + .29 + j * .7, yb), (i * .29 + j * .7, yb)], 'tas', duz=True, ton=R(.35, .65), yosun=max(0, .3 - j * .03))
            k.torna([(r0 - .012, y0), (r1 - .012, y1)], (0, 0, 0), None, 'harc', n=n, ton=.4)
        k.torna([(.76, 6.02), (.83, 6.06), (.83, 6.14), (.76, 6.20)], (0, 0, 0), None, 'mermer', n=n); govde(.755, .71, 6.18, 17.0); [k.torna([(.72, y), (.78, y + .03), (.78, y + .09), (.72, y + .12)], (0, 0, 0), None, 'mermer', n=n) for y in (11.4, 16.95)]
        for i in range(5): k.kutu(.10, .46, .03, (math.cos(1.1 + i * 1.3) * .735, 7.5 + i * 2.0, math.sin(1.1 + i * 1.3) * .735), roty(-(1.1 + i * 1.3) + PI / 2), 'karanlik', pah=.004)
        for j in range(4): # şerefe altı mukarnas
            r_ = .80 + j * .15; m = 18; y = 17.12 + j * .22; k.torna([(r_ - .10, y), (r_ + .05, y + .16), (r_ + .05, y + .22), (r_ - .10, y + .22)], (0, 0, 0), None, 'mermer', n=24); [k.torna([(0, -.17), (.02, -.15), (.075, -.03), (.08, 0), (0, .004)], (math.cos((i + j * .5) / m * TAU) * (r_ + .04), y + .18, math.sin((i + j * .5) / m * TAU) * (r_ + .04)), None, 'mermer', n=6) for i in range(m)]
        k.torna([(.6, 18.00), (1.40, 18.00), (1.43, 18.03), (1.43, 18.10), (1.40, 18.13), (.6, 18.13)], (0, 0, 0), None, 'mermer', n=24)
        for i in range(12): # korkuluk: oyma taş levhalar
            a = (i + .5) / 12 * TAU
            with k.yerde((math.cos(a) * 1.33, 18.12, math.sin(a) * 1.33), -a + PI / 2): k.kutu(.62, .10, .09, (0, .05, 0), None, 'mermer', pah=.012); k.kutu(.68, .09, .12, (0, .93, 0), None, 'mermer', pah=.015); [k.kutu(.05, .82, .07, (x, .47, 0), None, 'mermer', pah=.008) for x in (-.155, 0, .155)]; [k.kutu(.62, .045, .06, (0, y, 0), None, 'mermer', pah=.008) for y in (.32, .62)]; k.kutu(.11, 1.0, .13, (-.345, .48, 0), None, 'mermer', pah=.015)
        govde(.60, .57, 18.12, 20.45); k.kutu(.46, 1.55, .05, (0, 18.92, -.585), None, 'karanlik', pah=.004); k.hortum([(x, 18.13 + y, -.60) for x, y in kemer(.25, 0, 1.28, 1.05, 8)], .035, 'mermer', n=6)
        k.torna([(.57, 20.40), (.70, 20.48), (.72, 20.60), (.66, 20.66)], (0, 0, 0), None, 'mermer', n=n); k.torna([(.74, 20.62), (.70, 20.74), (.52, 21.7), (.30, 22.95), (.09, 24.05), (.05, 24.20)], (0, 0, 0), None, 'kursun', n=n, yosun=.2); [k.hortum([(math.cos(i / n * TAU) * r_, yy, math.sin(i / n * TAU) * r_) for r_, yy in ((.745, 20.63), (.71, 20.75), (.53, 21.7), (.31, 22.95), (.10, 24.05))], .013, 'kursun', n=4) for i in range(n)]; alem(k, 0, 24.18, 0, 1.0)
        for a in (.4, 1.9, 3.5, 5.0): # hoparlörler
            with k.yerde((math.cos(a) * 1.30, 19.20, math.sin(a) * 1.30), -a): k.torna([(.05, -.22), (.06, -.10), (.055, .0), (.075, .08), (.13, .18), (.21, .25), (.215, .262), (.20, .255), (.12, .17), (.05, .06), (0, .05)], (0, .10, 0), rotz(-PI / 2 + .12), 'boya_g', n=20); k.cubuk((0, -.05, 0), (0, .06, 0), .012, 'demir'); k.kutu(.12, .02, .05, (0, .04, 0), None, 'demir', pah=.004)
    # ---- çeşme: doğu duvarında ----
    with k.yerde((X1 + .16, 0, 4.72), PI / 2):
        for i in range(5): [k.tas_blok(q - p_ - .010, .36, .24, ((p_ + q) / 2, .10 + i * .37, 0), None, 'mermer', yosun=.5, kir=.008) for p_, q in bol(-.62, .62, .5, .7)]
        k.hortum([(x, y, .13) for x, y in kemer(.44, .55, 1.15, 1.1, 10)], .045, 'mermer', n=8, yosun=.4); levha(k, kemer(.42, .55, 1.15, 1.1, 10), .124, 'cini', ters=True); k.kutu(1.34, .10, .34, (0, 1.96, .03), None, 'mermer', pah=.02, yosun=.7)
        for x, w, z, d_ in ((-.60, .10, .42, .60), (.60, .10, .42, .60), (0, 1.30, .72, .10)): k.kutu(w, .46, d_, (x, .23, z), None, 'mermer', pah=.02, yosun=.7)
        k.kutu(1.12, .02, .52, (0, .40, .42), None, 'cam', pah=.002); k.cubuk((0, .98, .12), (0, .98, .24), .016, 'pirinc', n=10); k.hortum([(0, .98, .22), (0, .975, .27), (0, .93, .275)], .014, 'pirinc', n=8); k.kutu(.07, .012, .02, (0, 1.01, .20), None, 'pirinc', pah=.003); k.zincir([(-.18, 1.05, .15), (-.17, .85, .20), (-.14, .72, .24)], .0025, .03); k.torna([(0, 0), (.035, 0), (.05, .05), (.048, .05), (.033, .006)], (-.13, .66, .26), rotz(.3), 'pirinc', n=16)
    for m in M.p.values(): # ayna: z -> -z (kıble güneye, minber mihrabın sağına gelir)
        for l in m.values(): l[:] = [((V * [1, 1, -1]).astype(np.float32), (N * [1, 1, -1]).astype(np.float32), U, C, T[:, ::-1], *e) for V, N, U, C, T, *e in l]
    return M
def rahle(k):
    for s in (-1, 1): D = rotz(s * .62); k.kutu(.42, .016, .30, (0, 0, 0), None, 'kereste2') if False else k.kutu(.46, .016, .30, (s * .055, .205, 0), D, 'kereste2', pah=.003)
    k.kutu(.20, .022, .27, (-.095, .375, 0), rotz(-.60), 'boya_yesil', pah=.004); k.kutu(.20, .022, .27, (.095, .375, 0), rotz(.60), 'boya_yesil', pah=.004); [k.kutu(.185, .020, .25, (s * .088, .392, 0), rotz(s * .60), 'kagit', pah=.004) for s in (-1, 1)]
if __name__ == '__main__': kur().bitir(menzil=1.4)
