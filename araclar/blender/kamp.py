"""Definecilerin kampı: iki çadır, tente altında masa, ateş yeri, kazı çukurları. Ölçüler src/oyun/yer/kamp.js ile aynıdır."""
from esyalar import *
def cadir(k, h, w=2.3, d=2.8, yirtik=False):
    """Mahya z boyunca, ağzı +z'de. Bez iplerle gergin, dikişleri ve kırışıkları belli"""
    q = R(0, 99)
    for s in (1, -1):
        def f(u, v): # u: mahyadan ete, v: arkadan öne
            z = (v - .5) * d * (1 + .02 * u); x = s * w / 2 * u * 1.03; g = math.sin(u * PI); sark = .055 * math.sin(v * PI) * (1 - u * .4); kir = .018 * mn.noise((u * 5 + q, v * 7, s)) + .010 * math.sin(v * 38 + u * 5 + q) * g * math.exp(-u * 1.1) + .012 * math.cos(v * TAU * 4) * u ** 3; y = h * (1 - u) + .03 - sark * (1 - u) - g * .045 + kir; return x + s * kir * .5, max(.012, y), z
        k.yuzey(f if s > 0 else (lambda u, v: f(u, 1 - v)), 18, 22, 'bez', ton=.55, yosun=.2)
        for j in range(5): # kenar ipleri ve kazıklar
            z = (j / 4 - .5) * d; k.hortum([(s * w / 2 * .98, .06, z), (s * (w / 2 + .16), .035, z), (s * (w / 2 + .30), .015, z)], .004, 'halat', n=4); k.cubuk((s * (w / 2 + .26), .07, z), (s * (w / 2 + .33), -.10, z), .011, 'kereste2', n=6)
        def on(u, v): x = s * (w / 2 * .97) * (.42 + .58 * u); t = v; y = (h * (1 - x * s / (w / 2)) + .02) * (1 - t) + .02 * t; return x, y, d / 2 + .015 + .05 * math.sin(u * 9 + v * 3) * (1 - u) + .03 * (1 - u) # kıvrılıp bağlanmış kapı kanadı
        k.yuzey(on, 8, 6, 'bez', ton=.5)
    k.yuzey(lambda u, v: ((u - .5) * w * (1 - v), .02 + (h - .02) * v, -d / 2 + .02 * mn.noise((u * 4, v * 4, q)) - .03 * math.sin(u * PI) * (1 - v)), 12, 10, 'bez', ton=.55)
    for z in (-d / 2, d / 2): k.cubuk((0, 0, z), (0, h + .16, z), .018, 'kereste2', n=8); e = math.copysign(1, z); k.hortum([(0, h + .06, z), (0, h * .52, z + e * .55), (0, .0, z + e * 1.12)], .005, 'halat', n=5); k.cubuk((0, .10, z + e * 1.08), (0, -.12, z + e * 1.18), .013, 'kereste2', n=6)
    k.cubuk((0, h + .035, -d / 2 - .04), (0, h + .035, d / 2 + .04), .016, 'kereste2', n=8); k.yuzey(lambda u, v: ((u - .5) * w * .9, .016 + .008 * mn.noise((u * 7, v * 9, q)), (.5 - v) * d * .97), 12, 14, 'bez2', ton=.2)
    with k.yerde((-.45, .02, -.2)): # uyku tulumu
        k.minder(.74, .15, 1.86, (0, .07, 0), None, 'bez2', (.35, .55, .25), .022, (30, 18), .02, .6); k.minder(.46, .13, .30, (.0, .17, -.74), roty(.1), 'cuval', (.5, .7, .5), .014, (22, 12), .03, .8); k.yuzey(lambda u, v: ((u - .5) * .80, .155 + .02 * math.sin(u * PI) + .014 * mn.noise((u * 6, v * 6, q + 3)) - (.10 if u < .04 or u > .96 else 0), .22 + (.5 - v) * 1.15), 16, 16, 'bez', ton=.2, kal=.012)
    with k.yerde((-.45, .10, -.95), .1): k.kutu(.36, .13, .22, (0, .13, -.10), None, 'boya_y', pah=.012); k.kutu(.10, .02, .03, (0, .205, -.10), None, 'celik', pah=.004)
    with k.yerde((.55, .02, -.95), .5): canta(k)
def canta(k):
    """Sırt çantası"""
    k.minder(.40, .50, .24, (0, .25, 0), rotx(-.12), 'bez', (.45, .5, .5), .022, (26, 16), 0, .35); k.minder(.34, .22, .12, (0, .20, .14), None, 'bez', (.45, .5, .5), .012, (20, 12), 0, .4, False); k.minder(.38, .13, .30, (0, .50, .02), None, 'bez', (.5, .6, .5), .012, (22, 10), 0, .3, False); [k.hortum([(x, .49, .16), (x, .40, .20), (x, .30, .205)], .009, 'deri', n=5) for x in (-.09, .09)]; k.hortum([(-.13, .57, -.04), (-.2, .575, .0), (.2, .58, .02), (.14, .57, -.02)], .045, 'bez2', n=10)
def kur():
    tohum(33); M = Model('kamp', .03); k = Esya(M)
    with k.parca('cadirA', (-4.8, 0, 3.6), 2.2): cadir(k, 1.5)
    with k.parca('cadirB', (-5.2, 0, -3.6), 1.1): cadir(k, 1.35)
    # yırtılıp çökmüş üçüncü çadır
    q = 7.3
    def cokuk(u, v): x, z = (u - .5) * 2.7, (v - .5) * 2.5; y = .06 + .34 * max(0, 1 - ((x - .35) ** 2 * 1.5 + (z + .2) ** 2 * 1.2)) + .09 * mn.noise((x * 1.7, z * 1.7, q)) + .05 * abs(mn.noise((x * 4.2 + 3, z * 4.2, q))) + .016 * math.sin(x * 21 + z * 7 + 3 * mn.noise((x * 2, z * 2, 1))); e = min(u, 1 - u, v, 1 - v); return x * (1 + .06 * mn.noise((z * 3, 1, q))), max(.045 if e > .02 else .035, y if e > .03 else .04), z * (1 + .06 * mn.noise((x * 3, 5, q)))
    k.yuzey(lambda u, v: cokuk(u, 1 - v), 34, 34, 'bez', yer=(1.8, 0, 6.0), don=roty(.7), ton=.4, yosun=.35, kal=.008); k.cubuk((1.25, .12, 6.35), (2.35, .72, 5.3), .018, 'kereste2'); k.cubuk((.9, .04, 5.1), (2.2, .06, 4.75), .018, 'kereste2'); k.hortum([(2.35, .70, 5.3), (2.7, .3, 5.0), (3.0, .04, 5.05), (3.3, .035, 5.2)], .005, 'halat')
    # tente
    tx, tz = 4.4, -3.0; D = [(-1.7, -1.4, 2.25), (1.7, -1.4, 2.25), (-1.7, 1.4, 2.05), (1.7, 1.4, 1.95)]
    for x, z, h in D:
        k.cubuk((tx + x, -.15, tz + z), (tx + x, h, tz + z), .028, 'kereste2', n=9); a = math.atan2(z, x); k.hortum([(tx + x, h - .03, tz + z), (tx + x * 1.35, h * .5, tz + z * 1.35), (tx + x * 1.72, .02, tz + z * 1.72)], .005, 'halat', n=5); k.cubuk((tx + x * 1.70, .12, tz + z * 1.70), (tx + x * 1.75, -.12, tz + z * 1.75), .013, 'kereste2', n=6)
    def tente(u, v): H = (1 - u) * (1 - v) * 2.25 + u * (1 - v) * 2.25 + (1 - u) * v * 2.05 + u * v * 1.95; g = 4 * u * (1 - u); e = 4 * v * (1 - v); y = H - .20 * g * (.55 + .45 * e) - .16 * e * (.4 + .6 * g) + .018 * mn.noise((u * 7, v * 6, 2)) + .012 * math.sin((u + v) * 30) * (1 - g) * (1 - e); return tx + (u - .5) * 3.5 * (1 - .06 * e), y, tz + (v - .5) * 2.9 * (1 - .07 * g)
    k.yuzey(lambda u, v: tente(u, 1 - v), 30, 26, 'bez2', ton=.6, yosun=.35, kal=.004); [k.hortum([tente(t, v) for t in np.linspace(0, 1, 18)], .007, 'halat', n=5) for v in (0, 1)]
    # masa ve üstündekiler
    with k.yerde((tx, 0, tz - .5)):
        for i in range(5): k.tahta(1.9, .165, .03, (0, .79, -.34 + i * .17), None, 'kereste2', egri=.4)
        for x in (-.78, .78): k.cubuk((x - .30, 0, .36), (x + .12, .77, -.34), .014, 'demir'); k.cubuk((x - .30, 0, -.36), (x + .12, .77, .34), .014, 'demir'); k.cubuk((x + .12, .765, -.38), (x + .12, .765, .38), .012, 'demir')
        k.cubuk((-.66, .765, 0), (.90, .765, 0), .010, 'demir')
    T = .806
    with k.yerde((tx - .5, T, tz - .55), .2): # açık takım çantası
        k.kutu(.70, .11, .30, (0, .055, 0), None, 'boya_g', pah=.010); k.kutu(.70, .02, .28, (0, .20, -.20), rotx(-1.1), 'boya_g', pah=.006); [k.cubuk((-.28 + i * .10, .118, -.08), (-.22 + i * .09, .124, .09), .008, ('celik', 'boya_k', 'pas')[i % 3], n=7) for i in range(6)]; k.hortum([(-.1, .12, .14), (-.1, .16, .19), (.1, .16, .19), (.1, .12, .14)], .008, 'siyah')
    with k.yerde((tx + .65, T, tz - .7), .4): k.gemici_feneri()
    for i in range(4):
        with k.yerde((tx + .2 + i * .09, T, tz - .25 - (i % 2) * .1), R(0, 6)): k.konserve(.034, .10, ('pas', 'boya_k')[i % 2])
    k.yuzey(lambda u, v: ((u - .5) * .52, .004 + .012 * abs(u - .5) + .004 * mn.noise((u * 6, v * 6, 1)), (.5 - v) * .36), 10, 8, 'kagit', yer=(tx + .08, T, tz - .72), don=roty(-.25), ton=.6); k.cubuk((tx + .02, T + .012, tz - .66), (tx + .18, T + .012, tz - .74), .0035, 'boya_k')
    with k.yerde((tx - .02, T, tz - .28)): k.torna([(0, .003), (.036, 0), (.038, .08), (.042, .086), (.036, .083), (.034, .01)], (0, 0, 0), None, 'boya_g', n=16); k.hortum([(.038, .068, 0), (.062, .064, 0), (.060, .03, 0), (.038, .022, 0)], .0042, 'boya_g')
    with k.yerde((tx + .75, 0, tz - .62), .4): k.bidon('boya_y')
    with k.yerde((tx - .55, 0, tz - .62), .9): canta(k)
    for x, y, z, w, h, d, a in ((6.6, 0, -4.0, .70, .50, .56, 2.6), (6.0, 0, -4.9, .55, .42, .44, 2.0), (6.5, .515, -4.05, .50, .40, .40, 2.5)):
        with k.yerde((x, y, z), a): k.kasa(w, h, d)
    with k.yerde((6.52, .94, -4.04), .3): k.halat_kangal(.13, 5, .011)
    with k.yerde((5.62, .0, -4.55), 0, rotz(-.30) @ rotx(-.24)): k.kazma()
    # ateş yeri
    for i in range(12): a = i / 12 * TAU; k.kaya(R(.115, .155), (math.cos(a) * .56, .06, math.sin(a) * .56), (1.15, .85, 1), roty(R(0, 6)), yosun=.05, ton=R(.1, .5))
    k.yuzey(lambda u, v: (math.cos(u * TAU) * v * .50, .035 + .05 * (1 - v * v) + .02 * mn.noise((v * 6 * math.cos(u * TAU), v * 6 * math.sin(u * TAU), 3)), -math.sin(u * TAU) * v * .50), 22, 7, 'komur', ton=.9)
    for i in range(6): a = i * 1.05 + R(-.1, .1); k.tomruk(R(.52, .66), .05, .038, (math.cos(a) * .20, .15 + (i % 2) * .03, math.sin(a) * .20), roty(-a) @ rotz(-.36), n=8, seg=4, mat='komur', budak=1.8)
    for i in range(16): a, q = R(0, TAU), R(0, .34); k.kaya(R(.018, .036), (math.cos(a) * q, .085 + R(0, .02), math.sin(a) * q), (1.3, .7, 1), roty(R(0, 6)), 'kor', bol=1, pur=.4)
    for x, z, a in ((-1.7, .4, 1.4), (.6, 1.8, .2)): k.tomruk(1.6, .18, .17, (x, .165, z), roty(a), n=16, seg=5, yosun=.35); k.tahta(1.2, .2, .012, (x, .338, z), roty(a), 'kesit2', egri=.5)
    with k.yerde((.92, .03, -.55), .4): k.tencere(.12, .12)
    with k.yerde((1.12, .03, -.22), 1): k.torna([(0, .003), (.036, 0), (.038, .08), (.042, .086), (.036, .083), (.034, .01)], (0, .038, 0), rotz(PI / 2), 'boya_g', n=14)
    # sönük projektör
    with k.yerde((3.6, 0, 4.0)):
        for i in range(3): a = i / 3 * TAU + .3; k.cubuk((math.cos(a) * .62, 0, math.sin(a) * .62), (math.cos(a) * .035, 1.72, math.sin(a) * .035), .015, 'demir'); k.cubuk((math.cos(a) * .36, .74, math.sin(a) * .36), (0, .80, 0), .007, 'demir', n=6)
        k.cubuk((0, .7, 0), (0, 1.80, 0), .018, 'demir'); k.torna([(.03, 0), (.034, .01), (.034, .05), (.03, .06)], (0, 1.70, 0), None, 'demir', n=12)
        with k.yerde((0, 1.95, 0), 0, rotx(.2)): k.kutu(.42, .30, .15, (0, 0, 0), None, 'boya_s', pah=.02); k.kutu(.36, .24, .014, (0, 0, .074), None, 'cam', pah=.004); [k.cubuk((-.18 + i * .06, -.13, .088), (-.18 + i * .06, .13, .088), .003, 'demir', n=5) for i in range(7)]; [k.kutu(.36, .012, .05, (0, -.10 + i * .04, -.09), None, 'demir', pah=.002) for i in range(6)]; k.hortum([(-.23, .0, 0), (-.24, -.17, 0), (0, -.20, 0), (.24, -.17, 0), (.23, 0, 0)], .010, 'demir', n=7)
        k.hortum([(0, 1.8, -.08), (.05, 1.2, -.12), (.1, .2, -.1), (.3, .02, .1), (.8, .015, .2), (1.4, .02, -.1), (1.9, .015, .05)], .008, 'siyah')
    # kazı çukurları ve saplı kürek
    for x, z in ((-1.5, -6.4), (6.6, 1.6), (-7.6, .4)):
        with k.yerde((x, .02, z)): k.tumsek(.88, .34, .72)
        with k.yerde((x + 1.15, .025, z + .3)): k.yuzey(lambda u, v: (math.cos(u * TAU) * (.30 + v * .42), .012 + .085 * math.sin(v * PI) * (1 + .5 * mn.noise((math.cos(u * TAU) * 3, math.sin(u * TAU) * 3, x))), -math.sin(u * TAU) * (.30 + v * .42)), 28, 6, 'toprak', ton=.2); k.torna([(0, .010), (.34, .010)], (0, 0, 0), None, 'karanlik', n=24)
    with k.yerde((-1.5, -.02, -6.4), 0, rotz(.25)): k.kurek()
    # çadırdan uzanan çizmeler: taban +z'ye bakar, bacak -z'ye uzanır
    with k.parca('cizme', (0, 0, 0)):
        k.hortum([(0, -.02, -.52), (0, .0, -.30), (0, .005, -.08)], .062, 'bez', n=12, ton=.3); k.hortum([(0, .0, -.27), (0, .0, -.10), (0, .01, .0)], .066, 'deri', n=14, ton=.1); k.minder(.105, .30, .12, (0, .10, .02), rotx(-.12), 'deri', (.6, .55, .6), .004, (18, 14), 0, .1, False); k.kutu(.10, .29, .022, (0, .10, .078), rotx(-.12), 'siyah', pah=.010); [k.kutu(.085, .010, .010, (0, -.02 + i * .032, .092 + i * .004 - .012), rotx(-.12), 'siyah', pah=.002) for i in range(8)]
    return M
if __name__ == '__main__': kur().bitir()
