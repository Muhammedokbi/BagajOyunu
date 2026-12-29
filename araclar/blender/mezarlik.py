"""Eski mezarlık: yıkık çevre duvarı, demir kapı, dört çeşit mezar taşı, türbe. Ölçüler src/oyun/yer/mezarlik.js ile aynıdır."""
from esyalar import *
from sdf import *
O = json.loads((pathlib.Path(__file__).parent / 'olcu.json').read_text())['mezarlik']
def ovkutu(P, c, b, r): q = np.abs(P - np.asarray(c, np.float32)) - (np.asarray(b, np.float32) - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def mezartasi(M, ad, bicim, tohumu):
    """1.1 m boyunda taş; ön yüz z=+0.065'te düzdür (yazı oraya basılır), kenarları kırık"""
    def f(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; u = gur(P, 5.5, tohumu); v = gur(P, 17, tohumu + 3); g = ovkutu(P, (0, .38, 0), (.28, .62, .065), .014)
        if bicim == 0: d = np.minimum(g, np.maximum(np.hypot(x, y - .98) - .28, np.abs(z) - .065) if True else g); d = smax(d, np.abs(z) - .064, .006)
        elif bicim == 2: t = np.clip((y - .96) / .40, 0, 1); w = .28 * (1 - t) ** .62 * (1 + .30 * np.sin(t * PI) * (1 - t)); us = np.maximum(np.maximum(np.abs(x) - w, .90 - y), y - 1.36); d = smax(np.minimum(g, us), np.abs(z) - .064, .006)
        else:
            om = smax(np.maximum(np.abs(x) - np.interp(y, [.90, 1.0, 1.06], [.28, .22, .10]), np.maximum(.88 - y, y - 1.06)), np.abs(z) - .062, .008); d = np.minimum(g, om); boy = kapsul(P, (0, 1.0, 0), (0, 1.12, 0), .078, .070); d = smin(d, boy, .02)
            if bicim == 1: # kavuk: dilimli sarık
                q = P - np.array([0, 1.27, 0], np.float32); a = np.arctan2(q[:, 2], q[:, 0]); e = elips(P, (0, 1.25, 0), (.172, .125, .160)) - .007 * np.abs(np.sin(a * 5 + q[:, 1] * 16)); d = smin(d, e, .012); d = smin(d, elips(P, (0, 1.37, 0), (.088, .055, .085)), .012)
            else: d = smin(d, smax(np.hypot(x, z) - np.interp(y, [1.12, 1.34], [.122, .098]), np.abs(y - 1.23) - .11, .014), .008); d = smin(d, kapsul(P, (0, 1.34, 0), (.03, 1.37, 0), .013), .006)
        on = ss(.03, .06, z) * ss(.50, .56, y) * ss(.95, .90, y) * (np.abs(x) < .27) # yazının altı pürüzsüz
        cer = np.minimum(np.abs(np.abs(x) - .247), np.abs(y - .47)); oy = .004 * ss(.010, .003, cer) * ss(.045, .062, z) * (y > .462) * (y < 1.1 if bicim == 0 else y < 1.0); d = d + oy
        for i in range(5): c = np.array([(.28 if (i + int(tohumu)) % 2 else -.28) * (1 if i < 3 else .6), [.25, .62, .93, 1.0, .1][i] + .1 * math.sin(tohumu + i * 2.3), .05 * math.sin(tohumu * 3 + i)], np.float32); d = smax(d, -(np.linalg.norm(P - c, axis=1) - .030 - .020 * abs(math.sin(tohumu * 7 + i)) - u * .02), .008) # kırıklar
        return d + (u * .0035 + v * .0018) * (1 - on) - .0
    lo, hi = (-.33, -.26, -.20), (.33, 1.46, .20); V, T = yuzey(f, lo, hi, .0085, 1500); N = egim(f, V, .002); ag_ekle(M, V, N, T, 'mermer', ad, 1, .5, np.clip(.75 - V[:, 1] * .45, .12, .9))
def kur():
    tohum(61); M = Model('mezarlik', .04); k = Esya(M)
    for i in range(4): mezartasi(M, f'tas{i}', i, 3.1 + i * 1.7)
    with k.parca('mezar', (0, 0, 0)): # taş çerçeve, toprak tümsek, kuru otlar
        for s in (-1, 1):
            for a, b in bol(.12, 2.02, .42, .75): k.tas_blok(.11, R(.14, .20), b - a - .014, (s * .42, .05, (a + b) / 2), roty(R(-.03, .03)) @ rotz(R(-.10, .10)), 'mermer', yosun=.7)
        for a, b in bol(-.42, .42, .36, .5): k.tas_blok(b - a - .012, .20, .11, ((a + b) / 2, .05, 2.05), rotx(R(-.08, .08)), 'mermer', yosun=.7)
        with k.yerde((0, .0, 1.06)): k.tumsek(.40, .20, .92, tas=4)
        for i in range(26): x, z = R(-.36, .36), R(.2, 1.95); h = R(.10, .28); a = R(0, TAU); k.hortum([(x, .10, z), (x + math.cos(a) * h * .25, .12 + h * .6, z + math.sin(a) * h * .25), (x + math.cos(a) * h * .7, .11 + h * .85, z + math.sin(a) * h * .7)], .0028, 'ot', n=3, sivri=lambda t: 1 - .85 * t)
    # çevre duvarı
    for w in O['duvar']:
        ux, uz = math.cos(w['ry']), -math.sin(w['ry']); L = w['L']; y = min(w['y']) - .3; h = w['h'] + .3; x0, z0, x1, z1 = w['x'] - ux * L / 2, w['z'] - uz * L / 2, w['x'] + ux * L / 2, w['z'] + uz * L / 2; k.tas_duvar(x0, z0, x1, z1, y, h, .42, yosun=.6, kose=False, boy=(.36, .80), sira=(.22, .34))
        D = np.stack([(ux, 0, uz), (0, 1, 0), np.cross((ux, 0, uz), (0, 1, 0))], 1)
        for a, b in bol(-L / 2, L / 2, .42, .8):
            if R() < .82: m = (a + b) / 2; k.tas_blok(b - a - .012, R(.11, .19), R(.46, .54), (w['x'] + ux * m, y + h + R(.02, .06), w['z'] + uz * m), D @ rotz(R(-.05, .05)) @ rotx(R(-.05, .05)), yosun=.95)
        for i in range(int(R(0, 3.4))): t, e = R(-.5, .5) * L, R(.35, .8) * (1 if R() < .5 else -1); k.kaya(R(.10, .24), (w['x'] + ux * t - uz * e, max(w['y']) + .02, w['z'] + uz * t + ux * e), (1.2, .75, 1), roty(R(0, 6)), yosun=.8)
    for q, kp in enumerate(O['kapi']): # kapı ayakları
        for x, z, y, a in kp:
            with k.yerde((x, y, z), -a):
                for i in range(6): k.tas_blok(.56 - (i % 2) * .05, .33, .56 - ((i + 1) % 2) * .05, (0, -.10 + i * .335, 0), roty(R(-.03, .03)), yosun=.6)
                k.tas_blok(.70, .13, .70, (0, 1.795, 0), yosun=.8); k.torna([(.20, 1.86), (.16, 1.90), (.14, 1.95), (.21, 2.02), (.245, 2.12), (.22, 2.24), (.13, 2.32), (0, 2.345)], (0, 0, 0), None, 'tas', n=18, yosun=.6)
    with k.parca('demirkapi', (0, 0, 0)): # dövme demir kanat: menteşe x=0
        for i in range(9): x = .06 + i * .142; k.cubuk((x, .14, 0), (x, 1.52 + .10 * math.sin(i / 8 * PI), 0), .0105, 'pas', n=7); y = 1.52 + .10 * math.sin(i / 8 * PI); k.torna([(.0105, 0), (.020, .02), (.010, .035), (.022, .06), (.0, .13)], (x, y, 0), None, 'pas', n=6)
        for y in (.20, .78, 1.40): k.kutu(1.24, .034, .018, (.62, y, 0), None, 'pas', pah=.004)
        for i in range(4): k.hortum([(.13 + i * .284 + math.cos(t) * (.012 + t * .0088), 1.09 + math.sin(t) * (.012 + t * .0105) * 1.6, .004) for t in np.linspace(0, 11, 30)], .0062, 'pas', n=5)
        for y in (.30, 1.36): k.hortum([(-.10, y, 0), (-.02, y, 0), (.03, y, 0)], .016, 'pas', n=7)
        k.kutu(.10, .14, .035, (1.19, .84, 0), None, 'demir', pah=.006); caput(k, 1.10, 1.38, 0)
    # türbe
    tx = -9.4
    with k.yerde((tx, 0, 0)):
        W = 2.2; kw = dict(ic=False, yosun=.4, kose=False, sira=(.30, .36), boy=(.52, .86))
        k.tas_duvar(W - .15, W, W - .15, -W, -.3, 3.0, .30, [(1.62, 2.78, 0, 2.42), (.45, 1.05, 1.40, 2.20), (3.35, 3.95, 1.40, 2.20)], lento='tas', **kw); k.tas_duvar(-W, W - .15, W, W - .15, -.3, 3.0, .30, (), **kw); k.tas_duvar(W, -W + .15, -W, -W + .15, -.3, 3.0, .30, (), **kw); k.tas_duvar(-W + .15, -W, -W + .15, W, -.3, 3.0, .30, (), **kw)
        for x in (-W + .1, W - .1):
            for z in (-W + .1, W - .1): [k.tas_blok(.62 if i % 2 else .42, b - a - .010, .42 if i % 2 else .62, (x - math.copysign(.18 if i % 2 else .08, x), (a + b) / 2, z - math.copysign(.08 if i % 2 else .18, z)), 'mermer' if False else None, yosun=.35) for i, (a, b) in enumerate(bol(-.3, 2.66, .32, .40))]
        for y, h, e in ((2.70, .10, .10), (2.79, .08, .18), (2.86, .07, .26)): # saçak silmeleri
            for a in range(4):
                for p, q in bol(-W - e, W + e, .7, 1.1): k.tas_blok(q - p - .006, h, .34 + e, (0, 0, 0), None, 'mermer', yosun=.5, kir=.006) if False else (k.yerde((0, 0, 0), a * PI / 2).__enter__() and None if False else None)
        for y, h, e in ((2.70, .10, .10), (2.79, .08, .18), (2.86, .07, .26)):
            for a in range(4):
                with k.yerde((0, 0, 0), a * PI / 2): [k.tas_blok(q - p - .006, h, .40, ((p + q) / 2, y, W + e - .20), None, 'mermer', yosun=.55, kir=.006) for p, q in bol(-W - e, W + e, .7, 1.1)]
        k.kutu(W * 2 + .3, .05, W * 2 + .3, (0, 2.88, 0), None, 'mermer', pah=.01, yosun=.8)
        k.torna([(2.12, 2.88), (2.12, 3.10), (2.17, 3.12), (2.17, 3.18), (2.06, 3.20)], (0, 0, 0), rotx(0) @ roty(PI / 8), 'mermer', n=8, yosun=.5) if False else None
        for a in range(8): # sekizgen kasnak
            t = (a + .5) / 8 * TAU; r = 2.06
            with k.yerde((math.cos(t) * r * .966, 0, math.sin(t) * r * .966), -t + PI / 2): [k.tas_blok(1.62 / 2 - .008, .155, .22, ((j - .5) * .81, 2.98 + i * .16, 0), None, yosun=.4, kir=.008) for i in range(2) for j in range(2)]; k.tas_blok(1.72, .07, .30, (0, 3.21, .02), None, 'mermer', yosun=.5, kir=.006)
        n = 20; r = 1.98; Yk = lambda p: 3.22 + math.sin(p) * 1.42 # kurşun kaplı kubbe
        for i in range(n):
            a0, a1 = i / n * TAU, (i + 1) / n * TAU; k.yuzey(lambda u, v: (math.cos(a0 + (a1 - a0) * (1 - u)) * math.cos(v * PI / 2 * .985) * r, Yk(v * PI / 2) + .008 * mn.noise((u * 3 + i, v * 6, 1)), math.sin(a0 + (a1 - a0) * (1 - u)) * math.cos(v * PI / 2 * .985) * r), 4, 12, 'kursun', ton=R(.2, .8), yosun=.3); k.hortum([(math.cos(a0) * math.cos(p) * (r + .012), Yk(p) + .012 * math.sin(p), math.sin(a0) * math.cos(p) * (r + .012)) for p in np.linspace(0, PI / 2 * .97, 14)], .020, 'kursun', n=6)
        k.torna([(.17, 4.60), (.13, 4.68), (.05, 4.72), (.042, 4.78), (.10, 4.84), (.12, 4.90), (.10, 4.96), (.035, 5.00), (.03, 5.05), (.065, 5.09), (.07, 5.13), (.055, 5.17), (.018, 5.20), (.014, 5.30)], (0, 0, 0), None, 'pirinc', n=18); k.hortum([(math.sin(t) * .115, 5.42 - math.cos(t) * .115, 0) for t in np.linspace(-2.55, 2.55, 26)], .017, 'pirinc', n=7, sivri=lambda t: .18 + .82 * math.sin(t * PI) ** .7)
        # taç kapı: sivri kemer, silmeler, ahşap kanat
        x = W + .0
        def kemer(w, h0, ys, n=16): R0 = w * 1.18; c = R0 - w; T = math.acos(c / R0); L = [(-w, h0), (-w, ys)] + [(c - R0 * math.cos(t), ys + R0 * math.sin(t)) for t in np.linspace(0, T, n)[1:]]; return L + [(-p, q) for p, q in L[:-1][::-1]]
        for w, r_, dx in ((.60, .055, .02), (.72, .050, .045), (.82, .042, .02)): k.hortum([(x + dx, q, p) for p, q in kemer(w, -.10, 1.52)], r_, 'mermer', n=9, ton=.6, yosun=.3)
        K = kemer(.58, -.05, 1.52); V = [(x - .16, q, p) for p, q in K]; k.M.ekle(V, [tuple(range(len(V)))], [(p * 1.0, q * 1.0) for p, q in K], 'karanlik')
        for i in range(6): z0, z1 = -.57 + i * .19, -.57 + (i + 1) * .19; m = (z0 + z1) / 2; h = min(np.interp(abs(m), [p for p, q in K[17:32][::1]] if False else [0, .20, .40, .52, .58], [2.10, 2.02, 1.86, 1.70, 1.52]), 2.08); k.tahta(h + .02, .186, .05, (x - .11, h / 2 - .02, m), np.stack([(0, 1, 0), (1, 0, 0), np.cross((0, 1, 0), (1, 0, 0))], 1), 'kereste2', yosun=.25)
        for y in (.32, .92, 1.50): k.kutu(.014, .07, 1.10, (x - .078, y, 0), None, 'pas', pah=.003); [k.civi((x - .068, y, z), (1, 0, 0), .018) for z in np.linspace(-.48, .48, 7)]
        k.hortum([(x - .05, .98 - math.cos(a) * .075, .16 + math.sin(a) * .075) for a in np.linspace(0, TAU, 19)], .010, 'pas', n=6); k.torna([(.05, 0), (.045, .02), (0, .03)], (x - .072, 1.055, .16), rotz(-PI / 2), 'pas', n=12)
        k.kutu(.05, .34, .82, (x + .02, 2.46, 0), None, 'mermer', pah=.012, yosun=.2); [k.kutu(.006, .012, R(.4, .68), (x + .047, 2.56 - i * .06, R(-.03, .03)), None, 'karanlik', pah=.001) for i in range(4)] # kitabe
        for i, (e, h) in enumerate(((.55, .16), (.95, .08))): [k.tas_blok(.42, h, b - a - .012, (x + .20 + i * .36, h / 2 - .05, (a + b) / 2), yosun=.6) for a, b in bol(-e - .3, e + .3, .45, .8)]
        # pencereler: taş söve, demir lokma parmaklık, bağlanmış çaputlar, içerlek karanlık
        for z in (-1.45, 1.45):
            for h, w, y, dz in ((.14, .86, 1.04, 0), (.12, .86, 1.96, 0)): k.tas_blok(.16, h, w, (x + .03, y, z), None, 'mermer', yosun=.3, kir=.006)
            for s in (-1, 1): k.tas_blok(.14, .84, .12, (x + .025, 1.50, z + s * .36), None, 'mermer', yosun=.3, kir=.006)
            k.M.ekle([(x - .20, 1.05, z + .34), (x - .20, 1.05, z - .34), (x - .20, 1.95, z - .34), (x - .20, 1.95, z + .34)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'karanlik')
            [k.cubuk((x + .01, 1.10, z + q), (x + .01, 1.92, z + q), .011, 'pas', n=7) for q in (-.20, -.067, .067, .20)]; [k.cubuk((x + .01, y, z - .31), (x + .01, y, z + .31), .011, 'pas', n=7) for y in (1.26, 1.50, 1.74)]; [k.kaya(.021, (x + .01, y, z + q), mat='pas', bol=1, pur=.05, yosun=0) for q in (-.20, -.067, .067, .20) for y in (1.26, 1.50, 1.74)]
        for z, y in ((-1.52, 1.50), (-1.38, 1.26), (-1.65, 1.74), (1.25, 1.50), (1.65, 1.74), (1.52, 1.74)):
            with k.yerde((x + .02, 0, z), PI / 2): caput(k, 0, y, 0)
        with k.yerde((x + .08, 1.112, 1.45)): k.torna([(0, 0), (.045, 0), (.050, .008), (.022, .020), (.018, .040), (.055, .062), (.074, .085), (.076, .10), (.070, .10), (.052, .072), (0, .062)], (0, 0, 0), None, 'pirinc', n=20); k.torna([(0, .088), (.071, .088)], (0, 0, 0), None, 'cam', n=18) # kandil
    # saplı kürek, taze tümsek
    with k.yerde((4.42, -.02, 5.6), 0, rotz(.30)): k.kurek()
    with k.yerde((5.1, .02, 5.9)): k.tumsek(.92, .26, .66)
    return M
def caput(k, x, y, z):
    """Dilek çaputu: demire düğümlenmiş kumaş parçası"""
    m = ('bez2', 'boya_k2', 'cuval')[int(R(0, 3))]; q = R(0, 9); k.minder(.035, .035, .035, (x, y, z), None, m, (.9, .9, .9), .004, (10, 6), 0, None, False)
    for s in (-1, 1): L = R(.12, .26); k.yuzey(lambda u, v: (x + s * (.008 + v * L * .28) + (u - .5) * .028, y - v * L, z + .014 + .014 * math.sin(v * 9 + q + u * 2) * v), 2, 7, m, kal=.0)
if __name__ == '__main__': kur().bitir()
