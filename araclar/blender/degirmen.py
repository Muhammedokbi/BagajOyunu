"""Su değirmeni: taş duvar, kiremit çatı, çark, oluk, değirmen taşları, savak kulesi. Ölçüler src/oyun/yer/degirmen.js ile aynıdır."""
from esyalar import *
O = json.loads((pathlib.Path(__file__).parent / 'olcu.json').read_text())['degirmen']
def yikik(k, x, z0, z1, y0, y1, kal):
    """Batı duvarındaki yıkık delik: kenarları dişli, önünde moloz"""
    for i in range(34):
        t = i / 34 * 2 + R(-.03, .03); 
        if t < .75: z, y = z0 - R(-.04, .06), y0 + t / .75 * (y1 - y0)
        elif t < 1.25: z, y = z0 + (t - .75) / .5 * (z1 - z0), y1 + R(-.05, .06)
        else: z, y = z1 + R(-.04, .06), y1 - (t - 1.25) / .75 * (y1 - y0)
        k.tas_blok(R(.36, .50), R(.13, .22), R(.16, .28), (x + R(-.04, .04), y, z), rotx(R(-.5, .5)) @ roty(R(-.2, .2)) @ rotz(R(-.15, .15)), yosun=.45)
def kur():
    tohum(41); M = Model('degirmen', 0); M.ic = [((-3.27, -1, -2.77), (3.27, 3.1, 2.77))]; k = Esya(M); H = 3.1
    # duvarlar
    k.tas_duvar(-3.5, 3, 3.5, 3, -.3, H + .3, .42, [(3.9, 4.9, 0, 2.35)], yosun=.45); k.tas_duvar(-3.5, -3, 3.5, -3, -.3, H + .3, .42, [(1.2, 1.9, 1.7, 2.3)], yosun=.45)
    # delikli duvar: açıklık iki yandan ve üstten taş dişleriyle kapanır
    L = 6.0; ac = [(1.42, 2.68, 0, 1.5)]; k.dolgu(-3.5, -3, -3.5, 3, -.3, H + .3, .358, ac, 'harc')
    for yan in (1, -1):
        D = np.stack([np.array([0, 0, 1.0]) * yan, [0, 1, 0], np.array([-1.0, 0, 0]) * yan], 1)
        for a, b in bol(0, H + .3, .2, .33):
            for p, q in cikar(-.21, 6.21, [(1.42, 2.68)] if a < 1.46 else []):
                for u, v in bol(p, q, .34, .74):
                    if v - u > .07: m = (u + v) / 2; k.tas_yuz(v - u - .010, b - a - .010, (-3.5 - yan * .198, -.3 + (a + b) / 2, -3 + m), D, R(.010, .040), 'tas', None, .45 if yan > 0 else .15)
    yikik(k, -3.5, -1.58, -.32, -.3, 1.2, .42)
    for i in range(22): a, q = R(-1.4, 1.4), R(.2, 1.5); k.kaya(R(.07, .24), (-3.85 - q * .8, R(.0, .08), -.95 + a), (1.2, .75, 1), roty(R(0, 6)), yosun=.5)
    for x, y, z, s in ((-4.2, .10, -1.6, .3), (-4.6, .08, -.5, .24), (-4.0, .08, -2.4, .2), (-4.9, .06, -1.9, .17), (-3.0, .08, -.2, .16), (-3.1, .06, -1.75, .13)): k.kaya(s, (x, y, z), (1.15, .8, 1), roty(R(0, 6)), yosun=.55)
    k.tas_duvar(3.5, -3, 3.5, 3, -.3, H + .3, .42, [(4.6, 5.2, 1.5, 2.3)], yosun=.6)
    for x, z in ((-3.5, 3), (3.5, 3), (3.5, -3), (-3.5, -3)): # köşe taşları
        for i, (a, b) in enumerate(bol(-.35, H - .02, .28, .40)): k.tas_blok(.62 if i % 2 else .46, b - a - .014, .46 if i % 2 else .62, (x, (a + b) / 2, z), None, yosun=.5)
    k.tas_doseme(-3.3, 3.3, -2.8, 2.8, .02, yosun=.12); [k.tas_blok(R(.9, 1.1), .12, .42, (.92, -.07 - i * .07, 3.42 + i * .36), roty(R(-.05, .05)), yosun=.6) for i in range(2)]
    # çatı, alınlıklar, kirişler
    m = k.kiremit_cati(7.2, 6.4, H, .55, .4, .035, .7)
    for x, s in ((-3.58, -1), (3.58, 1)): k.alinlik(x, 6.2, H, .55, 'kereste', .10, s); k.kiris(6.1, .16, .18, (x - s * .12, H + .02, 0), roty(PI / 2))
    for x in (-2.2, -.35, 1.75): k.kiris(6.0, .18, .20, (x, H + .02, 0), roty(PI / 2)); k.dikme(1.7, .14, .14, (x, H + .1, 0)); [k.arada((x, H + .2, s * .15), (x, H + 1.15, s * 1.45), .11, .11, yukari=(1, 0, 0)) for s in (-1, 1)]
    for z in (-2.95, 2.95): k.kiris(7.6, .18, .16, (0, H + .06, z))
    # pencere demirleri
    for i in range(4): k.cubuk((-3.5 + 1.2 + .14 * (i + 1), 1.38, -3), (-3.5 + 1.2 + .14 * (i + 1), 2.02, -3), .011, 'pas', n=7); k.cubuk((3.5, 1.18, -3 + 4.6 + .12 * (i + 1)), (3.5, 2.02, -3 + 4.6 + .12 * (i + 1)), .011, 'pas', n=7)
    # kapı: menteşe (0,0,0), kanat +x
    with k.parca('kapi', (.42, 0, 3)):
        for i in range(5): k.tahta(2.04, .188, .05, (.096 + i * .192, 1.02, 0), rotz(PI / 2) @ rotx(PI / 2), 'kereste', egri=.5, yosun=.3)
        for y in (.30, 1.04, 1.76): k.tahta(.90, .14, .032, (.48, y, -.040), rotx(PI / 2), 'kereste')
        for y in (.30, 1.76): k.kutu(.62, .055, .008, (.31, y, .030), None, 'pas', pah=.002); k.torna([(.05, -.004), (.05, .004)], (.62, y, .030), rotx(PI / 2), 'pas', n=12); k.torna([(.02, -.07), (.02, .07)], (.0, y, .02), None, 'demir', n=9); [k.civi((x, y, .036), (0, 0, 1), .011) for x in (.08, .22, .36, .50)]
        k.torna([(.030, 0), (.032, .010), (.026, .014)], (.84, 1.05, .026), rotx(PI / 2), 'demir', n=14); k.hortum([(.84 + math.sin(a) * .048, 1.03 - math.cos(a) * .048 - .012, .05) for a in np.linspace(.5, TAU - .5, 15)], .0075, 'demir', n=7)
    with k.parca('surgu', (.9, 1.15, 2.86)): k.kutu(.56, .06, .045, (0, 0, 0), None, 'demir', pah=.006); [k.kutu(.04, .13, .012, (x, 0, .03), None, 'pas', pah=.003) for x in (-.20, .20)]; k.cubuk((.24, 0, -.02), (.24, -.0, -.09), .010, 'demir')
    # değirmen taşları, tekne, huni
    with k.yerde((1.0, 0, 0)):
        for i in range(15): a = i / 15 * TAU; k.tas_blok(.44, .42, .30, (math.cos(a) * .84, .21, -math.sin(a) * .84), roty(a + PI / 2), yosun=.05, ton=R(.3, .8))
        k.torna([(0, .40), (.80, .40), (.80, .44), (.76, .44), (.76, .635), (.745, .645), (.10, .645)], (0, 0, 0), None, 'mermer', n=48, ovl=lambda a: 1 + .006 * math.sin(a * 7)); 
        for i in range(20): # tahta tekne (kasnak)
            a = i / 20 * TAU
            if .15 < a < .75: continue
            k.yuzey(lambda u, v: (math.cos(a + (u - .5) * TAU / 20 * .97) * .885, .42 + v * .52, -math.sin(a + (u - .5) * TAU / 20 * .97) * .885), 2, 2, 'kereste', ton=R(), kal=-.022)
        for y in (.50, .86): k.torna([(.888, -.016), (.894, -.016), (.894, .016), (.888, .016)], (0, y, 0), None, 'pas', n=44, aci=TAU - .60) if False else k.hortum([(math.cos(a) * .893, y, -math.sin(a) * .893) for a in np.linspace(.76, TAU + .14, 44)], .009, 'pas', n=5)
        k.yuzey(lambda u, v: (.62 + v * .62, .47 - v * .22 + .01 * mn.noise((u * 5, v * 5, 1)), (.5 - u) * (.36 - v * .06) - .36 - v * .12), 6, 6, 'kereste', ton=.6, kal=.02) # un akıtan oluk
        for x, z in ((-.55, -.55), (.55, -.55), (-.55, .55), (.55, .55)): k.dikme(1.62, .075, .075, (x, .10, z)) if abs(x) < 0 else k.arada((x * 1.42, 0, z * 1.42), (x * .80, 1.70, z * .80), .075, .075)
        for y in (1.62,): [k.arada((-.46, y, s * .44), (.46, y, s * .44), .07, .06) for s in (-1, 1)]; [k.arada((s * .44, y, -.46), (s * .44, y, .46), .07, .06) for s in (-1, 1)]
        for q in range(4): # huni: dört eğik yüz
            a = q * PI / 2; D = roty(a); n = 4; w1, w0 = .40, .10
            for i in range(n): u0, u1 = i / n, (i + 1) / n; w = lambda t: w0 + (w1 - w0) * t; V = [(-w(u0), 1.24 + u0 * .62, w(u0)), (w(u0), 1.24 + u0 * .62, w(u0)), (w(u1), 1.24 + u1 * .62 - .004, w(u1)), (-w(u1), 1.24 + u1 * .62 - .004, w(u1))]; t = R(); U = [(v[0] + q, v[1]) for v in V]; k.M.ekle(V, [(0, 1, 2, 3)], U, 'kereste2', 'sabit', (0, 0, 0), D, t); k.M.ekle([(v[0] * .95, v[1] + .012, v[2] - .022) for v in V], [(3, 2, 1, 0)], U, 'kereste2', 'sabit', (0, 0, 0), D, t)
        k.minder(.62, .16, .62, (0, 1.80, 0), None, 'cuval', (.4, .7, .4), .02, (22, 10), 0, .9, False)
        k.kutu(.20, .12, .20, (0, 1.17, 0), None, 'kereste2', pah=.01); k.cubuk((.04, .95, 0), (.02, 1.14, 0), .018, 'kereste2')
    with k.parca('ust', (1.0, .76, 0)):
        k.torna([(.09, -.10), (.735, -.10), (.75, -.085), (.75, .075), (.735, .09), (.30, .10), (.11, .10), (.09, .085), (.09, -.10)], (0, 0, 0), None, 'mermer', n=46, ovl=lambda a: 1 + .007 * math.sin(a * 5 + 1)); k.torna([(.752, -.02), (.758, -.02), (.758, .02), (.752, .02)], (0, 0, 0), None, 'pas', n=46)
        for i in range(8): a = i / 8 * TAU; k.kutu(.46, .008, .018, (math.cos(a) * .44, .092, -math.sin(a) * .44), roty(a + .32) @ rotz(-.02), 'karanlik', pah=.001)
        k.kutu(.18, .03, .05, (0, .105, 0), None, 'pas', pah=.005); k.cubuk((.52, .08, .1), (.52, .30, .1), .016, 'kereste2')
    # dişli: ekseni x
    with k.parca('disli', (2.6, 2.25, 0)):
        for i in range(8): # kasnak parçaları
            a0 = i / 8 * TAU; k.yuzey(lambda u, v: (.055 if v < .5 else -.055, math.cos(a0 + u * TAU / 8 * .985) * (.64 + .16 * (1 - abs(v * 2 - 1) if False else (1 if .25 <= v <= .75 else 0))), math.sin(a0 + u * TAU / 8 * .985) * .72), 1, 1, 'kereste') if False else None
            n = 6; V, U, F = [], [], []
            for j in range(n + 1):
                a = a0 + j / n * TAU / 8 * .985; c, s_ = math.cos(a), math.sin(a)
                for r, x in ((.63, -.055), (.80, -.055), (.80, .055), (.63, .055)): V.append((x, c * r, s_ * r)); U.append((a * .72, r + x))
            for j in range(n): F += [(j * 4 + q, j * 4 + (q + 1) % 4, (j + 1) * 4 + (q + 1) % 4, (j + 1) * 4 + q) for q in range(4)]
            F += [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]; k.M.ekle(V, [f[::-1] for f in F], U, 'kereste', duz=True)
        for i in range(4): a = i * PI / 4; k.kiris(1.36, .10, .085, (0, 0, 0), rotx(a) @ rotz(PI / 2) @ rotx(0), 'kereste')
        for i in range(28): a = i / 28 * TAU; k.cubuk((-.05, math.cos(a) * .725, math.sin(a) * .725), (-.17, math.cos(a) * .725, math.sin(a) * .725), .024, 'kereste2', n=7, r2=.019)
        k.torna([(.17, -.09), (.17, .09)], (0, 0, 0), rotz(PI / 2), 'kereste', n=12); k.torna([(0, .10), (.17, .09)], (0, 0, 0), rotz(PI / 2), 'kesit', n=12)
    k.tomruk(1.9, .115, .115, (3.55, 2.25, 0), None, n=14, seg=3); k.tas_blok(.5, .24, .5, (3.5, 2.02, 0), yosun=.4) # çark mili duvardan geçer
    with k.yerde((2.33, 0, 0)): # dik mil ve fener dişli
        k.dikme(3.05, .13, .13, (0, .03, 0)); [k.torna([(0, y - .028), (.18, y - .028), (.18, y + .028), (0, y + .028)], (0, 0, 0), None, 'kereste', n=18) for y in (1.36, 1.68)]; [k.cubuk((math.cos(a) * .145, 1.38, math.sin(a) * .145), (math.cos(a) * .145, 1.66, math.sin(a) * .145), .020, 'kereste2', n=7) for a in np.arange(9) / 9 * TAU]; k.tas_blok(.34, .12, .34, (0, .05, 0))
        k.torna([(0, 2.62), (.46, 2.62), (.46, 2.72), (0, 2.72)], (0, 0, 0), None, 'kereste', n=26); [k.kutu(.10, .08, .05, (math.cos(a) * .49, 2.67, math.sin(a) * .49), roty(-a), 'kereste2', pah=.008) for a in np.arange(20) / 20 * TAU]
    # raf, sandık, sandık üstündekiler, kancalar
    with k.yerde((-.9, 1.50, -2.65)): k.raf(2.0, .29)
    with k.yerde((-.3, 1.518, -2.65)): k.torna([(0, 0), (.075, 0), (.078, .008), (.074, .16), (.050, .19), (.018, .20), (.016, .255), (.020, .262)], (0, 0, 0), None, 'pas', n=18); k.hortum([(.074, .14, 0), (.12, .12, 0), (.115, .05, 0), (.076, .03, 0)], .006, 'pas')
    for x, f in ((-1.62, 0), (-1.40, 1), (-1.16, 2), (-.62, 1), (-.08, 0)):
        with k.yerde((x, 1.518, -2.67 + R(-.03, .03)), R(0, 6)): (k.kavanoz(.05, .15), k.sise(.036, .27), k.tencere(.075, .09))[f] if False else (k.kavanoz(.05, .15) if f == 0 else k.sise(.036, .27) if f == 1 else k.tencere(.075, .09))
    with k.yerde((-2.6, .02, -2.35)): k.sandik(1.4, .80, .6)
    with k.yerde((.6, .02, -2.35), .2): k.kasa(.8, .78, .8)
    with k.yerde((.46, .82, -2.5), .5): k.kova(.13, .24)
    with k.yerde((.78, .82, -2.18), 2): k.halat_kangal(.13, 4, .011)
    with k.yerde((-1.45, 1.22, -2.76)): k.kutu(.10, .62, .03, (0, .05, -.01), None, 'kereste2', pah=.006); [k.hortum([(0, y, .0), (0, y - .02, .05), (0, y + .02, .06)], .007, 'pas', n=6) for y in (.24,)]
    for i, z in enumerate((-.4, .35)): k.hortum([(-3.24, 2.05, z), (-3.16, 2.0, z), (-3.14, 2.05, z)], .008, 'pas'); (k.hortum([(-3.15 + .006 * math.sin(t * 9), 2.022 - .20 * (1 - math.cos(t * TAU)), z + .085 * math.sin(t * TAU)) for t in np.linspace(0, 1, 26)], .011, 'halat', n=6) if i else None)
    with k.yerde((-3.1, 0, .12), PI / 2, rotx(-.16)): k.kurek(1.0)
    with k.parca('kol', (-1.45, 1.22, -2.72)): k.cubuk((0, -.31, .0), (0, .30, 0), .021, 'pas', n=9); k.cubuk((0, -.30, 0), (0, -.30, .21), .0195, 'pas', n=9); k.cubuk((0, -.30, .09), (0, -.30, .225), .026, 'kereste2', n=10); k.kutu(.085, .085, .055, (0, .30, 0), None, 'demir', pah=.006); k.kutu(.034, .034, .006, (0, .30, .029), None, 'karanlik', pah=.001)
    # un çuvallarının altındaki palet
    for i in range(5): k.tahta(1.5, .12, .03, (-2.25, .035, 1.28 + i * .15), None, 'kereste', yosun=.05) if i < 4 else None
    # çark: iki kasnak, sekiz kol, kovalar
    R0 = 2.0
    with k.parca('cark', (4.75, 2.25, 0)):
        for x in (-.4, .4):
            for i in range(12):
                a0 = i / 12 * TAU; n = 4; V, U, F = [], [], []
                for j in range(n + 1):
                    a = a0 + j / n * TAU / 12 * .99; c, s_ = math.cos(a), math.sin(a)
                    for r, dx in ((R0 - .22, -.035), (R0 + .02, -.035), (R0 + .02, .035), (R0 - .22, .035)): V.append((x + dx, c * r, s_ * r)); U.append((a * 1.9, r + dx))
                for j in range(n): F += [(j * 4 + q, j * 4 + (q + 1) % 4, (j + 1) * 4 + (q + 1) % 4, (j + 1) * 4 + q) for q in range(4)]
                F += [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]; k.M.ekle(V, [f[::-1] for f in F], U, 'kereste', duz=True, ton=R(), yosun=.55); a = a0; k.kutu(.012, .20, .16, (x + math.copysign(.041, x), math.cos(a) * (R0 - .10), math.sin(a) * (R0 - .10)), rotx(a), 'pas', pah=.003); [k.civi((x + math.copysign(.048, x), math.cos(a + e) * (R0 - .10), math.sin(a + e) * (R0 - .10)), (math.copysign(1, x), 0, 0), .010) for e in (-.03, .03)]
            for i in range(4): a = i * PI / 4; k.kiris(R0 * 1.92, .12, .09, (x, 0, 0), rotx(a) @ rotz(PI / 2) @ rotx(PI / 2), 'kereste', yosun=.45, seg=6)
        for i in range(16): # kova: dip ve eğik ön tahta
            a = i / 16 * TAU; D = rotx(a); k.tahta(.735, .30, .026, tuple(D @ np.array([0, R0 - .135, .0])), D @ rotx(.98), 'kereste', yosun=.6, egri=.6); k.tahta(.735, .20, .024, tuple(D @ np.array([0, R0 - .20, .20])), D @ rotx(.10), 'kereste', yosun=.6, egri=.6)
        k.tomruk(1.28, .20, .20, (0, 0, 0), None, n=16, seg=3, yosun=.4); [k.torna([(.205, x - .025), (.214, x - .025), (.214, x + .025), (.205, x + .025)], (0, 0, 0), rotz(PI / 2), 'pas', n=20) for x in (-.55, -.22, .22, .55)]; k.cubuk((.62, 0, 0), (.92, 0, 0), .045, 'demir', n=12)
    # çark yatağı: taş kaide üstünde ahşap ayak
    y = O['dayanak'] - .4
    while y < .55: h = min(.30, .56 - y); k.tas_blok(.74, h - .01, .80, (5.55, y + h / 2, 0), roty(R(-.04, .04)), yosun=.6); y += .30
    for s in (-1, 1): k.arada((5.55, .5, s * .30), (5.55, 2.02, s * .12), .15, .15, yosun=.4, yukari=(1, 0, 0))
    k.kiris(.62, .24, .20, (5.55, 2.11, 0), roty(PI / 2), yosun=.3); k.kutu(.20, .10, .24, (5.55, 2.27, 0), None, 'demir', pah=.02)
    # oluk
    oy, z0, z1, n, cx = 4.42, 1.2, 23.2, 7, 4.75
    for i in range(n):
        a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n; m = (a + b) / 2; y = oy + m * .012; D = roty(PI / 2) @ rotz(-.012)
        for x in (-.215, 0, .215): k.tahta(b - a + .03, .21, .035, (cx + x, y, m), roty(PI / 2) @ rotz(-.012), 'kereste', yosun=.55, egri=.6)
        for s in (-1, 1):
            for j in range(2): k.tahta(b - a + .03, .155, .03, (cx + s * .335, y + .07 + j * .155, m), roty(PI / 2) @ rotz(-.012) @ rotx(PI / 2), 'kereste', yosun=.6, egri=.8)
        for z in (a + .4, m, b - .4): [k.dikme(.44, .06, .06, (cx + s * .385, y - .10, z), yosun=.5) for s in (-1, 1)]; k.tahta(.86, .07, .035, (cx, y + .36, z), None, 'kereste', yosun=.4); k.tahta(.86, .07, .05, (cx, y - .05, z), None, 'kereste', yosun=.4)
        if i < n - 1:
            zb, g0, g1 = O['oluk'][i]
            for s, g in ((-1, g0), (1, g1)): k.arada((cx + s * .72, g - .45, b), (cx + s * .40, y - .06, b), .13, .13, yosun=.5, yukari=(0, 0, 1)); k.kaya(.22, (cx + s * .72, g + .02, b), (1.2, .6, 1), roty(R(0, 6)), yosun=.7)
            k.kiris(1.15, .12, .14, (cx, y - .10, b), yosun=.4); h = y - g0; k.arada((cx - .66, g0 + h * .12, b + .07), (cx + .48, g0 + h * .62, b + .07), .09, .05, yosun=.4, yukari=(0, 0, 1)); k.arada((cx + .62, g0 + h * .30, b - .07), (cx - .44, g0 + h * .85, b - .07), .09, .05, yosun=.4, yukari=(0, 0, 1)); [k.arada((cx + s * .42, y - .55, b), (cx + s * .40, y - .08, b + q * .62), .07, .07, yosun=.4) for s in (-1, 1) for q in (-1, 1)]
    # tahliye arkı
    k.dolgu(6.5, 0, 11.6, 0, -2.2, 2.17, 2.4, [], 'harc')
    for s in (-1, 1):
        for a, b in bol(4.3, 11.5, .5, .95): k.tas_blok(b - a - .015, .44, .32, ((a + b) / 2, .10, s * 1.15), roty(R(-.03, .03)), yosun=.8)
        for q in range(4):
            for a, b in bol(6.5, 11.6, .5, .9): k.tas_blok(b - a - .015, .27, .26, ((a + b) / 2, -.22 - q * .28, s * 1.24), roty(R(-.03, .03)), yosun=.8)
    for a, b in bol(-1.0, 1.0, .5, .8): [k.tas_blok(.30, .27, b - a - .015, (11.55, -.12 - q * .28, (a + b) / 2), yosun=.8) for q in range(4)]
    # savak kulesi
    sy = O['savak']; T = 4.5 - sy + .3
    with k.parca('savak', (4.75, sy, 24.6)):
        for a in ((-1.35, 1.35, 1.35, 1.35), (1.35, 1.35, 1.35, -1.35), (1.35, -1.35, -1.35, -1.35), (-1.35, -1.35, -1.35, 1.35)): k.tas_duvar(*a, -.55, T + .4, .30, (), ic=False, yosun=.8, kose=False, sira=(.24, .36), boy=(.4, .85))
        for x in (-1.35, 1.35):
            for z in (-1.35, 1.35): [k.tas_blok(.60 if i % 2 else .44, b - a - .014, .44 if i % 2 else .60, (x, (a + b) / 2, z), yosun=.7) for i, (a, b) in enumerate(bol(-.55, T - .15, .30, .42))]
        for a, b in bol(-1.55, 1.55, .5, .8):
            for c, e in bol(-1.55, 1.55, .5, .8): k.tas_blok(b - a - .012, .22, e - c - .012, ((a + b) / 2, T - .02, (c + e) / 2), yosun=.9)
        k.kutu(.04, .56, .56, (-1.545, 1.15, 0), None, 'pas', pah=.01); [k.civi((-1.57, 1.15 + y, z), (-1, 0, 0), .018) for y in (-.23, .23) for z in (-.23, .23)]; k.torna([(.075, 0), (.075, .03), (.035, .05), (.03, .09)], (-1.56, 1.15, 0), rotz(PI / 2), 'demir', n=16)
    with k.parca('vana', (4.75 - 1.46, sy + 1.15, 24.6)):
        k.hortum([(-.13, math.cos(a) * .20, math.sin(a) * .20) for a in np.linspace(0, TAU, 27)], .019, 'boya_k', n=9); [k.cubuk((-.13, math.cos(a) * .19, math.sin(a) * .19), (-.11, 0, 0), .013, 'boya_k', n=7) for a in np.arange(5) / 5 * TAU]; k.torna([(.05, -.02), (.05, .05), (.03, .07), (0, .07)], (-.09, 0, 0), rotz(PI / 2), 'demir', n=14); k.kutu(.05, .05, .05, (-.17, 0, 0), None, 'demir', pah=.004)
    return M
if __name__ == '__main__': kur().bitir()
