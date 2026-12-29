"""Zindan parçaları: labirent oyunda tohumdan kurulduğu için burada tek tek modüller vardır (kemer, sütun, lahit, raf, kafatası, kapılar, kuyu...). Yerleri src/oyun/dehliz.js'te."""
from esyalar import *
from sdf import *
B, T = 2.4, 2.5
def tambur(k, r, y0, y1, n=18, mat='tas', yosun=.25, ad=.42):
    """Üst üste taş tamburlardan gövde"""
    m = max(1, round((y1 - y0) / ad))
    for i in range(m): a, b = y0 + (y1 - y0) * i / m, y0 + (y1 - y0) * (i + 1) / m; e = R(-.012, .012); q = R(0, 9); k.torna([(0, a + .004), (r - .014, a + .004), (r + e, a + .022), (r + e, b - .022), (r - .014, b - .004), (0, b - .004)], (R(-.006, .006), 0, R(-.006, .006)), roty(R(0, 6)), mat, n=n, ovl=lambda t: 1 + .014 * mn.noise((math.cos(t) * 2 + q, math.sin(t) * 2, i)), yosun=yosun * (1.6 - 1.2 * i / m))
def _ayak(k, x, bas):
    with k.yerde((x, 0, 0)): tambur(k, .205, .22, bas - .10)
def kaburga(k, bas):
    """x boyunca açılan kemer: iki yanda ayak, kesme taş kemer"""
    h = B / 2 - .09
    for s in (-1, 1): k.tas_blok(.60, .16, .60, (s * h, .06, 0), roty(R(-.04, .04)), yosun=.5); k.torna([(.29, .13), (.29, .17), (.25, .22), (.215, .24)], (s * h, 0, 0), None, 'tas', n=18, yosun=.4); _ayak(k, s * h, bas); k.torna([(.205, bas - .11), (.235, bas - .06), (.29, bas), (.30, bas + .02)], (s * h, 0, 0), None, 'tas', n=18) ; k.tas_blok(.58, .13, .50, (s * h, bas + .075, 0), None, yosun=.15)
    n = 13
    for i in range(n):
        a = PI * (i + .5) / n; r = h; x, y = -math.cos(a) * r, bas + .10 + math.sin(a) * r * .80; tx, ty = math.sin(a) * r, math.cos(a) * r * .80; L = math.hypot(tx, ty) * PI / n * 1.02; k.tas_blok(L - .012, .36 + (.05 if i == n // 2 else 0), .42 + (.05 if i == n // 2 else 0), (x, y, 0), rotz(math.atan2(ty, tx)), yosun=.2)
def kafatasi(M):
    """Alt çeneli kafatası, yüzü +z'ye. Göz ve burun oyuk, dişler belli"""
    def f(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); Q = np.stack([ax, y, z], 1); d = elips(P, (0, .022, -.018), (.071, .072, .090)); d = smin(d, elips(P, (0, -.012, .040), (.052, .058, .046)), .020); d = smin(d, kapsul(Q, (.046, -.022, .050), (.066, -.016, .008), .0095, .008), .010) # elmacık
        d = smin(d, kapsul(Q, (0, .018, .076), (.044, .016, .060), .0085, .008), .012); d = smax(d, -elips(Q, (.0285, -.002, .082), (.0185, .0165, .030)), .006); d = smax(d, -smin(elips(Q, (.0045, -.030, .092), (.0070, .013, .020)), elips(P, (0, -.022, .092), (.006, .008, .018)), .003), .003); d = smax(d, -elips(Q, (.062, -.034, .020), (.018, .026, .030)), .010)
        dis = smax(np.maximum(np.abs(y + .060) - .013, np.hypot(x, (z - .036) * .92) - .046), -(np.hypot(x, (z - .036) * .92) - .033), .003); dis = dis + .0022 * np.abs(np.sin(np.arctan2(x, z - .036) * 9)) ** .5; dis = np.where(z > .030, dis, .05); d = smin(d, dis, .006)
        cene = smax(np.maximum(np.abs(y + .088) - .014, np.hypot(x, (z - .030) * .90) - .050), -(np.hypot(x, (z - .028) * .90) - .036), .005); cene = np.where(z > .0, cene, .05); cene = smin(cene, kapsul(Q, (.047, -.088, .012), (.052, -.038, -.010), .0095, .0085), .008); d = np.minimum(d, cene); return d + gur(P, 34, 2) * .0011
    V, T_ = yuzey(f, (-.09, -.115, -.12), (.09, .105, .105), .0042, 620); N = egim(f, V, .0012); y = V[:, 1]; ag_ekle(M, V, N, T_, 'kemik', 'kafatasi', 1, .5)
def kemik(k, L, r):
    k.hortum([(-L / 2, .0, 0), (-L * .36, .004, 0), (0, .010, .002), (L * .36, .004, 0), (L / 2, 0, 0)], r, 'kemik', n=7, sivri=lambda t: 1 + .9 * abs(t * 2 - 1) ** 7)
    for s in (-1, 1): [k.kaya(r * 1.35, (s * L / 2, .002, z * r * .8), (1.1, 1, 1), mat='kemik', bol=1, pur=.08, yosun=0) for z in (-1, 1)]
def kur():
    tohum(27); M = Model('zindan', 0); k = Esya(M)
    with k.parca('kaburga', (0, 0, 0)): kaburga(k, 1.52)
    with k.parca('kaburga2', (0, 0, 0)): kaburga(k, 2.22)
    with k.parca('sutun', (0, 0, 0)): k.tas_blok(.74, .22, .74, (0, .06, 0), yosun=.8); tambur(k, .255, .16, T - .30, yosun=.6); k.torna([(.25, T - .32), (.28, T - .26), (.36, T - .16), (.37, T - .14)], (0, 0, 0), None, 'tas', n=18); k.tas_blok(.80, .18, .80, (0, T - .06, 0), yosun=.1)
    with k.parca('sutun2', (0, 0, 0)): k.tas_blok(1.02, .24, 1.02, (0, .08, 0), yosun=.4); k.torna([(.48, .18), (.48, .24), (.41, .32), (.39, .34)], (0, 0, 0), None, 'tas', n=22, yosun=.3); tambur(k, .385, .33, 3.22, 22); k.torna([(.38, 3.20), (.42, 3.27), (.54, 3.42), (.55, 3.46)], (0, 0, 0), None, 'tas', n=22); k.tas_blok(1.14, .30, 1.14, (0, 3.60, 0), yosun=.05); [k.hortum([(math.cos(a) * .392, y + .01 * math.sin(a * 3), math.sin(a) * .392) for a in np.linspace(0, TAU, 25)], .011, 'pas', n=6) for y in (1.55, 1.60)]; k.hortum([(.39, 1.57, 0), (.45, 1.55, 0), (.46, 1.50, 0), (.42, 1.47, 0), (.39, 1.50, 0)], .012, 'pas', n=6); k.zincir([(.44, 1.48, 0), (.45, 1.1, .02), (.46, .72, 0), (.52, .60, .04)], .0065, .062)
    with k.parca('oyma', (0, 0, 0)): # işaretin taş çerçevesi: levha z=0'da, duvar -z'de, 0.72 x 0.9, ortası y=1.42
        for s in (-1, 1): [k.tas_blok(.15, .305, .20, (s * .445, 1.02 + i * .31, -.05), None, yosun=.3) for i in range(3)]
        for i in range(5): a = PI * (.18 + .64 * (i + .5) / 5); k.tas_blok(.235, .17, .22, (-math.cos(a) * .50, 1.66 + math.sin(a) * .34, -.045), rotz(PI / 2 - a) if False else rotz(-(PI / 2 - a) * -1) @ np.eye(3), yosun=.3)
        k.tas_blok(1.12, .10, .34, (0, .905, .04), None, yosun=.25); [k.tas_blok(.16, .24, .20, (s * .36, .75, -.02), None, yosun=.3) for s in (-1, 1)]; k.yuzey(lambda u, v: ((u - .5) * .95 * (1 - .1 * v), .957 + .006 * mn.noise((u * 7, v * 5, 2)), .19 - v * .14), 12, 4, 'mum', ton=.5)
    with k.parca('mum', (0, 0, 0)): # 0.16 m mum, eriyip akmış
        k.torna([(0, .002), (.052, .002), (.046, .010), (.030, .016), (.027, .03), (.025, .10), (.026, .148), (.023, .158), (.014, .153), (0, .150)], (0, 0, 0), None, 'mum', n=14, ovl=lambda a: 1 + .10 * math.sin(a * 3 + 1) + .05 * math.sin(a * 7)); [k.hortum([(math.cos(a) * .026, .150, math.sin(a) * .026), (math.cos(a) * .029, .11, math.sin(a) * .029), (math.cos(a) * .028, h, math.sin(a) * .028)], .0052, 'mum', n=5, sivri=lambda t: .8 + .7 * t) for a, h in ((.3, .05), (1.9, .075), (3.6, .03), (5.0, .085))]; k.cubuk((0, .148, 0), (.002, .168, 0), .0016, 'komur', n=4)
    with k.parca('merdiven', (0, 0, 0)): # duvara kenetli demir merdiven, 3.4 m; dikmeler z=±0.22
        for s in (-1, 1): k.kutu(.045, 3.4, .014, (0, 1.6, s * .22), None, 'pas', pah=.003); [k.hortum([(0, y, s * .22), (-.10, y, s * .23), (-.42, y - .02, s * .24)], .011, 'pas', n=6) for y in (.7, 1.7, 2.7)]
        for i in range(10): k.cubuk((0, .25 + i * .32, -.225), (0, .25 + i * .32, .225), .0125, 'pas', n=8)
    with k.parca('kandil', (0, 0, 0)): # duvar kandili: alev (0,1.64,0), duvar -z'de
        k.kutu(.10, .26, .025, (0, 1.72, -.235), None, 'pas', pah=.006); [k.civi((0, 1.72 + d, -.222), (0, 0, 1), .012) for d in (-.10, .10)]; k.hortum([(0, 1.80, -.30), (0, 1.82, -.18), (0, 1.80, -.06), (0, 1.745, -.03)], .010, 'pas', n=7); k.hortum([(0, 1.64, -.32), (0, 1.60, -.16), (0, 1.585, -.03)], .009, 'pas', n=7); [k.hortum([(0, 1.75, -.03), (math.cos(a) * .030, 1.70, math.sin(a) * .030 - .012), (math.cos(a) * .056, 1.642, math.sin(a) * .056)], .0028, 'demir', n=4) for a in (.5, 2.6, 4.7)]; k.torna([(0, 1.572), (.018, 1.574), (.040, 1.590), (.060, 1.618), (.066, 1.640), (.062, 1.642), (.054, 1.622), (.030, 1.606), (0, 1.602)], (0, 0, 0), None, 'pas', n=20); k.torna([(0, 1.628), (.056, 1.628)], (0, 0, 0), None, 'cam', n=18); k.hortum([(.045, 1.632, 0), (.066, 1.646, 0), (.082, 1.640, 0)], .010, 'pas', n=6)
        k.yuzey(lambda u, v: ((u - .5) * .30 * (1 - .45 * v), 1.86 + v * .75, -.150 + .02 * math.sin(u * PI)), 4, 5, 'is', ton=.5) if False else None
    with k.parca('kandil_asma', (0, 0, 0)): # tavandan zincirle asılı; alev (0,0,0)'da
        k.torna([(0, -.075), (.02, -.073), (.055, -.052), (.080, -.018), (.086, .004), (.081, .006), (.072, -.016), (.04, -.036), (0, -.040)], (0, 0, 0), None, 'pas', n=22); k.torna([(0, -.012), (.073, -.012)], (0, 0, 0), None, 'cam', n=20); [k.zincir([(math.cos(a) * .082, .004, math.sin(a) * .082), (math.cos(a) * .035, .26, math.sin(a) * .035), (0, .36, 0)], .0026, .030) for a in (.3, 2.4, 4.5)]; k.hortum([(math.sin(t) * .022, .378 - math.cos(t) * .022, 0) for t in np.linspace(0, TAU, 13)], .0042, 'pas', n=6); k.zincir([(0, .39, 0), (0, 1.7, 0)], .0034, .040)
    with k.parca('sarkit', (0, 0, 0)): # tavandan sarkan kireç; ucu (0,0,0)
        k.torna([(0, 0), (.010, .03), (.022, .12), (.040, .24), (.075, .34), (.13, .40)], (0, 0, 0), None, 'mermer', n=10, ovl=lambda a: 1 + .14 * math.sin(a * 3), yosun=.3); [k.torna([(0, .14 + i * .05), (.012, .20 + i * .05), (.030, .33), (.05, .40)], (math.cos(i * 2.2) * .10, 0, math.sin(i * 2.2) * .10), None, 'mermer', n=8, yosun=.3) for i in range(3)]
    with k.parca('raf', (0, 0, 0)): # kemik rafı: sırtı -x'te, z boyunca B
        for kt in range(3):
            for a, b in bol(-B / 2, B / 2, .7, 1.1): k.tas_blok(.44, .075, b - a - .008, (0, .22 + kt * .52, (a + b) / 2), roty(R(-.01, .01)), yosun=.2, kir=.008)
            for z in (-B / 2 + .10, 0, B / 2 - .10): k.tas_blok(.36, .42 if kt else .17, .13, (-.02, (.22 + kt * .52 - .26) if kt else .09, z), None, yosun=.25)
            for i in range(5): z = R(-1.05, 1.05); (k.yerde((R(-.05, .1), .275 + kt * .52, z), R(0, 6)).__enter__() and None) if False else None
        for z in (-B / 2 + .10, 0, B / 2 - .10): k.tas_blok(.36, .40, .13, (-.02, 1.50, z), None, yosun=.1)
        k.tas_blok(.46, .11, B - .02, (0, 1.75, 0), None, yosun=.1)
    kafatasi(M)
    for i, (L, r) in enumerate(((.38, .0155), (.25, .011), (.17, .009))):
        with k.parca(f'kemik{i}', (0, 0, 0)): kemik(k, L, r)
    for i in range(3):
        with k.parca(f'kaya{i}', (0, 0, 0)): k.kaya(1.0, (0, 0, 0), (1.2, .75, 1), bol=2, yosun=.35, ton=.3 + i * .2)
    with k.parca('lahit', (0, 0, 0)): # 2.0 x 0.8, uzun ekseni x; kapağı +x'e kaymış, ağzı -x'te açık
        k.tas_blok(2.12, .13, .92, (0, .05, 0), None, yosun=.5); k.kutu(1.86, .03, .66, (0, .13, 0), None, 'tas', pah=.004)
        for s in (-1, 1): k.tas_blok(2.0, .66, .115, (0, .44, s * .345), None, 'mermer', yosun=.35, kir=.012); k.tas_blok(.115, .66, .60, (s * .943, .44, 0), None, 'mermer', yosun=.35, kir=.012); k.kutu(2.04, .055, .15, (0, .755, s * .345), None, 'mermer', pah=.018, yosun=.3); k.kutu(.15, .055, .62, (s * .943, .755, 0), None, 'mermer', pah=.018, yosun=.3); [k.torna([(.0, 0), (.115, 0), (.120, .012), (.095, .018), (.09, .010), (.030, .012), (.028, .022), (0, .024)], (x, .44, s * .400), rotx(s * PI / 2), 'mermer', n=20, yosun=.2) for x in (-.62, 0, .62)]; [k.kutu(.045, .50, .03, (x, .44, s * .405), None, 'mermer', pah=.01, yosun=.2) for x in (-.93, -.31, .31, .93)]
        with k.yerde((.50, .80, -.06), .12): V = [(-.66, 0, -.46), (.66, 0, -.46), (.66, 0, .46), (-.66, 0, .46), (-.62, .07, -.42), (.62, .07, -.42), (.62, .07, .42), (-.62, .07, .42), (-.50, .17, -.07), (.50, .17, -.07), (.50, .17, .07), (-.50, .17, .07)]; F = [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (4, 8, 9, 5), (5, 9, 10, 6), (6, 10, 11, 7), (7, 11, 8, 4), (8, 11, 10, 9)]; k.M.ekle(V, F, [(v[0] + v[1], v[2] + v[1]) for v in V], 'mermer', duz=True, ton=.6, yosun=.4); k.kutu(.94, .02, .05, (0, .176, 0), None, 'mermer', pah=.006)
        with k.yerde((-1.18, .05, .30), .6, rotz(.0)): k.tas_blok(.34, .10, .42, (0, .02, 0), roty(.4) @ rotz(.25), 'mermer', yosun=.3)
    with k.parca('parmaklik', (0, 0, 0)): # z boyunca iner kalkar demir kafes
        for i in range(9): z = (i - 4) * .27; k.kutu(.038, T - .08, .038, (0, T / 2 + .02, z), roty(PI / 4), 'pas', pah=.006); k.torna([(.030, .06), (0, -.03)], (0, .0, z), None, 'pas', n=4)
        for y in (.40, 1.05, 1.70, 2.30): k.kutu(.022, .07, B - .06, (.030, y, 0), None, 'demir', pah=.004); k.kutu(.022, .07, B - .06, (-.030, y, 0), None, 'demir', pah=.004); [k.civi((s * .044, y, (i - 4) * .27), (s, 0, 0), .014) for i in range(9) for s in (-1, 1)]
    with k.parca('taskapi', (0, 0, 0)): # sembollü taş kapı: 0.5 x 2.5 x 2.4, ön yüz -x'te
        for i, (a, b) in enumerate(((0, .92), (.94, 1.78), (1.80, T))):
            for c, e in bol(-B / 2, B / 2, .7, 1.3) if i != 1 else [(-B / 2, B / 2)]: k.tas_blok(.50, b - a - .008, e - c - .008, (0, (a + b) / 2, (c + e) / 2), None, yosun=.25, kir=.010)
        for z in (-1.5, -.5, .5, 1.5): [k.kutu(.09, h, w, (-.275, 1.35 + y, z * .46 + zz), None, 'tas', pah=.015, yosun=.2) for h, w, y, zz in ((.05, .46, .205, 0), (.05, .46, -.205, 0), (.36, .045, 0, .205), (.36, .045, 0, -.205))]
        for y in (.46, 2.12): k.kutu(.03, .11, B - .06, (-.262, y, 0), None, 'pas', pah=.006); [k.torna([(.030, 0), (.026, .014), (0, .022)], (-.277, y, z), rotz(PI / 2), 'demir', n=10) for z in np.linspace(-1.05, 1.05, 8)]
    with k.parca('cark', (0, 0, 0)): k.hortum([(math.cos(a) * .27, math.sin(a) * .27, 0) for a in np.linspace(0, TAU, 33)], .024, 'pas', n=9); [k.cubuk((0, 0, 0), (math.cos(a) * .262, math.sin(a) * .262, 0), .016, 'pas', n=8) for a in np.arange(6) / 6 * TAU]; k.torna([(0, -.05), (.055, -.05), (.06, -.03), (.06, .04), (.04, .06), (0, .06)], (0, 0, 0), rotx(PI / 2), 'demir', n=16); [k.torna([(.018, .02), (.022, .03), (.020, .11), (0, .12)], (math.cos(a) * .27, math.sin(a) * .27, 0), rotx(PI / 2) @ rotx(PI), 'demir', n=9) for a in (.0, PI)]
    with k.parca('cark_ayak', (0, 0, 0)): [k.tas_blok(.66 - i * .03, .33, .56 - i * .03, (0, .15 + i * .32, 0), roty(R(-.02, .02)), yosun=.8 - i * .2) for i in range(3)]; k.kutu(.36, .36, .10, (0, 1.10, -.12), None, 'demir', pah=.02); k.cubuk((0, 1.12, -.10), (0, 1.12, -.34), .030, 'demir', n=12); k.zincir([(.16, 1.25, -.10), (.19, 1.8, 0), (.20, 2.5, .05)], .010, .10); k.zincir([(-.16, 1.25, -.10), (-.19, 1.8, 0), (-.20, 2.5, .05)], .010, .10); [k.torna([(.05, -.02), (.09, -.02), (.09, .02), (.05, .02)], (s * .16, 1.25, -.10), rotx(PI / 2), 'pas', n=16) for s in (-1, 1)]
    with k.parca('yatak', (0, 0, 0)): # taş yatak: 1.1 x 0.78 x 2.3, üstünde mermer tabla
        for i in range(2):
            for a, b in bol(-1.15, 1.15, .5, .85): [k.tas_blok(.55, .375, b - a - .010, (s * .275, .19 + i * .385, (a + b) / 2), None, yosun=.25) for s in (-1, 1)]
        k.tas_blok(1.26, .13, 2.46, (0, .815, 0), None, 'mermer', yosun=.1, kir=.012); k.kutu(1.20, .04, 2.40, (0, .745, 0), None, 'mermer', pah=.015)
        for x, z in ((-.62, -.78), (.62, -.38), (-.62, .12), (.62, .44)): s = math.copysign(1, x); k.torna([(.052, 0), (.055, .012), (0, .022)], (s * .60, .58, z), rotz(-s * PI / 2), 'demir', n=12); k.hortum([(s * .64, .58 - .062 + math.cos(a) * .062, z + math.sin(a) * .062) for a in np.linspace(0, TAU, 19)], .010, 'pas', n=7); k.zincir([(s * .645, .48, z), (s * .67, .28, z + .02), (s * .72, .05, z + .05), (s * .80, .025, z + .12)], .006, .058)
        for i in range(12): a = R(0, TAU); q = R(.2, 1.0); k.yuzey(lambda u, v: (math.cos(u * TAU) * v * .10 * q * (1 + .3 * math.sin(u * 20 + a)) + math.cos(a) * .40 * q, .9125, math.sin(u * TAU) * v * .16 * q + math.sin(a) * .95 * q), 12, 2, 'kan', ton=.4) if False else None
    # çıkış: beş basamak, taş çerçeve, duvarın arkasında yukarı dönen merdiven kuyusu. Kapanan taş ayrı
    with k.parca('cikis', (0, 0, 0)): # başlangıç: hücre ortası X(21), Z(11)-0.2; duvar +x'te 1.2'de
        for i in range(12):
            y1 = .2 * (i + 1); x = .15 + i * .30
            for a, b in bol(-.76, .76, .5, .85): k.tas_blok(.36, .22 if i > 4 else y1 + .04, b - a - .010, (x, (y1 - .11) if i > 4 else y1 / 2 - .02, (a + b) / 2), None, yosun=.35, kir=.010)
        for s in (-1, 1):
            for i in range(6): k.tas_blok(.42, .30, .26, (1.12 + (.03 if i % 2 else 0), .98 + i * .30, s * .82), roty(R(-.03, .03)), yosun=.35)
            for i in range(9):
                for a, b in bol(1.30, 3.9, .4, .7): (k.tas_blok(b - a - .010, .33, .24, ((a + b) / 2, .95 + i * .335, s * .86), None, yosun=.3) if .95 + i * .335 > ((a + b) / 2) / .30 * .2 - .35 else None)
        for i in range(7): a = PI * (.10 + .80 * i / 6); k.tas_blok(.34, .26, .44, (1.12, 2.72 + math.sin(a) * .22 - .06, -math.cos(a) * .72), roty(PI / 2) @ rotz(-(PI / 2 - a) * .5), yosun=.3)
        for i in range(8): k.tas_blok(.44, .22, 1.60, (1.48 + i * .36, 2.92 + i * .24, 0), rotz(.58), yosun=.3)
        for i in range(8): x = R(1.5, 3.4); z = R(-.6, .6); y = 2.75 + (x - 1.48) / .36 * .24; k.hortum([(x, y, z), (x + R(-.1, .1), y - .25, z + R(-.1, .1)), (x + R(-.15, .15), y - R(.4, .8), z + R(-.12, .12))], R(.008, .02), 'kabuk', n=5, sivri=lambda t: 1 - .8 * t)
        k.M.ekle([(3.75, 2.2, .75), (3.75, 2.2, -.75), (3.75, 4.6, -.75), (3.75, 4.6, .75)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'gece')
    with k.parca('cikis_tas', (0, 0, 0)): # 0.22 x 1.9 x 1.6
        k.tas_blok(.22, 1.86, 1.56, (0, 0, 0), None, yosun=.45, kir=.016); k.torna([(.40, 0), (.42, .02), (.36, .03), (.34, .015)], (-.108, .1, 0), rotz(PI / 2), 'tas', n=30, yosun=.3); [k.kutu(.025, .05, .60, (-.112, .1, 0), rotx(i * PI / 4), 'tas', pah=.008) for i in range(4)]
    # iniş kuyusu: 1.2 x 1.2, 8.4 m derin
    KH = 8.4
    with k.parca('kuyu', (0, 0, 0)):
        for a in range(4):
            with k.yerde((0, 0, 0), a * PI / 2):
                for i, (y0, y1) in enumerate(bol(0, KH, .24, .36)): [k.tas_blok(q - p - .012, y1 - y0 - .012, .34, ((p + q) / 2, (y0 + y1) / 2, -.77 + R(-.02, .03)), roty(R(-.03, .03)), yosun=.25 + .5 * (y0 / KH)) for p, q in bol(-.80, .80, .34, .62)]
        for s in (-1, 1): k.kutu(.045, KH + .3, .014, (-.50, KH / 2 + .15, s * .21), None, 'pas', pah=.003); [k.hortum([(-.50, y, s * .21), (-.66, y, s * .22)], .011, 'pas', n=6) for y in np.arange(.8, KH, 1.3)]
        for i in range(28): k.cubuk((-.50, .25 + i * .3, -.215), (-.50, .25 + i * .3, .215), .0130, 'pas', n=8)
        for i in range(22): # ağızdan sarkan kökler
            a = R(0, TAU); x, z = math.cos(a) * .58, math.sin(a) * .58; y = KH - R(-.1, 1.2); L = R(.35, 1.3); k.hortum([(x * 1.1, y, z * 1.1), (x * .92 + R(-.05, .05), y - L * .4, z * .92), (x * .85 + R(-.1, .1), y - L, z * .85 + R(-.1, .1))], R(.006, .020), 'kabuk', n=5, sivri=lambda t: 1 - .8 * t)
        for x, z, w, d_ in ((0, -1.36, 3.4, 1.3), (0, 1.36, 3.4, 1.3), (-1.3, 0, 1.2, 1.5), (1.3, 0, 1.2, 1.5)): k.yuzey(lambda u, v: (x + (u - .5) * w, KH + .36 + .10 * mn.noise((u * 5 + x, v * 4 + z, 1)) - .06 * abs(u - .5), z + (.5 - v) * d_), 14, 8, 'toprak', ton=.3, yosun=.3, kal=.4)
        for i in range(16): a = i / 16 * TAU; k.kaya(R(.10, .20), (math.cos(a) * .92, KH + .34, math.sin(a) * .92), (1.2, .7, 1), roty(R(0, 6)), yosun=.5)
    with k.parca('kuyu_kapak', (0, 0, 0)): k.tas_blok(1.62, .20, 1.62, (0, 0, 0), None, yosun=.4, kir=.018); [k.kutu(.10, .03, 1.5, (x, -.105, 0), None, 'pas', pah=.006) for x in (-.45, .45)]
    with k.parca('kup', (0, 0, 0)): k.torna([(0, 0), (.10, .0), (.13, .02), (.22, .18), (.25, .34), (.22, .50), (.13, .60), (.10, .64), (.12, .69), (.135, .71), (.115, .715), (.085, .65), (.12, .58), (.2, .45)], (0, 0, 0), None, 'kiremit', n=22, yosun=.5); [k.hortum([(s * .11, .655, 0), (s * .20, .63, 0), (s * .225, .54, 0), (s * .20, .48, 0)], .016, 'kiremit', n=7) for s in (-1, 1)]
    with k.parca('kup_kirik', (0, 0, 0)): k.torna([(0, 0), (.10, 0), (.13, .02), (.22, .18), (.245, .30), (.235, .30), (.21, .18), (.12, .03), (0, .015)], (0, 0, 0), None, 'kiremit', n=20, yosun=.5, ovl=lambda a: 1); [k.yuzey(lambda u, v: (.38 * math.cos(i * 1.7) + (u - .5) * .16, .02 + .03 * math.sin(u * PI), .34 * math.sin(i * 1.7) + (v - .5) * .13), 3, 3, 'kiremit', kal=.012, don=roty(0)) for i in range(5)]
    return M
if __name__ == '__main__': kur().bitir(zemin=False)
