"""Yangın gözetleme kulesi: altı kol merdiven, tepede camsız kabin. Ölçüler src/oyun/yer/kule.js ile aynıdır.
Her tırabzan bir direğe, her sahanlık kirişe, her kiriş ayağa oturur."""
from esyalar import *
KAT, CIK, BAS, UST = 6, 2.6, 13, 15.6
def kur():
    tohum(77); M = Model('kule', .02); M.ic = [((-2.62, 13.05, -3.82), (2.62, 17.5, 1.62))]; k = Esya(M); ys = .15
    # ayaklar, taş temeller, kuşak kirişleri, çaprazlar
    A = [(-2.55, -1.65), (2.55, -1.65), (2.55, 1.65), (-2.55, 1.65), (-2.55, -3.7), (2.55, -3.7)]
    for x, z in A: k.tas_blok(.66, .50, .66, (x, .02, z), roty(R(-.1, .1)), yosun=.6); k.dikme(UST - .32, .26 if z > -3 else .21, .26 if z > -3 else .21, (x, .22, z), yosun=ys); [k.kutu(.29, .10, .29, (x, .34 + i * CIK, z), None, 'pas', pah=.01) for i in range(6) if z > -3]
    for i in range(1, KAT + 1):
        y = CIK * i - .19 if i < KAT else UST - .16
        for z in (-1.65, 1.65, -3.7): k.kiris(5.42, .13, .18, (0, y, z), yosun=ys); [k.civi((x, y, z + math.copysign(.07, z)), (0, 0, math.copysign(1, z)), .022) for x in (-2.62, -2.48, 2.48, 2.62)]
        for x in (-2.55, 2.55): k.kiris(5.6, .13, .16, (x, y - .16, -1.02), roty(PI / 2), yosun=ys)
    for i in range(KAT):
        y0, y1 = CIK * i + .30, CIK * (i + 1) - .22
        for z, d in ((-1.65, -.17), (1.65, .17)):
            for s in (1, -1): k.arada((-2.5 * s, y0, z + d * (1 if s > 0 else 1.45)), (2.5 * s, y1, z + d * (1 if s > 0 else 1.45)), .11, .055, yukari=(0, 0, 1), yosun=ys)
        for s in (1, -1): k.arada((-2.5 * s, y0, -3.7 - .13), (2.5 * s, y1, -3.7 - .13 - (.05 if s < 0 else 0)), .10, .05, yukari=(0, 0, 1), yosun=ys) if i % 2 == (0 if s > 0 else 1) or i > 3 else None
        for x in (-2.55, 2.55):
            e = math.copysign(.16, x)
            for s in (1, -1): k.arada((x + e, y0, -2.68 - s * .95), (x + e * 1.35, y1, -2.68 + s * .95), .10, .05, yukari=(1, 0, 0), yosun=ys)
            if i > 0:
                for s in (1, -1): k.arada((x + e, y0, -s * 1.6), (x + e * 1.35, y1, s * 1.6), .10, .05, yukari=(1, 0, 0), yosun=ys)
    # merdiven kolları
    eg = math.atan2(CIK, 3.2)
    for i in range(KAT):
        yn = -1 if i % 2 else 1; z = -.78 if yn > 0 else .78; y0 = i * CIK; Y = lambda x: y0 + (x * yn + 1.6) / 3.2 * CIK
        for j in range(BAS): x = yn * (-1.6 + 3.2 * (j + .5) / BAS); y = y0 + (j + 1) * CIK / BAS; k.tahta(1.30, .275, .045, (x, y - .0225, z), roty(PI / 2 + R(-.008, .008)), 'kereste2', yosun=ys * .6, egri=.5); [k.kutu(.20, .05, .045, (x, y - .070, z + s * .585), None, 'kereste', pah=.005) for s in (-1, 1)]
        for s in (-1, 1): # limon kirişi, küpeşte, dikmeler
            zz = z + s * .645; k.arada((yn * -1.80, Y(yn * -1.80) - .02, zz), (yn * 1.74, Y(yn * 1.74) - .09, zz), .27, .055, yukari=(0, 0, 1), yosun=ys); P = [yn * v for v in (-1.66, -.60, .50, 1.60)]
            for x in P: k.dikme(1.14, .065, .075, (x, Y(x) - .10, zz + s * .055), yosun=ys)
            k.arada((P[0] - yn * .06, Y(P[0] - yn * .06) + 1.02, zz + s * .055), (P[-1] + yn * .06, Y(P[-1] + yn * .06) + 1.02, zz + s * .055), .085, .05, yosun=ys); k.arada((P[0], Y(P[0]) + .54, zz + s * .10), (P[-1], Y(P[-1]) + .54, zz + s * .10), .09, .024, tur='tahta', yukari=(0, 0, 1), yosun=ys)
        if i < KAT - 1: # sahanlık
            lx, y = yn * 2.03, y0 + CIK; k.doseme(min(yn * 1.55, yn * 2.50), max(yn * 1.55, yn * 2.50), -1.55, 1.55, y, (.17, .24), 'kereste2', False, t=.042, yosun=ys); [k.kiris(3.34, .09, .13, (x, y - .11, 0), roty(PI / 2), yosun=ys) for x in (yn * 1.60, yn * 2.05, yn * 2.44)]
            for zz in (-1.46, 0, 1.46): k.dikme(1.16, .075, .075, (yn * 2.44, y - .12, zz), yosun=ys)
            k.kiris(3.06, .055, .085, (yn * 2.44, y + 1.02, 0), roty(PI / 2), yosun=ys); k.tahta(3.0, .10, .024, (yn * 2.40, y + .54, 0), roty(PI / 2) @ rotx(PI / 2), yosun=ys)
            for zz in (-1.46, 1.46): k.kiris(.86, .05, .07, (yn * 2.04, y + 1.00, zz), yosun=ys); k.tahta(.84, .09, .024, (yn * 2.04, y + .54, zz), rotx(PI / 2), yosun=ys)
    # girişler: çatkı, tabela tahtası, kapalı yarıda tahtalar; asılı fenerlerin kolları
    for s, z in ((-1, -.8), (1, .8)):
        x = s * 2.62
        for q in (-.72, .72): k.dikme(2.42, .12, .12, (x, -.06, z + q), 'kereste2')
        k.kiris(1.70, .14, .14, (x, 2.40, z), roty(PI / 2), 'kereste2'); [k.tahta(1.5, .205, .046, (x, 2.615 + i * .21, z), roty(PI / 2) @ rotx(PI / 2), 'kereste2', egri=.2) for i in range(2)]; [k.dikme(.46, .05, .03, (x - s * .035, 2.46, z + q)) for q in (-.5, .5)]
        for i in range(5): k.tahta(1.56, .19, .030, (s * 2.60 + R(-.008, .008), .26 + i * .47, -z), roty(PI / 2 + R(-.02, .02)) @ rotx(PI / 2 + R(-.03, .03)) @ roty(R(-.05, .05)), yosun=ys)
        with k.yerde((s * 2.2, 1.97, z), .4): k.gemici_feneri(asili=True)
        k.arada((s * 2.66, 2.42, z), (s * 2.14, 2.44, z), .05, .05, 'demir') if s < 0 else k.zincir([(s * 2.2, 2.30, z), (s * 2.2, 2.50, z)], .003, .03)
        if s < 0: k.hortum([(s * 2.2, 2.42, z), (s * 2.2, 2.33, z)], .004, 'demir'); k.arada((s * 2.58, 2.24, z), (s * 2.34, 2.42, z), .03, .03, 'demir')
    # kabin döşemesi, altındaki kirişler
    k.doseme(-2.72, 2.72, -3.92, 1.72, UST, (.17, .25), 'kereste2', delik=[(-1.6, .85, .1, 1.48)], t=.045); [k.kiris(5.55, .10, .16, (x, UST - .125, -1.1), roty(PI / 2)) for x in (-2.55, -1.72, .95, 1.75, 2.55)]; [k.kiris(3.9, .10, .16, (x, UST - .125, -1.95), roty(PI / 2)) for x in (-.85, .05)]; [k.kiris(2.5, .06, .13, (-.38, UST - .11, z)) for z in (.04, 1.54)]
    # korkuluk duvarı, direkler, üst kuşak
    for a, L in (((-2.7, 1.7, 2.7, 1.7), 5.4), ((2.7, 1.7, 2.7, -3.9), 5.6), ((2.7, -3.9, -2.7, -3.9), 5.4), ((-2.7, -3.9, -2.7, 1.7), 5.6)): k.tahta_duvar(*a, UST - .28, 1.20, .07, yosun=ys); m = ((a[0] + a[2]) / 2, UST + .96, (a[1] + a[3]) / 2); k.kiris(L + .16, .17, .05, m, None if a[1] == a[3] else roty(PI / 2), 'kereste2', yosun=ys)
    for x in (-2.7, 0, 2.7):
        for z in (-3.9, -1.1, 1.7):
            if x or z != -1.1: k.dikme(1.38, .12, .12, (x, UST + .97, z), yosun=ys); [k.arada((x, UST + 1.92, z), (x + (d * .38 if abs(z + 1.1) > 1 else 0), UST + 2.26, z + (0 if abs(z + 1.1) > 1 else d * .38)), .06, .05) for d in (-1, 1) if abs(x + d * .38) <= 2.75 or abs(z + 1.1) < 1]
    for z in (-3.9, -1.1, 1.7): k.kiris(5.7, .13, .14, (0, UST + 2.29, z))
    for x in (-2.7, 2.7): k.kiris(5.9, .13, .14, (x, UST + 2.29, -1.1), roty(PI / 2))
    # merdiven ağzının korkuluğu: üç direk, kenarda da devam eder
    k.dikme(2.24, .10, .10, (.85, UST - .02, .1)); [k.dikme(.98, .07, .07, (x, UST - .02, .1)) for x in (-1.6, -.38)]; k.kiris(2.52, .06, .075, (-.38, UST + .92, .1)); k.tahta(2.4, .10, .024, (-.38, UST + .48, .1), rotx(PI / 2)); k.dikme(.98, .07, .07, (.85, UST - .02, 1.52)); k.kiris(1.46, .06, .075, (.85, UST + .92, .81), roty(PI / 2)); k.tahta(1.4, .10, .024, (.85, UST + .48, .81), roty(PI / 2) @ rotx(PI / 2))
    # kapak ipi: iki makara, direkte kelepçe ve sarılı ip
    k.kiris(5.4, .10, .12, (0, UST + 2.20, .1))
    for x in (-.38, .80): k.kutu(.045, .15, .06, (x, UST + 2.085, .1), None, 'demir', pah=.006); k.torna([(.012, -.016), (.050, -.016), (.040, 0), (.050, .016), (.012, .016)], (x, UST + 2.04, .1), rotx(PI / 2), 'pas', n=18)
    k.hortum([(-.38, UST + 2.09, .1), (.2, UST + 2.082, .1), (.80, UST + 2.09, .1)], .0105, 'halat', n=7); k.hortum([(.845, UST + 2.04, .08), (.862, UST + 1.6, .045), (.862, UST + 1.20, .036)], .0105, 'halat', n=7); k.hortum([(.862, UST + 1.19, .036), (.862, UST + 1.11, .036), (.862, UST + 1.03, .036)], .012, 'demir', n=7); [k.cubuk((.862, UST + 1.11 + d, .045), (.862, UST + 1.11 + d, .015), .010, 'demir') for d in (-.03, .03)]
    for i in range(6): k.hortum([(.862 + math.sin(t) * (.055 + i * .006), UST + .90 + math.cos(t) * (.20 + i * .008), .030 - i * .004) for t in np.linspace(0, TAU, 20)], .0095, 'halat', n=6)
    with k.parca('kapak', (-.38, UST + .03, 1.46)): # menteşe z=0, kapak -z'ye
        for i in range(8): k.tahta(1.34, .296, .034, (-1.05 + i * .30, .004, -.67), roty(PI / 2), 'kereste2', egri=.3)
        for z in (-.16, -.67, -1.18): k.tahta(2.34, .12, .03, (0, -.028, z), None, 'kereste')
        for x in (-.85, .85): k.kutu(.05, .008, .52, (x, .026, -.26), None, 'pas', pah=.002); k.cubuk((x - .05, .01, 0), (x + .05, .01, 0), .014, 'demir'); [k.civi((x, .030, z), r=.010) for z in (-.1, -.25, -.42)]
        k.kutu(.14, .008, .08, (0, .026, -1.26), None, 'demir', pah=.002); k.hortum([(math.sin(a) * .042, .032 + math.cos(a) * .042 + .02, -1.26) for a in np.linspace(0, TAU, 17)], .0075, 'demir', n=7); k.hortum([(-.62, .03, -1.18), (-.62, .07, -1.20), (-.82, .07, -1.20), (-.82, .03, -1.18)], .008, 'demir', n=7)
    # yön masası
    with k.yerde((.7, UST, -1.7)):
        for i in range(3): a = i / 3 * TAU + .5; k.arada((math.cos(a) * .40, 0, math.sin(a) * .40), (math.cos(a) * .10, .62, math.sin(a) * .10), .07, .07, 'kereste2')
        k.torna([(.0, .30), (.085, .30), (.095, .34), (.075, .40), (.075, .80), (.10, .86), (.16, .91), (0, .91)], (0, 0, 0), None, 'kereste2', n=18); k.torna([(0, .91), (.44, .91), (.47, .925), (.475, .945), (.47, .966), (.445, .971), (0, .971)], (0, 0, 0), None, 'kereste2', n=44)
    with k.parca('nisan', (.7, UST + 1.0, -1.7)):
        k.kutu(.028, .016, .88, (0, 0, 0), None, 'pirinc', pah=.004); k.torna([(0, .03), (.03, .026), (.036, .010), (.036, -.008)], (0, 0, 0), None, 'pirinc', n=20); k.kutu(.030, .15, .006, (0, .075, .42), None, 'pirinc', pah=.002); k.kutu(.0045, .10, .008, (0, .085, .42), None, 'karanlik', pah=.0005); [k.cubuk((s * .02, .008, -.42), (s * .02, .16, -.42), .004, 'pirinc') for s in (-1, 1)]; k.cubuk((-.022, .16, -.42), (.022, .16, -.42), .004, 'pirinc'); k.cubuk((0, .01, -.42), (0, .16, -.42), .0012, 'demir', n=4)
    # kilitli dolap: içi boş, iki raflı; kapağı ayrı
    with k.yerde((2.3, UST, -3.55)):
        w, h, d, t = .60, 1.2, .42, .014
        for x in (-1, 1): k.kutu(t, h, d, (x * (w / 2 - t / 2), h / 2, 0), None, 'boya_g', pah=.003)
        for y in (t / 2 + .04, h - t / 2): k.kutu(w - t * 2, t, d, (0, y, 0), None, 'boya_g', pah=.003)
        k.kutu(w - .02, h - .02, t, (0, h / 2, -d / 2 + t / 2), None, 'boya_g', pah=.003); [k.kutu(w - t * 2, .010, d - .05, (0, y, -.01), None, 'boya_g', pah=.002) for y in (.42, .82)]; k.kutu(w, .06, .03, (0, .03, d / 2 - .02), None, 'boya_g', pah=.004)
        with k.yerde((-.12, .062, .0), .2): k.kutu(.26, .16, .18, (0, .08, 0), None, 'boya_k', pah=.012); k.kutu(.10, .018, .02, (0, .165, .05), None, 'celik', pah=.003)
        with k.yerde((.14, .425, -.02), -.2): [k.kutu(.20 - i * .01, .024, .26, (0, .012 + i * .025, 0), roty(R(-.1, .1)), ('kagit', 'boya_k', 'boya_y')[i % 3], pah=.003) for i in range(4)]
        with k.yerde((-.13, .425, .02), .3): [k.torna([(0, 0), (.030, 0), (.034, .02), (.026, .07), (.022, .13), (.028, .14), (.026, .155), (0, .15)], (x, .035, -.07), rotx(PI / 2), 'siyah', n=14) for x in (-.036, .036)]; k.cubuk((-.03, .035, .0), (.03, .035, .0), .010, 'siyah') # dürbün
    with k.parca('dolap', (2.01, UST + .6, -3.33)):
        k.kutu(.575, 1.13, .018, (.29, .02, .004), None, 'boya_g', pah=.005); k.kutu(.47, 1.00, .006, (.29, .02, .015), None, 'boya_g', pah=.003); k.kutu(.34, .12, .012, (.27, .10, .018), None, 'celik', pah=.003); [k.torna([(.038, 0), (.038, .010), (.034, .014), (.030, .026), (.012, .028), (0, .028)], (.18 + i * .09, .10, .022), rotx(PI / 2), 'pirinc', n=22, ovl=lambda a: 1 + .035 * math.cos(a * 14)) for i in range(3)]; k.hortum([(.49, -.04, .015), (.49, -.04, .05), (.49, -.18, .05), (.49, -.18, .015)], .008, 'celik', n=7); [k.cubuk((.0, y - .05, .004), (.0, y + .05, .004), .011, 'demir') for y in (-.40, .44)]
    # siren: tahta kasa üstünde elle çevrilen gövde
    with k.yerde((-2.2, UST, -3.5)):
        k.kasa(.70, .68, .50, 'kereste2'); k.kutu(.30, .05, .24, (0, .725, .03), None, 'demir', pah=.008); k.kutu(.10, .10, .16, (0, .79, .04), None, 'demir', pah=.012); P = [(0, -.17), (.15, -.17), (.165, -.155), (.17, -.05)]; P += [(.17, .0), (.158, .012), (.140, .06), (.150, .075), (.105, .17), (.0, .175)]; k.torna(P, (0, .90, .05), rotx(-PI / 2) @ rotx(PI), 'boya_k', n=30); [k.kutu(.008, .016, .095, (math.cos(a) * .1665, .90 + math.sin(a) * .1665, -.028), rotz(a), 'karanlik', pah=.001) for a in np.arange(14) / 14 * TAU]; k.torna([(.04, 0), (.044, .03), (.03, .05)], (.165, .90, .20), rotz(-PI / 2), 'demir', n=14); k.cubuk((.17, .90, .20), (.20, .90, .20), .012, 'celik')
    with k.parca('siren', (-2.0, UST + .9, -3.3)): k.arada((0, -.03, 0), (0, .225, 0), .028, .010, 'demir', yukari=(1, 0, 0)); k.torna([(.018, -.010), (.022, -.008), (.022, .012), (0, .014)], (0, 0, 0), rotz(-PI / 2), 'demir', n=12); k.cubuk((0, .21, 0), (.115, .21, 0), .008, 'celik'); k.torna([(.012, .02), (.018, .035), (.019, .09), (.014, .108), (0, .11)], (0, .21, 0), rotz(-PI / 2), 'kereste2', n=14)
    # tabure, uyku tulumu, erzak, lamba şapkası, direkteki harita
    with k.yerde((1.6, UST, -2.6)): [k.cubuk((x * .19, 0, z * .19), (x * .14, .43, z * .14), .017, 'kereste2') for x in (-1, 1) for z in (-1, 1)]; k.torna([(0, .425), (.20, .425), (.21, .435), (.21, .455), (.20, .465), (0, .465)], (0, 0, 0), None, 'kereste2', n=26); [k.cubuk((-.17, .15, z * .17), (.17, .15, z * .17), .010, 'kereste2') for z in (-1, 1)]
    with k.yerde((-2.28, UST, -1.75), .04): k.minder(.62, .11, 1.85, (0, .05, 0), None, 'bez2', (.35, .55, .25), .02, (28, 18), .02, .5); k.minder(.40, .12, .26, (0, .13, -.72), None, 'cuval', (.5, .7, .5), .012, (22, 12), .03, .8)
    for i, (x, z) in enumerate(((-2.40, -.52), (-2.28, -.50), (-2.44, -.40), (-1.94, -.98))):
        with k.yerde((x, UST + (.036 if i == 3 else 0), z), i, rotx(PI / 2) if i == 3 else np.eye(3)): k.konserve(.036, .10, ('pas', 'boya_k')[i % 2])
    k.torna([(.02, .10), (.03, .09), (.11, .02), (.108, .014), (.02, .084)], (.7, UST + 2.09, -1.0), None, 'boya_y', n=22); k.cubuk((.7, UST + 2.18, -1.0), (.7, UST + 2.25, -1.08), .005, 'siyah')
    for x, z, a in ((2.0, 1.9, 1.2), (-2.1, 2.3, .4), (3.2, -2.2, 2.0)): k.kaya(R(.2, .35), (x, .04, z), (1.2, .7, 1), roty(a), yosun=.7)
    # çatı ayrı düğüm: kendi çerçevesi 1.1 m geride
    with k.parca('cati', (0, 0, -1.1)): k.cati_kaplama(5.4, 5.6, UST + 2.3, .42, .55, 'sac', .4); [k.alinlik(x, 5.6, UST + 2.34, .42, 'kereste', .08, s) for x, s in ((-2.72, -1), (2.72, 1))]
    return M
if __name__ == '__main__': kur().bitir()
