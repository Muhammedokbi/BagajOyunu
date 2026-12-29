"""Caminin alt katı: kereste atölyesi. Testere tezgâhı, tuğla ocak ve bacası, üç sürgülü kapı, tomruk yığınları. Ölçüler src/oyun/yer/hizar.js ile aynıdır.
Üst kat (cami, minare, merdiven) cami.py'dedir."""
from esyalar import *
O = json.loads((pathlib.Path(__file__).parent / 'olcu.json').read_text())['hizar']; H = 4.3
def surme(k, ad, w, h, yonu):
    """Sürgülü kapı: orta x=0, taban y=0"""
    W = w + .2
    with k.parca(ad, (0, 0, 0)):
        n = round(W / .22); e = W / n
        for i in range(n): k.tahta(h - .02, e - .004, .042, (-W / 2 + e * (i + .5), h / 2 + .03, 0), rotz(PI / 2) @ rotx(PI / 2), 'kereste', yosun=.12, egri=.5)
        for z in (-1, 1):
            for y in (.18, .5, .84): k.tahta(W - .02, .17, .030, (0, h * y, z * .036), rotx(PI / 2), 'kereste2', egri=.3)
            for a, b in ((.18, .5), (.5, .84)): k.arada((-W / 2 + .12, h * a + .08, z * .036), (W / 2 - .12, h * b - .08, z * .036), .14, .026, 'kereste2', tur='tahta', yukari=(0, 0, 1))
        for x in (-W * .32, W * .32): k.kutu(.075, .46, .012, (x, h - .12, .054), None, 'pas', pah=.003); k.torna([(.02, -.02), (.075, -.018), (.06, 0), (.075, .018), (.02, .02)], (x, h + .10, .07), rotx(PI / 2), 'demir', n=20); [k.civi((x, y, .062), (0, 0, 1), .013) for y in (h - .30, h - .20, h - .06)]
        x = -yonu * (w / 2 - .1); [k.hortum([(x, 1.00, z * .05), (x, 1.02, z * .10), (x, 1.28, z * .10), (x, 1.30, z * .05)], .011, 'demir', n=7) for z in (-1, 1)]; [k.kutu(.07, .40, .008, (x, 1.15, z * .054), None, 'pas', pah=.002) for z in (-1, 1)]
def kasnak(k, r0, r1, kal, mat, a0=0.0, a1=TAU, n=40, **kw):
    V, U = [], []
    for j in range(n + 1): a = a0 + (a1 - a0) * j / n; V += [(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((r0, -kal / 2), (r1, -kal / 2), (r1, kal / 2), (r0, kal / 2))]; U += [(a * r1, q * .1) for q in range(4)]
    F = [(j * 4 + q, j * 4 + (q + 1) % 4, (j + 1) * 4 + (q + 1) % 4, (j + 1) * 4 + q) for j in range(n) for q in range(4)]; k.M.ekle(V, [f[::-1] for f in F], U, mat, duz=True, **kw)
def yigin(k, x, z, n, L, y0, tohumu):
    r = np.random.default_rng(tohumu); u = lambda a, b: float(r.uniform(a, b))
    for kt in range(3):
        for j in range(n - kt): k.tomruk(L + u(0, .3), .27 + u(-.02, .03), .25 + u(-.02, .03), (x + u(-.08, .08), y0 + .27 + kt * .47, z + (j - (n - kt - 1) / 2) * .57), roty(u(-.02, .02)), n=12, seg=4, yosun=u(.1, .55), budak=.8)
    for s in (-1, 1): [k.arada((x + s * L * .32, y0 - .2, z + q * n * .30), (x + s * L * .32, y0 + .95, z + q * n * .31), .09, .09) for q in (-1, 1)]
def kur():
    tohum(90); M = Model('atolye', 0); M.ic = [((-10.9, 0, -5.4), (10.9, 4.25, 5.4))]; k = Esya(M)
    # duvarlar: dik tahta kaplama, taş hatıl, dikmeler
    kz, gn, dg = [(6.0, 8.4, .2, 3.1), (12, 14, 2.4, 3.4), (17, 19, 2.4, 3.4)], [(12.8, 15.2, .2, 3.1), (5, 7, 2.4, 3.4)], [(4.0, 6.6, .2, 3.3)]
    kz, gn, dg = ([(a, b, 0 if c == .2 else c, d) for a, b, c, d in q] for q in (kz, gn, dg))
    k.tahta_duvar(-11, 5.5, 11, 5.5, -.2, H + .2, .09, kz, (.17, .27), yosun=.2); k.tahta_duvar(-11, -5.5, 11, -5.5, -.2, H + .2, .09, gn, (.17, .27), yosun=.2); k.tahta_duvar(-11, -5.5, -11, 5.5, -.2, H + .2, .09, (), (.17, .27), yosun=.2); k.tahta_duvar(11, -5.5, 11, 5.5, -.2, H + .2, .09, dg, (.17, .27), yosun=.2)
    for x0, z0, x1, z1, ac in ((-11, 5.46, 11, 5.46, [(5.8, 11.1)]), (11, -5.46, -11, -5.46, [(6.7, 11.8)]), (-10.96, -5.5, -10.96, 5.5, []), (10.96, 5.5, 10.96, -5.5, [(1.2, 7.2)])):
        L = math.hypot(x1 - x0, z1 - z0); d = np.array([(x1 - x0) / L, 0, (z1 - z0) / L]); nn = np.array([-d[2], 0, d[0]])
        for a, b in cikar(0, L, ac): # kapıların kaymadığı yerde taş subasman
            for i in range(2):
                for p, q in bol(a, b, .4, .8): m = (p + q) / 2; k.tas_blok(q - p - .012, .27, .30, tuple(np.array([x0, -.10 + i * .28, z0]) + d * m + nn * .14), np.stack([d, (0, 1, 0), nn], 1), yosun=.6)
    for i in range(6):
        x = -11 + i * 4.4
        for s in (-1, 1):
            k.dikme(H + .1, .24, .24, (x * .995, -.05, s * 5.36))
            if 0 < i < 5: k.dikme(H - .30, .24, .24, (x, 0, s * 2.6)); k.tas_blok(.42, .22, .42, (x, .06, s * 2.6), roty(R(-.1, .1))); [k.arada((x, H - 1.05, s * 2.6), (x + e * .85, H - .30, s * 2.6), .13, .13, yukari=(0, 0, 1)) for e in (-1, 1)]; [k.arada((x, H - 1.05, s * 2.6), (x, H - .30, s * (2.6 + e * .85)), .13, .13, yukari=(1, 0, 0)) for e in (-1, 1)]
    # üst katın döşemesini taşıyan ana kirişler ve kirişleme (x > -5.8 üstü cami)
    for i in range(6): k.kiris(10.8, .26, .28, (-11 + i * 4.4 + (.12 if i == 0 else -.12 if i == 5 else 0), H - .16, 0), roty(PI / 2))
    for s in (-1, 1): k.kiris(21.8, .22, .24, (0, H - .13, s * 2.6))
    for x in np.arange(-5.4, 11, .62): k.kiris(10.9, .10, .18, (float(x), H + .06, 0), roty(PI / 2), seg=3)
    k.doseme(-5.8, 11.05, -5.5, 5.5, H + .19, (.24, .34), 'kereste', True, t=.03, civili=False)
    # batı bölümünün alçak çatısı: baca buradan çıkar
    a = .24; L = 5.75 / math.cos(a); D = np.stack([(0, 0, 1), (-math.sin(a), math.cos(a), 0), (-math.cos(a), -math.sin(a), 0)], 1); T = np.array([-5.75, H + .20 + 5.2 * math.tan(a) + .12, 0]); k.kiremit_yamac(12.2, L, T, D, .02, .6, a=.23, g=.36); k.kutu(12.2, .024, L, tuple(T + D @ np.array([0, -.022, L / 2])), D, 'kereste', pah=.004, ton=.3)
    for z in np.linspace(-5.9, 5.9, 13): k.kiris(L, .09, .13, tuple(T + D @ np.array([float(z), -.10, L / 2])), np.stack([D[:, 2], D[:, 1], np.cross(D[:, 2], D[:, 1])], 1), 'kereste', seg=2)
    for z in (-5.5, 5.5): # yan üçgenler
        for x0, x1 in bol(-11, -5.8, .17, .27): m = (x0 + x1) / 2; h = (m + 11) * math.tan(a) + .14; k.tahta(h, x1 - x0 - .005, .03, (m, H + h / 2 - .02, z), rotz(PI / 2) @ rotx(PI / 2), yosun=.2)
    # zemin: sıkışmış toprak, talaş; kapı rayları
    k.yuzey(lambda u, v: ((u - .5) * 21.8, .058 + .014 * mn.noise((u * 14, v * 8, 3)) + .006 * mn.noise((u * 50, v * 28, 5)), (.5 - v) * 10.9), 60, 32, 'talas', ton=.5)
    for x, z, w, ry, yn, h in ((11.12, -.2, 2.6, PI / 2, -1, 3.0), (-3.8, 5.62, 2.4, 0, 1, 2.85), (3.0, -5.62, 2.4, PI, 1, 2.85)):
        cx, cz = x + math.cos(ry) * yn * w / 2, z - math.sin(ry) * yn * w / 2; k.kutu(w * 2.35, .07, .035, (cx, h + .10, cz), roty(ry), 'demir', pah=.004); [k.kutu(.05, .16, .07, (cx + math.cos(ry) * u, h + .17, cz - math.sin(ry) * u), roty(ry), 'demir', pah=.005) for u in np.linspace(-w * 1.05, w * 1.05, 5)]; k.kutu(w * 2.4, .16, .06, (cx, h + .27, cz), roty(ry), 'kereste2', pah=.01)
    surme(k, 'kapi_dogu', 2.6, 3.0, -1); surme(k, 'kapi_kg', 2.4, 2.85, 1)
    for ad, w in (('surgu_dogu', 2.6), ('surgu_kg', 2.4)):
        with k.parca(ad, (0, 0, 0)): k.kiris(w + .7, .12, .17, (0, 1.25, .14)); [k.hortum([(x, 1.13, .04), (x, 1.13, .22), (x, 1.37, .22)], .016, 'demir', n=7) for x in (-w * .42, w * .42)]
    with k.parca('zincir', (10.92, 0, -.2)):
        for s in (-1, 1): k.zincir([(.02 * s, .78 + t * 1.05 - math.sin(t * PI) * .16, s * (t - .5) * 2.9) for t in np.linspace(0, 1, 16)], .012, .115)
        k.kutu(.065, .15, .13, (-.07, 1.10, 0), None, 'pirinc', pah=.014); k.hortum([(-.07, 1.17, -.042), (-.07, 1.25, -.040), (-.07, 1.275, 0), (-.07, 1.25, .040), (-.07, 1.17, .042)], .011, 'celik', n=8); k.torna([(.018, 0), (.018, .006), (0, .008)], (-.104, 1.10, 0), rotz(PI / 2), 'demir', n=12)
    # testere tezgâhı, raylar, tomruk arabası, motor ve kayış
    for s in (-1, 1): k.kutu(9.5, .07, .055, (4.2, .60, -2.2 + s * .45), None, 'demir', pah=.006); k.kutu(9.5, .012, .11, (4.2, .565, -2.2 + s * .45), None, 'demir', pah=.002); k.kiris(9.4, .10, .12, (4.2, .50, -2.2 + s * .45))
    for i in range(6): x = i * 1.7; k.kiris(1.15, .13, .13, (x, .38, -2.2), roty(PI / 2)); [k.dikme(.36, .12, .12, (x, -.02, -2.2 + s * .45)) for s in (-1, 1)]; k.arada((x, .06, -2.62), (x, .34, -1.78), .07, .05) if i % 2 else None
    with k.yerde((3.2, 0, -1.6)): # motor gövdesi
        k.kutu(.92, .34, .36, (0, .19, .02), None, 'demir', pah=.03); k.torna([(0, -.24), (.10, -.24), (.15, -.20), (.15, .20), (.10, .24), (0, .24)], (-.05, .42, .06), rotx(PI / 2), 'boya_y', n=22, ovl=lambda a: 1 + .035 * math.cos(a * 14)); k.torna([(.0, -.05), (.10, -.05), (.10, .05), (0, .05)], (-.05, .42, .30), rotx(PI / 2), 'demir', n=20); k.kutu(.30, .20, .12, (.34, .47, .06), None, 'boya_g', pah=.015); k.kutu(.04, .05, .03, (.34, .50, .13), None, 'boya_k', pah=.006); k.cubuk((-.0, .85, -.10), (-.0, .85, .34), .028, 'celik', n=12); [k.kutu(.16, .20, .07, (0, .78, z), None, 'demir', pah=.015) for z in (.02, .22)]
        k.hortum([(.10 * math.cos(a) - .05 * 1 + (.05 if math.sin(a) > 0 else 0), (.42 if math.sin(a) < 0 else .85) + .10 * math.sin(a), .31) for a in np.linspace(0, TAU, 25)], .012, 'siyah', n=5)
        k.yuzey(lambda u, v: (math.cos(PI * (.18 + u * .64)) * .84, .86 + math.sin(PI * (.18 + u * .64)) * .84, -.17 + v * .10), 16, 2, 'boya_s', kal=.006) # siper
    k.tomruk(3.8, .33, .30, (6.4, .985, -2.2), None, n=18, seg=9, budak=.9); k.kutu(4.2, .09, .62, (6.5, .665, -2.2), None, 'kereste', pah=.012); [k.torna([(.03, -.04), (.09, -.035), (.075, .0), (.09, .035), (.03, .04)], (x, .66, -2.2 + s * .45), rotx(PI / 2), 'demir', n=16) for x in (4.9, 8.1) for s in (-1, 1)]; [k.hortum([(x, .70, -2.2 + s * .33), (x, 1.05, -2.2 + s * .40), (x, 1.22, -2.2 + s * .26)], .016, 'demir', n=7) for x in (5.4, 7.6) for s in (-1, 1)]
    k.tahta(3.2, .30, .05, (1.0, .665, -2.36), None, 'kesit2'); k.tahta(3.2, .26, .05, (1.1, .720, -2.30), roty(.02), 'kesit2')
    for x, z, rx, h in ((3.0, -1.0, .75, .26), (2.2, -3.1, .55, .18), (4.6, -1.1, .4, .12)): # talaş tepeleri
        k.yuzey(lambda u, v: (x + math.cos(u * TAU) * v * rx, .03 + h * (1 - v * v) ** 1.3 + .02 * mn.noise((v * 8 * math.cos(u * TAU), v * 8 * math.sin(u * TAU), x)), z + math.sin(u * TAU) * v * rx * .8), 24, 8, 'talas', ton=.8)
    with k.parca('testere', (3.2, .85, -1.72)):
        n = 40; V, U = [], []; R0, R1 = .70, .765
        for i in range(n): a = i / n * TAU; V += [(math.cos(a) * R0, math.sin(a) * R0), (math.cos(a + .030) * R1, math.sin(a + .030) * R1)]
        m = len(V); P = [(x, y, z) for z in (.0045, -.0045) for x, y in V]; k.M.ekle(P + [(0, 0, .0045), (0, 0, -.0045)], [(i, (i + 1) % m, 2 * m) for i in range(m)] + [(m + (i + 1) % m, m + i, 2 * m + 1) for i in range(m)] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], [(p[0], p[1]) for p in P] + [(0, 0), (0, 0)], 'celik', duz=True, ton=.4)
        k.torna([(0, -.02), (.10, -.02), (.10, .02), (0, .02)], (0, 0, 0), rotx(PI / 2), 'demir', n=22); k.torna([(0, .02), (.035, .02), (.035, .05), (0, .055)], (0, 0, 0), rotx(PI / 2), 'demir', n=6)
    # tomruklar
    yigin(k, 7.4, 3.7, 4, 5.2, 0, 1); yigin(k, 16.2, -8.5, 5, 6, O['yigin'][0] - .03, 2); yigin(k, 13, 8.6, 4, 5, O['yigin'][1] - .03, 3); yigin(k, -1.0, -10.4, 5, 6, O['yigin'][2] - .03, 4)
    for x, z, y, a in ((3.2, 4.45, .25, .12), (3.24, 3.2, .25, -.1), (3.62, 3.85, .25, 1.5), (3.3, 3.8, .70, .05)): k.tomruk(1.15, .26, .24, (x, y, z), roty(PI / 2 + a), n=16, seg=3, yosun=.15)
    for i in range(44):
        s, kt = i % 11, i // 11
        with k.yerde((.22 + s * .19 + (kt % 2) * .09, .09 + kt * .160, 4.85 + R(-.03, .03)), PI / 2 + R(-.05, .05)): k.odun(R(.60, .68), R(.078, .096))
    # istiflenmiş keresteler, testere sehpası, balta ve kütük, askıda el aletleri
    for kt in range(5):
        for j in range(4): k.tahta(3.4 + R(-.1, .1), .24, .045, (-.4 + R(-.05, .05), .10 + kt * .085, -4.95 + j * .255 - .15), roty(R(-.01, .01)), 'kesit2', yosun=0)
        [k.tahta(1.05, .05, .03, (x, .062 + kt * .085, -4.72), roty(PI / 2), 'kereste') for x in (-1.6, -.3, 1.0)]
    for x in (-1.9, -1.1): [k.arada((x, 0, 4.75 + s * .32), (x, .92, 4.75 - s * .16), .08, .06, 'kereste2', yukari=(1, 0, 0)) for s in (-1, 1)]
    k.kiris(.95, .06, .08, (-1.5, .42, 4.75), None, 'kereste2'); k.tomruk(1.7, .10, .09, (-1.5, .80, 4.75), roty(.04), n=12)
    with k.yerde((-2.25, 0, -4.65)): k.tomruk(.55, .27, .26, (0, .27, 0), rotz(PI / 2), n=18, seg=3)
    with k.yerde((-2.25, .545, -4.65), .5, roty(.5) @ rotz(PI + .75)):
        with k.yerde((0, -.66, 0)): k.balta(.72)
    with k.yerde((-4.6, 1.95, -5.38)): # tezgâhın üstündeki alet panosu
        k.kutu(2.5, .95, .03, (0, 0, 0), None, 'kereste2', pah=.006)
        def bicki(x, L): V = [(x - L / 2, .10, .03), (x + L / 2, .02, .03), (x + L / 2, .10, .03), (x - L / 2, .24, .03)]; k.M.ekle(V, [(0, 1, 2, 3)], [(v[0], v[1]) for v in V], 'celik', duz=True); k.kutu(.10, .16, .03, (x - L / 2 - .02, .17, .035), rotz(.2), 'kereste2', pah=.02)
        bicki(-.65, .62)
        for i, x in enumerate((.05, .25, .45, .62)): k.cubuk((x, .30, .035), (x, .02 - i * .04, .035), .011 + .002 * (i % 2), ('kereste2', 'boya_k', 'siyah', 'kereste2')[i], n=8); k.cubuk((x, .02 - i * .04, .035), (x, -.16 - i * .04, .035), .005, 'celik', n=6)
        k.cubuk((.90, .30, .04), (.90, -.10, .04), .014, 'kereste2', n=8); k.kutu(.16, .055, .05, (.90, .30, .045), None, 'demir', pah=.008); k.hortum([(math.cos(t) * .11 + 1.08, -.18 + math.sin(t) * .13, .04) for t in np.linspace(0, TAU * 3, 60)], .008, 'halat', n=5)
    with k.yerde((-4.6, 0, -4.9)): k.masa(2.4, .8, .915, 'kereste2', .07, .09, tahta=4)
    with k.yerde((-5.2, .915, -4.95)): k.kutu(.50, .15, .25, (0, .075, 0), None, 'boya_k', pah=.012); k.kutu(.48, .03, .23, (0, .165, 0), None, 'boya_k', pah=.010); k.hortum([(-.09, .18, 0), (-.09, .225, 0), (.09, .225, 0), (.09, .18, 0)], .008, 'demir')
    with k.yerde((-3.75, .915, -4.95)): k.kutu(.16, .07, .22, (0, .035, 0), None, 'demir', pah=.012); k.kutu(.17, .10, .07, (0, .12, -.04), None, 'demir', pah=.012); k.kutu(.17, .10, .05, (0, .12, .09), None, 'demir', pah=.012); k.cubuk((0, .09, .06), (0, .09, .26), .014, 'celik', n=8); k.cubuk((-.09, .09, .24), (.09, .09, .24), .007, 'celik', n=6) # mengene
    # ocak: tuğla gövde, kemerli ağız, üstünde yatık kazan, baca
    kx = -8.6
    with k.yerde((kx, 0, 0)):
        for a in ((1.5, 1.5, 1.5, -1.5), (-1.5, 1.5, 1.5, 1.5), (1.5, -1.5, -1.5, -1.5), (-1.5, -1.5, -1.5, 1.5)): k.tugla_duvar(*a, 0, 2.6, .10, [(.92, 2.08, .57, 1.35)] if a[0] == a[2] == 1.5 else (), ek=.03)
        k.kutu(.02, .92, 1.30, (1.36, .95, 0), None, 'karanlik', pah=.001)
        for i in range(3): [k.tas_blok(3.3 / 4 - .01, .15, 3.3 / 3 - .01, (-1.65 + 3.3 / 4 * (j + .5), 2.68, -1.1 + i * 1.1), None, 'beton', yosun=.1, kir=.008) for j in range(4)]
        for y, z, h, d_ in ((1.42, 0, .14, 1.5), (.48, 0, .14, 1.5), (.95, -.68, .82, .14), (.95, .68, .82, .14)): k.kutu(.13, h, d_, (1.545, y, z), None, 'demir', pah=.014)
        [k.civi((1.612, y, z), (1, 0, 0), .017) for y in (.48, 1.42) for z in (-.66, -.33, 0, .33, .66)]; [k.kutu(3.14, .11, .05, (0, y, s * 1.555), None, 'demir', pah=.006) for y in (.9, 1.85) for s in (-1, 1)]; [k.kutu(.05, .11, 3.14, (-1.555, y, 0), None, 'demir', pah=.006) for y in (.9, 1.85)]; [k.cubuk((x, y, s * 1.50), (x, y, s * 1.64), .022, 'demir', n=6) for x in (-1.2, 1.2) for y in (.9, 1.85) for s in (-1, 1)]
        P = [(0, -1.22), (.42, -1.20), (.80, -1.10), (1.0, -.92), (1.05, -.80)]; [P.extend([(1.05, y - .03), (1.075, y - .03), (1.075, y + .03), (1.05, y + .03)]) for y in (-.72, 0, .72)]; P += [(1.05, .80), (1.0, .92), (.80, 1.10), (.42, 1.20), (0, 1.22)]; k.torna(P, (0, 3.40, 0), rotx(PI / 2), 'pas', n=36); [k.civi((math.cos(a) * 1.08, 3.40 + math.sin(a) * 1.08, z), (math.cos(a), math.sin(a), 0), .015) for z in (-.72, 0, .72) for a in np.linspace(.1, PI - .1, 16)]
        k.torna([(.20, 0), (.24, .02), (.24, .10), (.14, .16), (0, .18)], (.35, 4.43 - .02, 0), None, 'demir', n=18) if False else None; k.hortum([(.45, 4.2, .3), (.45, 4.32, .3), (.9, 4.34, .3), (1.45, 4.1, .3), (1.52, 2.4, .3)], .035, 'pas', n=9); k.torna([(.20, 0), (.215, .01), (.215, .05), (.20, .06), (.17, .06), (.165, .035)], (1.53, 1.98, 0), rotz(-PI / 2), 'pirinc', n=30) # gösterge çerçevesi
        r0, r1 = .66, .47 # baca: tuğla sıra sıra
        for i in range(64):
            y = 2.6 + i * .145; r_ = r0 + (r1 - r0) * i / 64; n = 14; ka = (i % 2) * PI / n
            if i > 61: r_ += .06
            for j in range(n): a = j / n * TAU + ka; k.M.ekle(*tugla(TAU * r_ / n - .012, .133, .05), 'tugla', 'sabit', (-.9 + math.cos(a) * r_, y + .07, -math.sin(a) * r_), roty(a + PI / 2), None, .1 + .3 * (i > 14))
        k.torna([(.40, 2.6), (.63, 2.6), (.44, 11.86), (.36, 11.86), (.36, 11.4)], (-.9, 0, 0), None, 'harc', n=20)
    with k.parca('ocak_kapak', (kx + 1.62, .95, -.62)): # menteşe z=0, kanat +z
        k.kutu(.055, .84, 1.24, (0, 0, .62), None, 'pas', pah=.02); [k.kutu(.018, .035, .96, (.034, -.24 + i * .16, .62), None, 'karanlik', pah=.002) for i in range(4)]; [k.kutu(.02, .05, 1.10, (.034, y, .62), None, 'demir', pah=.006) for y in (-.34, .34)]; k.hortum([(.03, -.10, 1.12), (.12, -.10, 1.12), (.12, .13, 1.12), (.03, .13, 1.12)], .016, 'demir', n=8); [k.cubuk((0, y - .07, -.01), (0, y + .07, -.01), .024, 'demir', n=10) for y in (-.28, .28)]
    with k.parca('koruk', (kx + .6, .9, 2.1)):
        kasnak(k, .30, .365, .055, 'demir', n=34); [k.kiris(.62, .05, .035, (0, 0, 0), rotz(i * PI / 3), 'demir', seg=2) for i in range(3)]; k.torna([(0, -.05), (.06, -.05), (.06, .05), (0, .05)], (0, 0, 0), rotx(PI / 2), 'demir', n=16); k.cubuk((.30, 0, .02), (.30, 0, .10), .010, 'celik'); k.torna([(.016, .09), (.022, .10), (.022, .19), (.014, .205), (0, .207)], (.30, 0, 0), rotx(PI / 2), 'kereste2', n=12)
    with k.yerde((kx + .6, 0, 1.85)): # körük sandığı ve hortumu
        k.kasa(.70, .82, .66, 'kereste2'); k.kutu(.10, .42, .14, (0, .90, .14), None, 'demir', pah=.02); k.cubuk((0, .90, .05), (0, .90, .22), .022, 'celik', n=10)
        with k.yerde((-.02, .84, -.06)): [k.kutu(.56 - .02 * (i % 2), .030, .42 - .02 * (i % 2), (0, .02 + i * .034, 0), rotz(.02 * i), 'deri', pah=.010) for i in range(5)]
    k.hortum([(kx + .25, .45, 1.85), (kx - .1, .55, 1.95), (kx - .42, .62, 1.80), (kx - .55, .62, 1.50)], .095, 'siyah', n=12, sivri=lambda t: 1 + .06 * math.sin(t * 90))
    with k.parca('mazot', (kx + 1.6, 1.25, -1.75)): k.hortum([(0, math.cos(a) * .12, math.sin(a) * .12) for a in np.linspace(0, TAU, 23)], .015, 'boya_k', n=8); [k.cubuk((0, 0, 0), (0, math.cos(a) * .115, math.sin(a) * .115), .009, 'boya_k', n=6) for a in np.arange(4) / 4 * TAU + .4]; k.torna([(.026, -.02), (.028, .02), (0, .03)], (0, 0, 0), rotz(-PI / 2), 'demir', n=12)
    k.hortum([(kx + 1.5, 0, -1.75), (kx + 1.5, 1.25, -1.75), (kx + 1.5, 1.5, -1.70), (kx + 1.5, 1.55, -1.45)], .035, 'demir', n=10); k.torna([(.055, 1.16), (.06, 1.18), (.06, 1.32), (.055, 1.34)], (kx + 1.5, 0, -1.75), None, 'demir', n=12); k.cubuk((kx + 1.5, 1.25, -1.75), (kx + 1.62, 1.25, -1.75), .014, 'celik')
    for x, z in ((kx + .7, -2.7), (kx - .3, -2.9)):
        with k.yerde((x, 0, z), R(0, 6)): k.varil(.40, 1.1, ('pas', 'boya_y')[int(x > kx)])
    k.hortum([(kx + 1.5, .08, -1.75), (kx + 1.4, .08, -2.2), (kx + 1.1, .25, -2.55)], .025, 'siyah', n=8)
    with k.yerde((10.35, 0, 4.675), PI): k.dolap(.95, 1.95, .55, 'boya_g', metal=True)
    for x, y, z in ((-3.5, 3.70, 0), (11.6, 3.20, -.2)): k.torna([(.05, .16), (.06, .15), (.20, .04), (.198, .03), (.05, .13)], (x, y, z), None, 'boya_y', n=22); k.cubuk((x, y + .14, z), (x, y + .44 if x < 0 else y + .20, z), .008, 'siyah')
    k.arada((11.02, 3.45, -.2), (11.62, 3.42, -.2), .03, .03, 'demir')
    k.tahta(3.3, .46, .05, (11.17, 3.86, -.2), roty(PI / 2) @ rotx(PI / 2), 'kereste2', egri=.2); [k.kutu(.05, .52, .06, (11.13, 3.86, -.2 + s * 1.35), None, 'kereste', pah=.008) for s in (-1, 1)] # tabela tahtası (yazısı oyunda)
    # dışarıda oduncunun yeri: kütük, balta, yarılmış odunlar
    with k.yerde((8.4, .02, 8.4)):
        k.tomruk(.55, .30, .29, (0, .27, 0), rotz(PI / 2), n=18, seg=3, yosun=.3)
        with k.yerde((0, .545, 0), 0, roty(2.2) @ rotz(PI + .8)):
            with k.yerde((0, -.66, 0)): k.balta(.72)
        for i in range(16):
            a, q = R(0, TAU), R(.5, 1.15)
            with k.yerde((math.cos(a) * q, .07 + (.10 if i % 5 == 0 else 0), math.sin(a) * q), R(0, 6)): k.odun(R(.40, .50), .075)
    for x, z, a in ((9.6, -4.9, 0), (10.35, -4.2, 1.2)): 
        with k.yerde((x, 0, z), a): k.varil(.29, .88, 'pas')
    with k.yerde((9.1, 0, -4.35), .6): k.kova(.15, .27)
    return M
if __name__ == '__main__': kur().bitir()
