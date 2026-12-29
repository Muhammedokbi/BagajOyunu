"""Muhafız kulübesi: kütük duvarlı tek oda, sundurma, jeneratör çardağı, odunluk. Ölçüler src/oyun/yer/kulube.js ile aynıdır."""
from esyalar import *
def kur():
    tohum(12); M = Model('kulube'); M.ic = [((-3.5, .32, -2.82), (3.5, 2.6, 2.82))]; k = Esya(M); F = .3; U = F + 2.35; q = .045
    # taş temel, döşeme, kütük duvarlar
    for a in ((-3.6, 2.9, 3.6, 2.9), (3.6, 2.9, 3.6, -2.9), (3.6, -2.9, -3.6, -2.9), (-3.6, -2.9, -3.6, 2.9)): k.tas_duvar(*a, -.5, .67, .36, (), ic=False, yosun=.55)
    k.kutu(7.0, .1, 5.6, (0, F - .12, 0), None, 'harc'); k.doseme(-3.53, 3.53, -2.83, 2.83, F, (.17, .26), 'kereste2')
    k.kutuk_duvar(-3.6, -2.9 - q, 3.6, -2.9 - q, F - .06, 2.41, [(2.7, 3.9, 1.01, 1.91)]); k.kutuk_duvar(-3.6, 2.9 + q, 3.6, 2.9 + q, F - .06, 2.41, [(4.0, 5.3, 1.01, 1.91)])
    k.kutuk_duvar(-3.6 - q, -2.9, -3.6 - q, 2.9, F - .06, 2.41, yarim=True); k.kutuk_duvar(3.6 + q, -2.9, 3.6 + q, 2.9, F - .06, 2.41, [(1.0, 2.1, 1.01, 1.91), (3.3, 4.25, 0, 2.11)], yarim=True)
    for x in (-3.5, 3.5): # iç köşe direkleri
        for z in (-2.8, 2.8): k.dikme(2.3, .09, .09, (x, F, z))
    # tavan: kirişler ve tahtalar
    k.doseme(-3.55, 3.55, -2.85, 2.85, U + .05, (.18, .27), 'kereste', False, t=.026); [k.kiris(5.7, .13, .15, (x, U - .065, 0), roty(PI / 2)) for x in (-2.35, -1.15, 1.15, 2.35)]
    m = k.cati_kaplama(7.2, 5.8, U + .03, .5, .55, 'hartama', .6); [k.alinlik(x, 5.8, U + .03, .5, 'kereste', .1, s) for x, s in ((-3.62, -1), (3.62, 1))]
    # pencereler: çapraz kayıt, kırık cam artıkları
    for x, z, a, w in ((-.3, -2.9, 0, 1.2), (1.05, 2.9, 0, 1.3), (3.6, -1.35, PI / 2, 1.1)):
        with k.yerde((x, F + 1.4, z), a):
            k.kutu(w - .05, .036, .045, (0, 0, 0), None, 'kereste2', pah=.008); k.kutu(.036, .84, .045, (0, 0, 0), None, 'kereste2', pah=.008)
            for sx, sy in ((-1, -1), (1, 1), (1, -1)): p, r_ = w / 2 - .06, .40; V = [(sx * p, sy * r_, 0), (sx * (p - R(.12, .3)), sy * r_, 0), (sx * (p - R(.02, .1)), sy * (r_ - R(.08, .2)), 0), (sx * p, sy * (r_ - R(.15, .3)), 0)]; k.M.ekle(V, [(0, 1, 2, 3), (3, 2, 1, 0)], [(v[0], v[1]) for v in V], 'cam', duz=True)
    # kepenkler
    for i, (x, z, a, w) in enumerate(((-.3, -2.9, 0, 1.2), (1.05, 2.9, PI, 1.3), (3.6, -1.35, -PI / 2, 1.1))):
        with k.parca(f'kepenk{i}', (x + math.sin(a) * .13, F + 1.4, z + math.cos(a) * .13), a):
            for s in (-1, 1):
                e = (w / 2 - .01) / 3; [k.tahta(.94, e - .003, .026, (s * .005 + s * e * (j + .5), 0, 0), rotz(PI / 2) @ rotx(PI / 2), 'kereste2', egri=.5) for j in range(3)]; [k.tahta(w / 2 - .06, .085, .022, (s * w / 4, y, .024), rotx(PI / 2), 'kereste') for y in (-.31, .31)]; k.arada((s * .05, -.27, .024), (s * (w / 2 - .05), .27, .024), .07, .02, 'kereste', tur='tahta', yukari=(0, 0, 1))
            k.kutu(w * .78, .055, .022, (0, 0, .056), None, 'demir', pah=.004); [k.kutu(.03, .11, .045, (s * w * .30, 0, .052), None, 'pas', pah=.004) for s in (-1, 1)]
    # kapı: menteşe (0,0,0), kanat +x
    with k.parca('kapi', (3.6, F, .42), -PI / 2):
        for i in range(5): k.tahta(2.02, .184 - .003, .040, (.092 + i * .184, 1.01, 0), rotz(PI / 2) @ rotx(PI / 2), 'kereste2', egri=.35)
        for z in (-1, 1): [k.tahta(.86, .125, .024, (.46, y, z * .031), rotx(PI / 2), 'kereste') for y in (.36, 1.62)]
        k.arada((.08, .42, .031), (.84, 1.56, .031), .11, .022, 'kereste', tur='tahta', yukari=(0, 0, 1)); [k.kutu(.42, .045, .007, (.21, y, -.047), None, 'demir', pah=.002) for y in (.36, 1.62)]; [k.torna([(.016, -.05), (.016, .05)], (.0, y, -.03), None, 'demir', n=8) for y in (.36, 1.62)]
        for z in (-1, 1): k.torna([(0, .052), (.022, .046), (.026, .030), (.012, .018), (.011, 0), (.026, -.002), (.028, -.008)], (.83, .97, z * .024), rotx(z * PI / 2), 'pirinc', n=14); k.kutu(.045, .17, .005, (.83, .93, z * .023), None, 'demir', pah=.002)
        for y in (.36, 1.62): [k.civi((x, y + d, .044), (0, 0, 1), .007) for x in (.09, .28, .46, .64, .83) for d in (-.03, .03)]
    # sundurma
    k.doseme(3.72, 5.35, -.7, 2.5, .18, (.15, .2), 'kereste', False, yosun=.35); [k.kiris(3.2, .12, .16, (x, .07, .9), roty(PI / 2), yosun=.5) for x in (3.8, 5.28)]; [k.tas_blok(.34, .3, .34, (5.2, -.08, z), roty(R(0, 1)), yosun=.6) for z in (-.6, 2.4)]
    for z in (-.6, 2.4): k.dikme(2.24, .13, .13, (5.2, .17, z), yosun=.2); k.arada((5.2, 1.95, z), (5.2, 2.36, z + (.42 if z < 0 else -.42)), .07, .07, yukari=(1, 0, 0))
    k.kiris(3.5, .13, .15, (5.2, 2.40, .9), roty(PI / 2)); a = .14; k.egik(3.7, 2.1, (4.55, 2.60, .9), np.stack([(0, 0, -1), (math.sin(a), math.cos(a), 0), (math.cos(a), -math.sin(a), 0)], 1), 'hartama', .6)
    k.tas_blok(.5, .12, 1.0, (5.62, .03, .9), yosun=.5); k.tahta(1.15, .24, .035, (5.0, .47, 1.72), roty(PI / 2), 'kereste2'); [k.dikme(.28, .05, .2, (5.0, .18, z)) for z in (1.28, 2.16)] # oturak
    with k.yerde((3.86, .18, 1.62), .4): [k.torna([(0, 0), (.055, 0), (.058, .02), (.05, .05), (.046, .22), (.052, .24), (.044, .235), (.04, .06)], (x, 0, 0), None, 'deri', n=12) or k.minder(.10, .075, .15, (x, .038, .10), None, 'deri', (.6, .7, .7), .003, (14, 8), 0, .3, False) for x in (-.07, .07)] # çizmeler
    with k.yerde((3.80, 1.55, 1.55), PI / 2): k.hortum([(-.10, .10, 0), (0, .16, .01), (.10, .10, 0)], .004, 'demir'); k.halat_kangal(.001, 1, .001) if False else [k.hortum([(math.cos(t) * (.13 + i * .008), -.02 + math.sin(t) * (.17 + i * .006), .015 + i * .010) for t in np.linspace(0, TAU, 22)], .009, 'halat', n=6) for i in range(5)] # duvarda halat
    # soba
    with k.yerde((-2.95, F, 2.25), PI):
        k.kutu(.95, .035, .95, (0, .012, -.02), None, 'tas', pah=.01); [k.hortum([(math.cos(a) * .17, .20, math.sin(a) * .17), (math.cos(a) * .24, .12, math.sin(a) * .24), (math.cos(a) * .22, .03, math.sin(a) * .22)], .018, 'demir', n=7) for a in (.8, 2.3, 4.0, 5.4)]
        P = [(0, .16), (.24, .16), (.27, .18), (.27, .21)]; [P.extend([(.255, .22 + i * .075), (.268, .235 + i * .075), (.268, .25 + i * .075), (.255, .265 + i * .075)]) for i in range(6)]; P += [(.27, .70), (.30, .715), (.31, .73), (.31, .752), (.30, .762), (.13, .764), (.125, .758), (.12, .764), (0, .766)]; k.torna(P, (0, 0, 0), None, 'pas', n=30); k.kutu(.30, .26, .03, (0, .44, .262), None, 'demir', pah=.012); k.kutu(.26, .05, .05, (0, .245, .262), None, 'demir', pah=.008)
        [k.cubuk((x, .355, .293), (x, .485, .293), .005, 'demir', n=6) for x in (-.075, -.0375, 0, .0375, .075)]; [k.kutu(w, h, .020, (x, y, .286), None, 'demir', pah=.004) for w, h, x, y in ((.25, .022, 0, .352), (.25, .022, 0, .488), (.022, .14, .114, .42), (.022, .14, -.114, .42))]; k.hortum([(.10, .52, .28), (.10, .52, .315), (.10, .44, .322)], .008, 'demir'); [k.cubuk((-.15, y, .272), (-.15, y + .05, .272), .011, 'demir') for y in (.33, .50)]
        k.torna([(.062, .75), (.062, 1.42)], (0, 0, 0), None, 'demir', n=16); k.torna([(.066, 1.40), (.072, 1.405), (.072, 1.435), (.066, 1.44)], (0, 0, 0), None, 'demir', n=16); k.torna([(.0605, 1.42), (.0605, 4.05)], (0, 0, 0), None, 'pas', n=16); [k.torna([(.063, y), (.069, y + .004), (.069, y + .03), (.063, y + .034)], (0, 0, 0), None, 'pas', n=16) for y in (2.1, 2.62, 3.3)]
        k.torna([(.19, 2.56), (.07, 2.62), (.066, 2.70)], (0, 0, 0), None, 'sac', n=18); [k.cubuk((math.cos(a) * .058, 4.03, math.sin(a) * .058), (math.cos(a) * .058, 4.14, math.sin(a) * .058), .005, 'demir') for a in (0, 2.1, 4.2)]; k.torna([(.15, 4.10), (.0, 4.20), (.14, 4.095)], (0, 0, 0), None, 'sac', n=18)
        with k.yerde((-.10, .766, .04), .7): k.torna([(0, 0), (.085, 0), (.10, .02), (.105, .07), (.07, .125), (.045, .135), (.045, .145), (.052, .15), (.0, .165)], (0, 0, 0), None, 'boya_g', n=18); k.hortum([(.09, .05, 0), (.15, .07, 0), (.17, .125, 0)], .013, 'boya_g', n=8, sivri=lambda t: 1 - .4 * t); k.hortum([(-.05, .14, 0), (-.045, .215, 0), (.045, .215, 0), (.05, .14, 0)], .005, 'demir', n=6) # çaydanlık
    with k.yerde((-3.28, F, 1.55), .2): [k.yerde((R(-.02, .02), .05 + (i // 3) * .10, -.12 + (i % 3) * .12), R(-.1, .1)).__enter__() and None for i in ()]
    for i in range(9): # sobanın yanında yakacak
        with k.yerde((-3.24 + R(-.02, .02), F + .055 + (i // 3) * .095, 1.42 + (i % 3) * .115 + (i // 3 % 2) * .05), R(-.08, .08)): k.odun(.36, .058)
    # yatak, elbise dolabı, arşiv dolabı
    with k.yerde((-3.02, F, -1.8)): k.yatak()
    with k.yerde((2.95, F, -2.2)): k.dolap(1.05, 1.95, .6, 'kereste2')
    with k.yerde((-3.22, F, .55), PI / 2): # demir evrak dolabı: ön yüz +x'te
        k.kutu(.62, 1.35, .53, (0, .675, 0), None, 'boya_g', pah=.008); [k.kutu(.55, .008, .008, (0, .39 + i * .42, .267), None, 'karanlik', pah=.001) for i in range(3)]
        for i in (1, 2): cekmece(k, (0, 1.02 - i * .42, .28))
        k.kutu(.30, .05, .22, (.05, 1.375, 0), roty(.2), 'kagit', pah=.004); k.kutu(.24, .035, .17, (.04, 1.418, .01), roty(-.15), 'boya_k', pah=.004)
    with k.parca('cekmece', (-2.93, F + 1.02, .55)):
        with k.yerde(ry=PI / 2): cekmece(k, (0, 0, -.01)); k.torna([(0, .03), (.024, .028), (.026, .0)], (.17, .10, .008), rotx(PI / 2), 'pirinc', n=14)
    # telsiz masası ve takımı
    with k.yerde((.95, F, 2.45), PI): k.masa(1.7, .7, .805, cekmece=2)
    with k.yerde((.6, F + .805, 2.537), PI):
        [k.kutu(w, h, .016, (.07 + x, .195 + y, .176), None, 'siyah', pah=.004) for w, h, x, y in ((.23, .014, 0, .047), (.23, .014, 0, -.047), (.014, .09, .108, 0), (.014, .09, -.108, 0))]
        k.kutu(.62, .30, .32, (0, .155, 0), None, 'boya_y', pah=.014); k.kutu(.56, .25, .012, (0, .155, .165), None, 'siyah', pah=.004); [k.kutu(.05, .012, .05, (x, .006, z), None, 'deri', pah=.004) for x in (-.24, .24) for z in (-.1, .1)]
        [k.kutu(.115, .005, .006, (-.185, .10 + i * .013, .172), None, 'demir', pah=.001) for i in range(11)]; k.torna([(.095, 0), (.10, .004), (.10, .010), (.092, .012)], (-.185, .165, .168), rotx(PI / 2), 'celik', n=24)
        for i, (x, y, r_) in enumerate(((.13, .10, .020), (.04, .10, .020), (-.05, .10, .020), (.22, .10, .030), (.22, .215, .016))): P = [(r_ * 1.2, 0), (r_ * 1.2, .003), (r_, .004), (r_ * .96, .022), (r_ * .8, .026), (0, .026)]; k.torna(P, (x, y, .170), rotx(PI / 2), 'siyah', n=16, ovl=lambda a: 1 + .05 * math.cos(a * 12)); k.kutu(.0025, r_ * .8, .002, (x, y + r_ * .4, .1975), None, 'kagit', pah=.0005)
        k.hortum([(-.24, .30, 0), (-.23, .335, 0), (.23, .335, 0), (.24, .30, 0)], .008, 'deri'); k.cubuk((-.26, .30, -.05), (-.26, 1.62, -.10), .0035, 'celik', n=6, r2=.002); k.torna([(.014, 0), (.012, .03), (0, .035)], (-.26, .30, -.05), None, 'siyah', n=10)
        k.hortum([(-.10, .12, -.16), (-.12, .02, -.24), (-.3, .01, -.22), (-.5, .008, -.1)], .005, 'siyah')
    with k.yerde((1.05, F + .805, 2.3), PI): # ayaklı mikrofon
        k.torna([(0, .0), (.055, .0), (.058, .008), (.050, .020), (.014, .028), (.010, .034), (.009, .12)], (0, 0, 0), None, 'siyah', n=20); k.torna([(0, -.045), (.022, -.044), (.030, -.030), (.031, .02), (.026, .036), (.012, .045), (0, .047)], (0, .165, .0), rotx(-.35), 'celik', n=18); [k.torna([(.0318, y), (.0318, y + .004)], (0, .165, 0), rotx(-.35), 'siyah', n=18) for y in (-.022, -.010, .002, .014)]; k.hortum([(0, .01, -.05), (.06, .004, -.10), (.2, .004, -.12), (.36, .004, -.06)], .0035, 'siyah')
    with k.yerde((1.45, F + .805, 2.48), PI + .3): k.kutu(.21, .022, .28, (0, .011, 0), None, 'kagit', pah=.002); k.kutu(.20, .012, .27, (.01, .028, .005), roty(.1), 'kagit', pah=.002); k.cubuk((-.08, .042, -.05), (.07, .042, .08), .0035, 'boya_k')
    with k.yerde((.8, F, 1.65)): k.sandalye()
    # orta masa ve lamba, kilim
    with k.yerde((-.4, F, -.2)): k.masa(1.15, .75, .775)
    with k.yerde((-.55, F + .775, -.25)): k.gaz_lambasi()
    with k.yerde((-.05, F + .775, -.05), .5): k.torna([(0, .003), (.034, 0), (.037, .004), (.038, .085), (.041, .09), (.036, .088), (.034, .01)], (0, 0, 0), None, 'boya_g', n=16); k.hortum([(.037, .07, 0), (.062, .066, 0), (.062, .03, 0), (.037, .022, 0)], .0045, 'boya_g')
    with k.yerde((-.22, F + .775, .08), -.3): k.torna([(0, .004), (.06, .0), (.085, .012), (.10, .022), (.095, .024), (.06, .010), (0, .010)], (0, 0, 0), None, 'boya_g', n=22)
    k.yuzey(lambda u, v: ((u - .5) * 1.9, .010 + .004 * mn.noise((u * 6, v * 5, 3)) + .016 * max(0, 1 - abs(u - .985) * 34), (.5 - v) * 1.3), 26, 14, 'kilim', yer=(-.3, F, -.2), don=roty(.12), ton=.5, uv=1, kay=False); [k.hortum([(x, .006, z), (x * 1.0 + R(-.01, .01), .004, z + math.copysign(.05, z))], .0022, 'halat', n=3, yer=(-.3, F, -.2), don=roty(.12)) for x in np.linspace(-.92, .92, 46) for z in (-.65, .65)]
    # raflar ve kavanozlar
    for y in (1.72, 1.32):
        with k.yerde((1.4, F + y, -2.72)): k.raf(1.5, .24)
    for i in range(13):
        with k.yerde((.78 + (i % 7) * .2, F + (1.736 if i < 7 else 1.336), -2.72 + R(-.03, .03)), R(0, 6)): (k.kavanoz(R(.04, .052), R(.11, .15)), None) if i % 3 == 0 else k.konserve(R(.035, .045), R(.09, .12), ('pas', 'boya_k', 'boya_y')[i % 3]) if i % 3 == 1 else k.sise(.034, .25)
    # duvardaki yağmurluk, işaret fişeği kutusu, çerçeve
    with k.yerde((3.50, F + 1.93, 2.3), -PI / 2): yagmurluk(k)
    with k.yerde((3.50, F + 1.45, -.35), -PI / 2): k.kutu(.46, .36, .10, (0, 0, .035), None, 'boya_k', pah=.012); k.kutu(.40, .30, .012, (0, 0, .088), None, 'boya_k', pah=.004); k.kutu(.05, .03, .02, (.17, 0, .098), None, 'celik', pah=.004); [k.cubuk((-.2, y, .088), (-.2, y + .07, .088), .008, 'celik') for y in (-.12, .06)]
    with k.yerde((-3.51, F + 1.75, -.35), PI / 2): [k.kutu(w, h, .026, (x, y, .006), None, 'kereste2', pah=.007) for w, h, x, y in ((.60, .045, 0, .205), (.60, .045, 0, -.205), (.045, .42, .28, 0), (.045, .42, -.28, 0))]; k.kutu(.56, .40, .008, (0, 0, -.006), None, 'kagit', pah=.002)
    k.arada((.0, F + 2.31, .5), (.0, F + 2.44, .5), .02, .02, 'demir'); k.torna([(.02, .06), (.026, .05), (.10, .0), (.098, -.004), (.02, .046)], (0, F + 2.20, .5), None, 'boya_y', n=20) # tavan lambasının şapkası
    with k.yerde((4.1, 2.15, 1.0), .5): k.gemici_feneri(asili=True)
    k.zincir([(4.1, 2.47, 1.0), (4.1, 2.66, 1.0)], .003, .03)
    # jeneratör çardağı
    gx, gz = 5.6, 5.4
    for x, z in ((-1.2, -.9), (1.2, -.9), (-1.2, .95), (1.2, .95)): k.dikme(2.35 - (.28 if z > 0 else 0) + .02, .12, .12, (gx + x, -.2, gz + z), yosun=.35)
    k.tahta_duvar(gx + 1.2, gz + .95, gx - 1.2, gz + .95, -.05, 2.0, .06, iki=False, yosun=.3) if False else k.tahta_duvar(gx - 1.2, gz + .95, gx + 1.2, gz + .95, -.05, 2.0, .06, yosun=.3); k.tahta_duvar(gx + 1.2, gz + .95, gx + 1.2, gz - .9, -.05, 2.05, .06, yosun=.3); a = .12; k.egik(2.8, 2.55, (gx, 2.24, gz), rotx(a), 'sac', .4)
    k.kutu(1.25, .10, .8, (gx, .03, gz + .3), None, 'beton', pah=.012); jenerator(k, gx, gz + .3)
    with k.parca('cark', (gx - .48, .42, gz + .3)): k.torna([(0, -.03), (.05, -.03), (.055, -.018), (.14, -.012), (.145, -.026), (.172, -.026), (.174, .024), (.145, .026), (.14, .012), (.055, .018), (.05, .03), (0, .03)], (0, 0, 0), rotz(PI / 2), 'demir', n=30); k.kutu(.012, .04, .30, (-.036, 0, 0), None, 'pas', pah=.004); k.cubuk((-.03, 0, .13), (-.13, 0, .13), .011, 'deri')
    # odunluk
    ox, oz = -5.6, -3.2
    for x, z in ((-1.4, -.7), (1.4, -.7), (-1.4, .7), (1.4, .7)): k.dikme(2.05 + (.14 if z > 0 else -.05), .12, .12, (ox + x, -.22, oz + z), yosun=.4)
    k.egik(3.3, 1.95, (ox, 2.02, oz), rotx(.13) @ roty(PI), 'hartama', .8)
    for i in range(48):
        sr, kt = i % 12, i // 12
        with k.yerde((ox - 1.16 + sr * .205 + (kt % 2) * .10, .11 + kt * .185, oz + .2 + R(-.05, .05)), PI / 2 + R(-.06, .06)): k.odun(R(.80, .92), R(.092, .115))
    with k.yerde((-3.4, 0, -5.0)): k.tomruk(.52, .26, .25, (0, .25, 0), rotz(PI / 2), n=18, seg=3, yosun=.4); 
    with k.yerde((-3.4, .515, -5.0), 0, rotz(PI + .85)): 
        with k.yerde((.0, -.66, 0)): k.balta(.72)
    for x, z, a in ((-3.05, -4.72, .4), (-3.75, -5.3, 1.7), (-3.0, -5.35, 2.4), (-3.85, -4.7, -.4)):
        with k.yerde((x, .06, z), a): k.odun(R(.3, .4), .07)
    with k.yerde((3.2, 0, -3.4)): fici(k)
    k.hortum([(3.45, 2.55, -3.44), (3.45, 2.40, -3.42), (3.30, 2.2, -3.40), (3.26, 1.5, -3.40), (3.24, 1.0, -3.40)], .035, 'sac', n=10); k.kutu(7.9, .012, .11, (0, 2.545, -3.47), None, 'sac', pah=.002); [k.kutu(7.9, .08, .006, (0, 2.58, -3.47 + s * .055), None, 'sac', pah=.001) for s in (-1, 1)] # arka oluk
    return M
def cekmece(k, yer):
    with k.yerde(yer): k.kutu(.54, .38, .026, (0, 0, 0), None, 'boya_g', pah=.006); k.hortum([(-.075, -.02, .012), (-.075, -.02, .036), (.075, -.02, .036), (.075, -.02, .012)], .006, 'celik', n=7); k.kutu(.13, .045, .006, (0, .07, .015), None, 'celik', pah=.002); k.kutu(.115, .032, .003, (0, .07, .019), None, 'kagit', pah=.0005)
def yagmurluk(k):
    """Askıda sarı yağmurluk: askı noktası y=0, duvar -z'de"""
    k.kutu(.10, .16, .025, (0, .02, .0), None, 'kereste2', pah=.006); k.hortum([(0, .02, .01), (0, .0, .07), (0, .035, .10)], .007, 'demir'); q = R(0, 99)
    def f(u, v):
        a = u * TAU; w = .10 + .125 * min(1, v * 4.5) ** .6 + .035 * v; d = .045 + .055 * min(1, v * 3) + .02 * v; kv = 1 + (.13 * math.sin(a * 5 + q) + .08 * math.sin(a * 9 + v * 3)) * ss1(.12, .7, v); return math.cos(a) * w * kv, -.02 - v * .98 - .05 * abs(math.cos(a)) * (1 - min(1, v * 5)), .07 + math.sin(a) * d * kv
    k.yuzey(f, 34, 18, 'boya_s2', ton=.5, kal=.004); [k.hortum([(s * .17, -.10, .07), (s * .245, -.30, .08), (s * .265, -.55, .10), (s * .25, -.74, .115)], .056, 'boya_s2', n=12, ton=.5, sivri=lambda t: 1 - .22 * t + .05 * math.sin(t * 17)) for s in (-1, 1)]; k.minder(.24, .26, .13, (0, .02, .085), rotx(.25), 'boya_s2', (.8, .8, .8), .012, (20, 12), 0, .5, False); [k.torna([(0, .004), (.011, .003), (.012, 0)], (.012, -.16 - i * .15, .165 + .012 * i), rotx(PI / 2), 'siyah', n=10) for i in range(5)]
def ss1(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def jenerator(k, gx, gz):
    """Eski dizel jeneratör: şasi, silindir ve kanatçıklar, depo, egzoz, alternatör. Merkez (gx, gz)"""
    with k.yerde((gx, 0, gz)):
        for z in (-.24, .24): k.kutu(1.08, .07, .06, (0, .115, z), None, 'demir', pah=.006)
        for x in (-.45, 0, .45): k.kutu(.06, .05, .54, (x, .12, 0), None, 'demir', pah=.004)
        k.kutu(.44, .30, .36, (-.22, .30, 0), None, 'boya_y', pah=.03); [k.kutu(.30 - .01 * (i % 2), .011, .30, (-.22, .47 + i * .026, 0), None, 'demir', pah=.002) for i in range(8)]; k.kutu(.22, .06, .22, (-.22, .69, 0), None, 'boya_y', pah=.015); k.torna([(0, .05), (.016, .048), (.018, .02), (.024, .018), (.024, 0)], (-.22, .72, 0), None, 'porselen', n=10); k.hortum([(-.22, .765, 0), (-.14, .82, .04), (-.02, .74, .14), (.02, .52, .17)], .006, 'siyah')
        P = [(0, -.24), (.10, -.24), (.17, -.22), (.195, -.20)]; [P.extend([(.195, -.18 + i * .05), (.205, -.175 + i * .05), (.205, -.16 + i * .05), (.195, -.155 + i * .05)]) for i in range(7)]; P += [(.195, .19), (.17, .215), (.08, .225), (.075, .25), (0, .25)]; k.torna(P, (.30, .42, 0), rotz(-PI / 2), 'boya_y', n=26); k.kutu(.20, .12, .14, (.30, .66, 0), None, 'boya_g', pah=.012); [k.torna([(.018, 0), (.018, .010), (0, .012)], (.25 + i * .05, .665, .07), rotx(PI / 2), 'siyah', n=10) for i in range(3)]
        k.minder(.50, .19, .34, (-.20, .92, 0), None, 'boya_k', (.30, .55, .40), .0, (30, 14), 0, .5, False); [k.arada((-.38 + i * .36, .70, z), (-.38 + i * .36, .86, z * .7), .03, .012, 'demir') for i in range(2) for z in (-.15, .15)]; k.torna([(.036, 0), (.038, .02), (.034, .028), (0, .030)], (-.20, 1.008, 0), None, 'celik', n=14)
        k.hortum([(-.34, .55, .14), (-.44, .56, .20), (-.46, .70, .21), (-.46, 1.20, .21)], .024, 'pas', n=10); k.torna([(.026, 0), (.052, .02), (.052, .26), (.026, .28)], (-.46, .78, .21), None, 'pas', n=14)
        k.kutu(.16, .15, .13, (-.05, .52, .22), None, 'siyah', pah=.012); k.hortum([(.36, .66, .07), (.50, .5, .16), (.56, .2, .18), (.6, .06, .3)], .009, 'siyah')
def fici(k):
    """Saçak altında yağmur fıçısı"""
    n = 18; H = .86; r = lambda t: .255 + .040 * math.sin(t * PI)
    for i in range(n): a = i / n * TAU; k.yuzey(lambda u, v: ((r(v)) * math.cos(a + (.5 - u) * TAU / n * .97) , v * H, r(v) * math.sin(a + (.5 - u) * TAU / n * .97)), 2, 7, 'kereste', ton=R(), yosun=.45)
    for y in (.08, .28, .58, .78): t = y / H; k.torna([(r(t) + .001, -.018), (r(t) + .006, -.018), (r(t) + .006, .018), (r(t) + .001, .018)], (0, y, 0), None, 'pas', n=30)
    k.torna([(.225, H), (.235, H + .002), (r(1) + .002, H - .002)], (0, 0, 0), None, 'kereste', n=24); k.torna([(0, .76), (.262, .76)], (0, 0, 0), None, 'cam', n=24); k.torna([(.23, H - .01), (.245, .78), (.25, .70)], (0, 0, 0), None, 'kereste', n=24)
if __name__ == '__main__':
    M = kur(); M.bitir()
