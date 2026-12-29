"""Yangın gözetleme kulesi: altı kol merdiven, tepede kepenkli kabin, içinde Ozan'ın eşyaları ve elle çevrilen büyük siren.
Merdiven, döşeme, kapak, yön masası ve dolabın ölçüleri src/oyun/yer/kule.js ile aynıdır."""
from esyalar import *
KAT, CIK, BAS, UST = 6, 2.6, 13, 15.6
DOGU, BATI, GUNEY, KUZEY = 2.7, -2.7, 1.7, -3.9
SX, SZ, SA = -1.72, -3.02, .436 # sirenin yeri ve dönüşü: borusu kuzeybatıya, vadiye bakar
def don_y(d, y): d, y = np.asarray(d, np.float32), np.asarray(y, np.float32); return np.stack([d, y, np.cross(d, y)], 1)

# ---------- ayaklar ----------
def gergi(k, a, b, n):
    """İki uç arasında çelik gergi: uçlarda kulak, ortada germe somunu"""
    a, b, n = (np.asarray(v, np.float32) for v in (a, b, n)); d = (b - a) / np.linalg.norm(b - a); k.cubuk(a, b, .013, 'demir', n=6, ton=.4); m = a * .58 + b * .42; D = don_y(d, n)
    for y in (-.022, .022): k.kutu(.26, .010, .016, tuple(m + D[:, 2] * y), D, 'pas', pah=.003)
    for q in (-1, 1): k.torna([(.0, -.022), (.026, -.022), (.026, .022), (0, .022)], tuple(m + d * .135 * q), D @ rotz(-PI / 2), 'pas', n=6)
    for p, s in ((a, 1), (b, -1)): k.kutu(.20, .012, .075, tuple(p + d * .06 * s), D, 'pas', pah=.003); k.torna([(.018, -.02), (.018, .02), (0, .022)], tuple(p + d * .02 * s), D, 'demir', n=6)
def iskelet(k, ys):
    A = [(-2.55, -1.65, 1), (2.55, -1.65, 1), (2.55, 1.65, 1), (-2.55, 1.65, 1), (-2.55, -3.7, 0), (2.55, -3.7, 0)]
    for x, z, ana in A:
        e = .28 if ana else .22
        # beton ayak, çelik pabuç, ankraj cıvataları
        k.tas_blok(.78, .46, .78, (x, -.02, z), roty(R(-.05, .05)), 'beton', yosun=.55); k.kutu(e + .16, .018, e + .16, (x, .222, z), None, 'pas', pah=.004)
        for q in (-1, 1): k.kutu(.014, .40, e + .02, (x + q * (e / 2 + .008), .42, z), None, 'pas', pah=.003); [k.civi((x + q * (e / 2 + .016), y, z + w), (q, 0, 0), .022) for y in (.34, .52) for w in (-.07, .07)]
        for u in (-1, 1): [k.cubuk((x + u * (e / 2 + .05), .20, z + w * (e / 2 + .05)), (x + u * (e / 2 + .05), .27, z + w * (e / 2 + .05)), .013, 'demir', n=6) for w in (-1, 1)]
        k.dikme(UST - .30, e, e, (x, .22, z), yosun=ys)
        # ek yeri: iki yanda cıvatalı sac
        y = 7.15 if ana else 8.3
        for q in (-1, 1): k.kutu(.014, .74, .17, (x + q * (e / 2 + .006), y, z), None, 'pas', pah=.004); [k.civi((x + q * (e / 2 + .013), y + v, z + w), (q, 0, 0), .020) for v in (-.30, -.12, .12, .30) for w in (-.045, .045)]
        for i in range(1, KAT + (0 if ana else -1)): k.kutu(e + .03, .055, e + .03, (x, CIK * i - .42, z), None, 'pas', pah=.008)
    for i in range(1, KAT + 1):
        y = CIK * i - .19 if i < KAT else UST - .16
        for z, h in ((-1.65, .20), (1.65, .20), (-3.7, .17)):
            k.kiris(5.50, .13, h, (0, y, z), yosun=ys)
            for x in (-2.55, 2.55): [k.civi((x + a, y, z + math.copysign(.072, z)), (0, 0, math.copysign(1, z)), .024) for a in (-.07, .07)]
        for x in (-2.55, 2.55): k.kiris(5.65, .13, .17, (x, y - .17, -1.02), roty(PI / 2), yosun=ys)
    for i in range(KAT): # her göz iki gergiyle bağlı: merdiven görünür kalır
        y0, y1 = CIK * i + (.52 if i == 0 else .02), CIK * (i + 1) - .40
        for z, d in ((-1.65, -.155), (1.65, .155)): gergi(k, (-2.42, y0, z + d), (2.42, y1, z + d), (0, 0, 1)); gergi(k, (2.42, y0, z + d * 1.18), (-2.42, y1, z + d * 1.18), (0, 0, 1))
        if i % 2 == 0 or i > 3: gergi(k, (-2.44, y0, -3.83), (2.44, y1, -3.83), (0, 0, 1))
        if i % 2 or i > 3: gergi(k, (2.44, y0, -3.86), (-2.44, y1, -3.86), (0, 0, 1))
        for x in (-2.55, 2.55):
            e = math.copysign(.155, x); gergi(k, (x + e, y0, -3.58), (x + e, y1, -1.80), (1, 0, 0)); gergi(k, (x + e * 1.18, y0, -1.80), (x + e * 1.18, y1, -3.58), (1, 0, 0))
            if i: a = 3.42 if i == 1 else y0; gergi(k, (x + e, a, -1.52), (x + e, y1, 1.52), (1, 0, 0)); gergi(k, (x + e * 1.18, a, 1.52), (x + e * 1.18, y1, -1.52), (1, 0, 0)) # ilk göz tabelanın üstünden başlar
    # döşemeyi taşıyan payandalar
    for x, z, ana in A:
        s = math.copysign(1, x); k.arada((x, UST - 1.45, z), (x - s * 1.05, UST - .28, z), .12, .12, yukari=(0, 0, 1), yosun=ys); (k.arada((x, UST - 1.35, z), (x, UST - .36, z + (1 if z < 0 else -1) * .92), .11, .11, yukari=(1, 0, 0), yosun=ys) if ana else None)

# ---------- merdiven ----------
def merdiven(k, ys):
    for i in range(KAT):
        yn = -1 if i % 2 else 1; z = -.78 if yn > 0 else .78; y0 = i * CIK; Y = lambda x: y0 + (x * yn + 1.6) / 3.2 * CIK
        for j in range(BAS):
            x = yn * (-1.6 + 3.2 * (j + .5) / BAS); y = y0 + (j + 1) * CIK / BAS; k.tahta(1.30, .285, .046, (x, y - .023, z), roty(PI / 2 + R(-.008, .008)), 'kereste2', yosun=ys * .6, egri=.5)
            k.kutu(.018, .012, 1.24, (x - yn * .130, y + .001, z), None, 'demir', pah=.002, ton=.5) # burun sacı
            for s in (-1, 1): k.kutu(.20, .010, .05, (x, y - .052, z + s * .585), None, 'pas', pah=.002); k.kutu(.20, .06, .008, (x, y - .080, z + s * .612), None, 'pas', pah=.002)
        for s in (-1, 1): # limon kirişi, küpeşte, dikmeler
            zz = z + s * .645; k.arada((yn * -1.80, Y(yn * -1.80) - .02, zz), (yn * 1.74, Y(yn * 1.74) - .09, zz), .27, .055, yukari=(0, 0, 1), yosun=ys); P = [yn * v for v in (-1.66, -.60, .50, 1.60)]
            for x in P: k.dikme(1.14, .065, .075, (x, Y(x) - .10, zz + s * .055), yosun=ys); [k.civi((x, Y(x) + q, zz + s * .095), (0, 0, s), .013) for q in (-.02, .10)]
            k.arada((P[0] - yn * .06, Y(P[0] - yn * .06) + 1.02, zz + s * .055), (P[-1] + yn * .06, Y(P[-1] + yn * .06) + 1.02, zz + s * .055), .085, .05, yosun=ys); k.arada((P[0], Y(P[0]) + .54, zz + s * .10), (P[-1], Y(P[-1]) + .54, zz + s * .10), .09, .024, tur='tahta', yukari=(0, 0, 1), yosun=ys)
        if i < KAT - 1: # sahanlık
            lx, y = yn * 2.03, y0 + CIK; k.doseme(min(yn * 1.55, yn * 2.50), max(yn * 1.55, yn * 2.50), -1.55, 1.55, y, (.17, .24), 'kereste2', False, t=.042, yosun=ys); [k.kiris(3.34, .09, .13, (x, y - .11, 0), roty(PI / 2), yosun=ys) for x in (yn * 1.60, yn * 2.05, yn * 2.44)]
            for zz in (-1.46, 0, 1.46): k.dikme(1.16, .075, .075, (yn * 2.44, y - .12, zz), yosun=ys)
            k.kiris(3.06, .055, .085, (yn * 2.44, y + 1.02, 0), roty(PI / 2), yosun=ys); k.tahta(3.0, .10, .024, (yn * 2.40, y + .54, 0), roty(PI / 2) @ rotx(PI / 2), yosun=ys)
            for zz in (-1.46, 1.46): k.kiris(.86, .05, .07, (yn * 2.04, y + 1.00, zz), yosun=ys); k.tahta(.84, .09, .024, (yn * 2.04, y + .54, zz), rotx(PI / 2), yosun=ys)
def girisler(k, ys):
    """Çatkı, üstünde küçük saçak, tabela tahtası; kapalı yarıda tahtalar, asılı fenerler"""
    for s, z in ((-1, -.8), (1, .8)):
        x = s * 2.62
        for q in (-.72, .72): k.dikme(2.42, .13, .13, (x, -.06, z + q), 'kereste2'); k.arada((x, 1.98, z + q), (x, 2.36, z + q - math.copysign(.34, q)), .07, .07, 'kereste2', yukari=(1, 0, 0))
        k.kiris(1.80, .15, .15, (x, 2.40, z), roty(PI / 2), 'kereste2'); [k.tahta(1.5, .205, .046, (x, 2.615 + i * .21, z), roty(PI / 2) @ rotx(PI / 2), 'kereste2', egri=.2) for i in range(2)]; [k.dikme(.52, .05, .03, (x - s * .035, 2.46, z + q)) for q in (-.5, .5)]
        k.egik(1.72, .52, (x + s * .10, 3.06, z), don_y((0, 0, -s), (s * .38, .925, 0)), 'sac', .5, False); [k.arada((x - s * .03, 2.86, z + q), (x + s * .30, 2.99, z + q), .04, .05, 'kereste2') for q in (-.7, .7)]
        for i in range(5): k.tahta(1.56, .19, .030, (s * 2.60 + R(-.008, .008), .26 + i * .47, -z), roty(PI / 2 + R(-.02, .02)) @ rotx(PI / 2 + R(-.03, .03)) @ roty(R(-.05, .05)), yosun=ys)
        with k.yerde((s * 2.2, 1.97, z), .4): k.gemici_feneri(asili=True) # gemici feneri
        k.arada((s * 2.66, 2.42, z), (s * 2.14, 2.44, z), .05, .05, 'demir') if s < 0 else k.zincir([(s * 2.2, 2.30, z), (s * 2.2, 2.50, z)], .003, .03)
        if s < 0: k.hortum([(s * 2.2, 2.42, z), (s * 2.2, 2.33, z)], .004, 'demir'); k.arada((s * 2.58, 2.24, z), (s * 2.34, 2.42, z), .03, .03, 'demir')
    # kuzey ayağında kum kovaları
    k.tahta(1.10, .16, .03, (-1.62, 1.30, -3.86), rotx(PI / 2), 'kereste2')
    for i in range(3):
        x = -2.0 + i * .36; k.hortum([(x, 1.33, -3.88), (x, 1.32, -3.95), (x, 1.26, -3.97), (x, 1.27, -4.0)], .006, 'demir', n=6)
        with k.yerde((x, .86, -4.0), PI / 2 + R(-.2, .2)): k.kova(.135, .25, 'boya_k', PI / 2 - .05); k.torna([(0, .215), (.125, .208)], (0, 0, 0), None, 'toprak', n=14) # kum kovası

# ---------- kabin ----------
def kepenk(k, orta, n, en, aci, boy=1.08):
    """Üstten menteşeli, dışa açılan tahta kepenk. n: dışarısı, aci: yataydan yukarı (radyan)"""
    n = np.asarray(n, np.float32); z = n * math.cos(aci) + np.array([0, math.sin(aci), 0]); y = -n * math.sin(aci) + np.array([0, math.cos(aci), 0]); D = np.stack([np.cross(y, z), y, z], 1); o = np.asarray(orta, np.float32); yer = lambda a, b, c: tuple(o + D @ np.array([a, b, c], np.float32)); m = round(en / .21); e = en / m
    for i in range(m): k.tahta(boy + R(-.012, .012), e - .006, .024, yer(-en / 2 + e * (i + .5), 0, boy / 2), D @ roty(PI / 2), yosun=.25, egri=.6)
    for v in (.16, boy - .17): k.tahta(en - .06, .10, .026, yer(0, -.025, v), D, 'kereste2', yosun=.1)
    k.arada(yer(-en * .42, -.027, .24), yer(en * .42, -.027, boy - .25), .09, .024, 'kereste2', tur='tahta', yukari=tuple(y))
    for x in (-en * .36, en * .36):
        k.kutu(.045, .007, .40, yer(x, .016, .17), D, 'pas', pah=.002); [k.civi(yer(x, .021, v), tuple(y), .011) for v in (.08, .20, .32)]; k.cubuk(yer(x - .05, .012, -.02), yer(x + .05, .012, -.02), .013, 'demir')
        k.cubuk(tuple(np.array([0, UST + 1.03, 0]) + (o + D[:, 0] * x + n * .02) * [1, 0, 1]), yer(x, -.04, boy * .72), .0095, 'demir', n=6) # destek çubuğu
def kabin(k, ys):
    k.doseme(-2.76, 2.76, -3.96, 1.76, UST, (.17, .25), 'kereste2', delik=[(-1.6, .85, .1, 1.48)], t=.045); [k.kiris(6.10, .11, .17, (x, UST - .13, -1.1), roty(PI / 2), yosun=ys) for x in (-2.55, -1.72, .95, 1.75, 2.55)]; [k.kiris(3.95, .11, .17, (x, UST - .13, -2.12), roty(PI / 2)) for x in (-.85, .05)]; [k.kiris(2.5, .06, .13, (-.38, UST - .11, z)) for z in (.04, 1.54)]
    # korkuluk duvarı, eteği ve geniş denizliği
    for a, L in (((BATI, GUNEY, DOGU, GUNEY), 5.4), ((DOGU, GUNEY, DOGU, KUZEY), 5.6), ((DOGU, KUZEY, BATI, KUZEY), 5.4), ((BATI, KUZEY, BATI, GUNEY), 5.6)):
        k.tahta_duvar(*a, UST - .28, 1.22, .07, yosun=ys); m = np.array([(a[0] + a[2]) / 2, 0, (a[1] + a[3]) / 2]); n = (m - [0, 0, -1.1]) / np.linalg.norm(m - [0, 0, -1.1]); D = np.eye(3) if a[1] == a[3] else roty(PI / 2)
        for y, w, h, c in ((UST - .27, .05, .15, .055), (UST + .10, .03, .12, -.048)): k.kiris(L + (.16 if c > 0 else -.12), w, h, tuple(m + n * c + [0, y, 0]), D, 'kereste2', yosun=ys)
        for i in range(2): k.tahta(L + .30, .125, .040, tuple(m + n * (-.036 + i * .13) + [0, UST + .985, 0]), D, 'kereste2', yosun=ys * .5, egri=.4)
    # direkler, başlıklar, üst kuşak ve alın tahtaları
    for x in (BATI, 0, DOGU):
        for z in (KUZEY, -1.1, GUNEY):
            if x or z != -1.1: e = .15 if x and z != -1.1 else .12; k.dikme(1.62, e, e, (x, UST + .97, z), yosun=ys)
    for z in (KUZEY, -1.1, GUNEY): k.kiris(5.75, .13, .15, (0, UST + 2.32, z))
    for x in (BATI, DOGU): k.kiris(5.95, .13, .15, (x, UST + 2.32, -1.1), roty(PI / 2))
    for x in (BATI, DOGU): [k.tahta(5.62, .10, .024, (x + math.copysign(.035, x), UST + 2.45 + i * .10, -1.1), roty(PI / 2) @ rotx(PI / 2), yosun=ys) for i in range(2)]; k.kiris(5.8, .10, .10, (x, UST + 2.62, -1.1), roty(PI / 2))
    for z in (KUZEY, GUNEY): [k.tahta(5.42, .10, .024, (0, UST + 2.45 + i * .10, z + math.copysign(.035, z)), rotx(PI / 2), yosun=ys) for i in range(2)]; k.kiris(5.6, .10, .10, (0, UST + 2.62, z))
    # kepenkler: sirenin gözünde yok, borusu oradan çıkar; güneybatıdaki kopmuş, ayrı parça
    for x in (-1.35, 1.35):
        if x > 0: kepenk(k, (x, UST + 2.25, KUZEY - .08), (0, 0, -1), 2.46, R(-.24, -.16)); kepenk(k, (x, UST + 2.25, GUNEY + .08), (0, 0, 1), 2.46, -.30)
    for z in (-2.5, .3): kepenk(k, (BATI - .08, UST + 2.25, z), (-1, 0, 0), 2.56, R(-.26, -.16)); kepenk(k, (DOGU + .08, UST + 2.25, z), (1, 0, 0), 2.56, R(-.26, -.16))
    with k.parca('kepenk', (-2.52, UST + 2.23, 1.88)): # tek menteşeye asılı kalmış: rüzgârda sallanır
        for i in range(11): k.tahta(1.08 + R(-.012, .012), .215, .024, (.03 + .222 * i, -.55, 0), don_y((0, 1, 0), (0, 0, 1)), yosun=.3, egri=.8) if i != 7 else None
        for y in (-.17, -.90): k.tahta(2.42, .10, .026, (1.14, y, -.025), rotx(PI / 2), 'kereste2')
        k.arada((.10, -.24, -.027), (2.20, -.84, -.027), .09, .024, 'kereste2', tur='tahta', yukari=(0, 0, 1)); k.kutu(.045, .40, .007, (.06, -.17, .016), None, 'pas', pah=.002); k.kutu(.045, .40, .007, (2.05, -.15, .016), rotz(.25), 'pas', pah=.002)
    # merdiven ağzının korkuluğu
    k.dikme(2.24, .11, .11, (.85, UST - .02, .1)); [k.dikme(.98, .075, .075, (x, UST - .02, .1)) for x in (-1.6, -.38)]; k.kiris(2.52, .07, .08, (-.38, UST + .92, .1)); k.tahta(2.4, .10, .024, (-.38, UST + .48, .1), rotx(PI / 2)); k.dikme(.98, .075, .075, (.85, UST - .02, 1.52)); k.kiris(1.46, .07, .08, (.85, UST + .92, .81), roty(PI / 2)); k.tahta(1.4, .10, .024, (.85, UST + .48, .81), roty(PI / 2) @ rotx(PI / 2))
    # kapak ipi: iki makara, direkte kelepçe ve sarılı ip
    k.kiris(5.4, .10, .12, (0, UST + 2.20, .1))
    for x in (-.38, .80): k.kutu(.045, .15, .06, (x, UST + 2.085, .1), None, 'demir', pah=.006); k.torna([(.012, -.016), (.050, -.016), (.040, 0), (.050, .016), (.012, .016)], (x, UST + 2.04, .1), rotx(PI / 2), 'pas', n=18)
    k.hortum([(-.38, UST + 2.09, .1), (.2, UST + 2.082, .1), (.80, UST + 2.09, .1)], .0105, 'halat', n=7); k.hortum([(.845, UST + 2.04, .08), (.862, UST + 1.6, .045), (.862, UST + 1.20, .036)], .0105, 'halat', n=7); k.hortum([(.862, UST + 1.19, .036), (.862, UST + 1.11, .036), (.862, UST + 1.03, .036)], .012, 'demir', n=7); [k.cubuk((.862, UST + 1.11 + d, .045), (.862, UST + 1.11 + d, .015), .010, 'demir') for d in (-.03, .03)]
    for i in range(6): k.hortum([(.862 + math.sin(t) * (.055 + i * .006), UST + .90 + math.cos(t) * (.20 + i * .008), .030 - i * .004) for t in np.linspace(0, TAU, 20)], .0095, 'halat', n=6)
    with k.parca('kapak', (-.38, UST + .03, 1.46)): # menteşe z=0, kapak -z'ye
        for i in range(8): k.tahta(1.34, .296, .036, (-1.05 + i * .30, .004, -.67), roty(PI / 2), 'kereste2', egri=.3)
        for z in (-.16, -.67, -1.18): k.tahta(2.34, .12, .032, (0, -.029, z), None, 'kereste')
        for x in (-.85, .85): k.kutu(.055, .009, .62, (x, .027, -.31), None, 'pas', pah=.002); k.cubuk((x - .05, .01, 0), (x + .05, .01, 0), .015, 'demir'); [k.civi((x, .032, z), r=.012) for z in (-.1, -.25, -.40, -.55)]
        k.kutu(2.30, .009, .05, (0, .026, -1.24), None, 'pas', pah=.002); k.kutu(.14, .008, .08, (0, .032, -1.26), None, 'demir', pah=.002); k.hortum([(math.sin(a) * .042, .032 + math.cos(a) * .042 + .02, -1.26) for a in np.linspace(0, TAU, 17)], .0075, 'demir', n=7); k.hortum([(-.62, .03, -1.18), (-.62, .07, -1.20), (-.82, .07, -1.20), (-.82, .03, -1.18)], .008, 'demir', n=7)
        for i in range(4): x = .34 + i * .055; k.arada((x, -.0165, -.36 - i * .02), (x + .13, -.0165, -.92 + i * .05), .012 - abs(i - 1.5) * .002, .003, 'karanlik', yukari=(0, 1, 0)) # alttan atılmış pençe izi
def cati(k):
    """Dört yüzü birden inen saç çatı, tepede paratoner ve rüzgâr oku. Kendi çerçevesi kabinin ortası"""
    ye, ya, ax, az = UST + 2.44, UST + 3.92, 3.20, 3.30; T = np.array([0, ya, 0], np.float32)
    for n, W, b in (((0, 0, 1), 2 * ax, az), ((0, 0, -1), 2 * ax, az), ((1, 0, 0), 2 * az, ax), ((-1, 0, 0), 2 * az, ax)):
        n = np.asarray(n, np.float32); L = math.hypot(b, ya - ye); z = (n * b + [0, ye - ya, 0]) / L; y = (n * (ya - ye) + [0, b, 0]) / L; D = np.stack([np.cross(y, z), y, z], 1); yer = lambda u, v, c=0: tuple(T + D @ np.array([u, c, v], np.float32)); N = int(W / .0762) * 4; kv = R(0, 9)
        for k0, k1 in ((0, L * .50), (L * .47, L)): # oluklu saç, üçgen kesilmiş iki sıra
            V, U, F, son = [], [], [], None; m = 4; du = R(0, 9)
            for i in range(N + 1):
                x = -W / 2 + W * i / N; v0 = max(k0, L * abs(x) / (W / 2) - .02)
                if v0 > k1 - .01: son = None; continue
                ilk = len(V)
                for j in range(m + 1): q = v0 + (k1 + .06 - v0) * j / m; V.append((x, .0095 * math.sin(x / .0762 * TAU) + .012 * mn.noise((x * .8 + kv, q * 1.2, 1)) + .012 * (1 - (q - k0) / (k1 - k0)) + .012, q)); U.append((x + du, q))
                if son is not None: F += [(ilk + j, son + j, son + j + 1, ilk + j + 1) for j in range(m)]
                son = ilk
            k.M.ekle(V, F, U, 'sac', 'sabit', T, D, None, .22); k.M.ekle(np.array(V) - [0, .003, 0], [f[::-1] for f in F], U, 'sac', 'sabit', T, D, None, 0)
        r = .20 # altında seyrek kaplama tahtası, mertekler
        for i in range(int(L / r)):
            v = L - r * (i + .5); w = W * v / L - .16
            if w > .3: k.tahta(w, r - .028, .020, yer(0, v, -.012), D, yosun=.05, egri=.3)
        for u in np.linspace(-W / 2, W / 2, 9)[1:-1]:
            v0 = L * abs(u) / (W / 2) + .10
            if L - v0 > .3: k.arada(yer(u, v0, -.075), yer(u, L - .03, -.075), .065, .10, yukari=tuple(y))
        k.tahta(W + .03, .16, .026, yer(0, L + .010, -.045), D @ rotx(PI / 2), 'kereste2', yosun=.3)
    for x in (-1, 1):
        for z in (-1, 1): c = (x * ax, ye, z * az); k.arada((x * .06, ya - .13, z * .06), (c[0] * .985, c[1] - .10, c[2] * .985), .09, .13); k.cubuk((0, ya + .015, 0), (c[0], c[1] + .03, c[2]), .042, 'sac', n=8); k.cubuk((0, ya + 1.55, 0), (c[0] * .86, ye + .24, c[2] * .86), .0045, 'demir', n=4)
    k.torna([(.30, -.12), (.17, .02), (.06, .13), (.045, .15), (.045, .22), (0, .22)], (0, ya, 0), None, 'sac', n=16); k.cubuk((0, ya - .1, 0), (0, ya + 2.05, 0), .021, 'demir', n=8, r2=.014); k.torna([(0, .34), (.004, .30), (.012, .06), (.024, .03), (.024, 0), (0, -.01)], (0, ya + 2.03, 0), None, 'pirinc', n=8); k.torna([(0, .06), (.05, .035), (.06, 0), (.05, -.035), (0, -.06)], (0, ya + 1.62, 0), None, 'pirinc', n=14)
    with k.yerde((0, ya + 1.12, 0), .5): # rüzgâr oku
        k.cubuk((-.42, 0, 0), (.46, 0, 0), .009, 'demir', n=6); k.M.ekle([(.44, -.07, .004), (.62, 0, .004), (.44, .07, .004), (.44, -.07, -.004), (.62, 0, -.004), (.44, .07, -.004)], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2)], [(0, 0)] * 6, 'pas', duz=True); k.kutu(.24, .20, .006, (-.46, 0, 0), None, 'pas', pah=.002); k.torna([(.028, -.03), (.028, .03)], (0, 0, 0), None, 'demir', n=10)
    [k.cubuk((-.26 * q, ya + .82, -.26 * (1 - q)), (.26 * q, ya + .82, .26 * (1 - q)), .006, 'demir', n=5) for q in (0, 1)]
def disari(k):
    # paratonerin bakır inişi, kelepçeleri
    x, z = DOGU + .16, KUZEY - .02; N = [(3.13, UST + 2.50, -4.33), (3.02, UST + 2.32, -4.20), (x, UST + 2.05, z - .10), (x, UST + 1.0, z - .16), (x, UST - .4, z - .03)] + [(2.70, UST - .9 - i * 1.4, -3.80) for i in range(11)] + [(2.72, .1, -3.86), (2.9, -.1, -4.1)]; k.hortum(N, .008, 'pirinc', n=5); [k.kutu(.05, .03, .03, (2.69, UST - 1.6 - i * 1.4, -3.80), None, 'pas', pah=.004) for i in range(10)]
    # telsiz anteni
    k.kutu(.07, .34, .05, (DOGU + .03, UST + 2.25, GUNEY + .13), None, 'pas', pah=.006); k.cubuk((DOGU + .03, UST + 1.95, GUNEY + .17), (DOGU + .16, UST + 5.0, GUNEY + .25), .011, 'siyah', n=6, r2=.004); [k.torna([(0, -.03), (.022, -.02), (.022, .02), (0, .03)], (DOGU + .03 + .0427 * (y - 1.95), UST + y, GUNEY + .17 + .026 * (y - 1.95)), None, 'siyah', n=8) for y in (2.7, 3.5)]
    # yük palangası: iki kepengin arasından sarkan ip, çengel ve sepet
    k.kiris(4.30, .11, .13, (0, UST + 2.46, -3.10), roty(PI / 2), 'kereste2'); k.kutu(.05, .16, .07, (0, UST + 2.33, KUZEY - 1.22), None, 'demir', pah=.006); k.torna([(.012, -.018), (.062, -.018), (.048, 0), (.062, .018), (.012, .018)], (0, UST + 2.25, KUZEY - 1.22), rotz(PI / 2), 'pas', n=18)
    k.hortum([(0, UST + 2.25, KUZEY - 1.16), (0, UST + 1.7, KUZEY - .75), (.02, UST + 1.06, KUZEY - .17)], .010, 'halat', n=6); k.hortum([(0, UST + 2.25, KUZEY - 1.28), (.004, 11.0, KUZEY - 1.28), (0, 5.62, KUZEY - 1.28)], .010, 'halat', n=6); k.hortum([(0, 5.62, KUZEY - 1.28), (0, 5.50, KUZEY - 1.28), (.05, 5.42, KUZEY - 1.28), (.03, 5.34, KUZEY - 1.28), (-.03, 5.37, KUZEY - 1.28)], .012, 'demir', n=6)
    with k.yerde((0, 4.62, KUZEY - 1.28), .3): # erzak sepeti
        k.kasa(.56, .34, .42, 'kereste'); [k.hortum([(a * .26, .30, b * .19), (0, .74, 0)], .007, 'halat', n=5) for a in (-1, 1) for b in (-1, 1)]
    for x, z, a in ((2.0, 2.0, 1.2), (-2.1, 2.3, .4), (3.3, -2.2, 2.0)): k.kaya(R(.2, .35), (x, .04, z), (1.2, .7, 1), roty(a), yosun=.7)

# ---------- içi ----------
def siren(k):
    """Elle çevrilen büyük yangın sireni: demir sehpa, dişli kutusu, volan, delikli davul, pencereden dışarı taşan boru.
    Kendi çerçevesi: davulun ortası x=z=0, boru -z'ye bakar; y döşemeden"""
    Y = 1.64; O = rotx(-PI / 2); S = lambda r, h, a: (math.cos(a) * r, Y + math.sin(a) * r, -h) # h: borunun ağzına doğru
    with k.yerde((SX, UST, SZ), SA): # siren
        # boru: içi dışı tek parça, ağzı kıvrık, üç çemberli
        B, r = .23, lambda s: .29 + .10 * s + .35 * (s / 1.5) ** 3
        P = [(.462, B - .02), (.450, B + .03), (.375, B + .09), (.312, B + .13)] + [(r(s) + .014, B + s) for s in np.linspace(.15, 1.48, 15)]; P += [(.812, B + 1.488), (.828, B + 1.508), (.818, B + 1.532), (.795, B + 1.534)] + [(r(s) - .006, B + s) for s in np.linspace(1.49, .12, 15)] + [(.25, B + .05), (.24, B - .08)]
        k.torna(P, (0, Y, 0), O, 'boya_k', n=48)
        for s in (.36, .74, 1.12): k.torna([(r(s) + .012, B + s - .026), (r(s) + .032, B + s - .021), (r(s + .024) + .032, B + s + .021), (r(s + .024) + .012, B + s + .026)], (0, Y, 0), O, 'demir', n=44)
        # davul: iki flanş, çevresinde on dört ses deliği
        k.torna([(0, -.245), (.430, -.245), (.454, -.236), (.462, -.216), (.462, .22)], (0, Y, 0), O, 'boya_k', n=48)
        for h, q in ((-.225, -1), (.215, 1)): k.torna([(.455, h - .020), (.500, h - .018), (.505, h), (.500, h + .018), (.455, h + .020)], (0, Y, 0), O, 'boya_k2', n=48); [k.torna([(0, .015), (.016, .012), (.017, -.01)], S(.481, h + q * .020, a), O @ rotx(0 if q > 0 else PI), 'celik', n=6) for a in np.arange(16) / 16 * TAU + .1]
        for a in np.arange(14) / 14 * TAU: D = rotz(a - PI / 2); k.kutu(.150, .014, .310, S(.462, -.005, a), D, 'boya_k2', pah=.005); k.kutu(.116, .014, .272, S(.4665, -.005, a), D, 'karanlik', pah=.002)
        # yatak, mil, dikey tahrik kolonu, dişli kutusu
        k.torna([(.20, 0), (.195, .024), (.13, .045), (.115, .10), (.07, .115), (0, .115)], (0, Y, .245), rotx(PI / 2), 'demir', n=26); k.cubuk((0, Y, .30), (0, Y, .56), .030, 'celik', n=12); k.kutu(.19, .21, .15, (0, Y - .02, .425), None, 'boya_g', pah=.022); k.cubuk((0, 1.06, .425), (0, Y - .10, .425), .054, 'boya_g', n=16); [k.torna([(.054, -.014), (.080, -.012), (.080, .012), (.054, .014)], (0, y, .425), None, 'demir', n=16) for y in (1.12, Y - .16)]
        k.kutu(.40, .36, .46, (0, .92, .54), None, 'boya_g', pah=.034); [k.kutu(.418, .020, .478, (0, y, .54), None, 'boya_g', pah=.007) for y in (.81, .92, 1.03)]; k.torna([(0, .040), (.028, .034), (.034, .006), (.034, -.01)], (.09, 1.10, .66), None, 'pirinc', n=12); k.torna([(0, .012), (.024, .009), (.024, -.005)], (0, .80, .77), rotx(PI / 2), 'pirinc', n=12)
        k.kutu(.22, .11, .006, (0, .955, .772), None, 'pirinc', pah=.002); [k.civi((x, y, .776), (0, 0, 1), .007) for x in (-.095, .095) for y in (.915, .995)] # yapım levhası
        for q in (-1, 1): k.torna([(.092, 0), (.086, .022), (.056, .036), (.046, .064), (.026, .064)], (q * .20, .92, .62), rotz(-q * PI / 2), 'demir', n=18)
        # sehpa: köşebentten iki çatal, bağlar, tabanlıklar
        kos = lambda a, b, g=.068: (k.arada(a, b, g, .010, 'pas', yukari=(0, 0, 1)), k.arada(np.array(a) + [0, 0, .030], np.array(b) + [0, 0, .030], .010, g, 'pas', yukari=(0, 0, 1)))
        for z in (-.30, .24):
            for q in (-1, 1): kos((q * .56, .02, z), (q * .36, Y - .31, z)); k.kutu(.19, .016, .19, (q * .56, .008, z), None, 'pas', pah=.003); [k.torna([(0, .026), (.014, .023), (.014, 0)], (q * .56 + a, .016, z + b), None, 'demir', n=6) for a in (-.066, .066) for b in (-.066, .066)]; k.kutu(.12, .19, .06, (q * .375, Y - .31, z + .01), rotz(q * .72), 'boya_k2', pah=.012)
            kos((-.51, .34, z), (.51, .34, z)); kos((-.425, 1.02, z), (.425, 1.02, z)); kos((-.50, .37, z), (.42, .99, z), .05)
        for q in (-1, 1): k.arada((q * .51, .34, -.30), (q * .51, .34, .24), .06, .06, 'pas'); k.arada((q * .43, 1.02, -.30), (q * .43, 1.02, .24), .06, .06, 'pas'); k.arada((q * .15, .71, .22), (q * .15, .71, .76), .055, .07, 'pas'); k.arada((q * .45, .69, .24), (q * .12, .70, .24), .06, .06, 'pas')
        k.arada((0, 0, .72), (0, .69, .72), .09, .09, 'pas'); k.kutu(.21, .014, .21, (0, .007, .72), None, 'pas', pah=.003); k.kutu(.42, .016, .14, (0, .735, .72), None, 'pas', pah=.003)
        # basınca kilitlenen ayak freni ve yağdanlık
        k.arada((.30, .05, .62), (.30, .10, .84), .05, .014, 'demir'); k.cubuk((.24, .06, .60), (.36, .06, .60), .012, 'demir'); k.torna([(0, 0), (.034, 0), (.036, .006), (.034, .050), (.012, .075), (.008, .10), (.003, .16)], (-.30, .355, .24), None, 'pas', n=14)
    c, q = math.cos(SA), math.sin(SA); w = lambda z, y: (SX + z * q, UST + y, SZ + z * c) # çerçeveden kabine
    with k.parca('siren', w(.62, .92), SA): # iki yanda kol: mil x boyunca, kollar karşılıklı
        k.cubuk((-.40, 0, 0), (.40, 0, 0), .025, 'celik', n=12)
        for q in (-1, 1): k.torna([(0, .036), (.050, .034), (.056, .014), (.056, -.036), (0, -.038)], (q * .42, 0, 0), rotz(-q * PI / 2), 'demir', n=16); k.arada((q * .44, -.08 * q, 0), (q * .44, .32 * q, 0), .062, .024, 'demir', yukari=(1, 0, 0)); k.torna([(0, .024), (.038, .022), (.038, -.022), (0, -.024)], (q * .44, .31 * q, 0), rotz(-q * PI / 2), 'demir', n=14); k.cubuk((q * .44, .31 * q, 0), (q * .66, .31 * q, 0), .013, 'celik', n=8); k.torna([(.018, .02), (.027, .036), (.030, .09), (.025, .165), (.018, .19), (0, .192)], (q * .455, .31 * q, 0), rotz(-q * PI / 2), 'kereste2', n=16)
    with k.parca('rotor', w(.56, Y), SA): # volan ve borunun boğazındaki pervane birlikte döner
        k.torna([(.360, -.038), (.425, -.046), (.444, -.036), (.444, .036), (.425, .046), (.360, .038), (.360, -.038)], (0, 0, 0), rotx(PI / 2), 'boya_k2', n=52); k.torna([(0, .076), (.062, .074), (.090, .050), (.094, -.058), (0, -.06)], (0, 0, 0), rotx(PI / 2), 'demir', n=22); k.torna([(0, .098), (.027, .092), (.032, .074)], (0, 0, 0), rotx(PI / 2), 'pirinc', n=14)
        for i in range(6): a = i / 6 * TAU; c, q = math.cos(a), math.sin(a); k.arada((c * .08, q * .08, 0), (c * .375, q * .375, 0), .074, .030, 'boya_k2', yukari=(0, 0, 1))
        k.torna([(.441, -.037), (.448, -.036), (.448, .036), (.441, .037)], (0, 0, 0), rotx(PI / 2), 'boya_s', n=8, aci=.42)
        for i in range(9): a = i / 9 * TAU; c, q = math.cos(a), math.sin(a); k.kutu(.190, .012, .14, (c * .145, q * .145, -.80), rotz(a) @ rotx(.5), 'celik', pah=.003)
        k.torna([(0, .13), (.038, .11), (.058, .065), (.064, 0), (0, 0)], (0, 0, -.88), rotx(-PI / 2), 'celik', n=18)
def yon_masasi(k):
    with k.yerde((.7, UST, -1.7)): # yön masası: döküm ayak, meşe tabla, çekmece
        for i in range(4): a = i / 4 * TAU + .785; c, s = math.cos(a), math.sin(a); k.hortum([(c * .07, .30, s * .07), (c * .16, .21, s * .16), (c * .27, .10, s * .27), (c * .36, .045, s * .36), (c * .40, .02, s * .40)], .030, 'boya_y', n=8, sivri=lambda t: 1.2 - .45 * t); k.torna([(0, .03), (.045, .026), (.050, 0)], (c * .40, 0, s * .40), None, 'boya_y', n=12)
        k.torna([(0, .10), (.07, .10), (.085, .16), (.080, .24), (.105, .30), (.080, .36), (.058, .44), (.055, .68), (.075, .74), (.13, .80), (.20, .835), (0, .84)], (0, 0, 0), None, 'boya_y', n=22); k.torna([(0, .84), (.455, .84), (.476, .850), (.480, .900), (.476, .955), (.462, .969), (.445, .971), (0, .971)], (0, 0, 0), None, 'kereste2', n=48); k.torna([(.476, .896), (.486, .900), (.488, .930), (.484, .958), (.474, .960)], (0, 0, 0), None, 'pirinc', n=48)
        k.kutu(.30, .070, .03, (0, .890, .472), None, 'kereste2', pah=.004); k.torna([(0, .022), (.013, .018), (.008, .004), (.008, 0)], (0, .890, .487), rotx(PI / 2), 'pirinc', n=10)
        k.hortum([(.20, .60, .10), (.22, .30, .16), (.21, .02, .30)], .006, 'pirinc', n=5); k.torna([(0, 0), (.016, .02), (.014, .05), (.004, .06)], (.21, 0, .30), None, 'pirinc', n=10) # çekül
    with k.parca('nisan', (.7, UST + 1.0, -1.7)):
        k.kutu(.030, .016, .88, (0, 0, 0), None, 'pirinc', pah=.004); k.torna([(0, .036), (.030, .032), (.040, .012), (.040, -.008)], (0, 0, 0), None, 'pirinc', n=20); k.kutu(.034, .16, .006, (0, .08, .42), None, 'pirinc', pah=.002); k.kutu(.0045, .11, .008, (0, .09, .42), None, 'karanlik', pah=.0005); [k.cubuk((s * .02, .008, -.42), (s * .02, .17, -.42), .004, 'pirinc') for s in (-1, 1)]; k.cubuk((-.022, .17, -.42), (.022, .17, -.42), .004, 'pirinc'); k.cubuk((0, .01, -.42), (0, .17, -.42), .0012, 'demir', n=4)
        k.torna([(.016, -.09), (.018, -.085), (.018, .085), (.016, .09), (0, .09)], (0, .055, 0), rotx(PI / 2), 'pirinc', n=14); k.kutu(.012, .04, .03, (0, .025, 0), None, 'pirinc', pah=.002) # dürbünlü nişan
def dolap(k):
    with k.yerde((2.3, UST, -3.55)): # kilitli dolap: içi boş, iki raflı; kapağı ayrı
        w, h, d, t = .60, 1.2, .42, .014
        for x in (-1, 1): k.kutu(t, h, d, (x * (w / 2 - t / 2), h / 2, 0), None, 'boya_g', pah=.003); [k.kutu(.006, .010, .20, (x * (w / 2 + .001), .92 + i * .030, 0), None, 'karanlik', pah=.001) for i in range(5)]
        for y in (t / 2 + .05, h - t / 2): k.kutu(w - t * 2, t, d, (0, y, 0), None, 'boya_g', pah=.003)
        k.kutu(w - .02, h - .02, t, (0, h / 2, -d / 2 + t / 2), None, 'boya_g', pah=.003); [k.kutu(w - t * 2, .010, d - .05, (0, y, -.01), None, 'boya_g', pah=.002) for y in (.42, .82)]; k.kutu(w, .07, .03, (0, .035, d / 2 - .02), None, 'boya_g', pah=.004); k.kutu(w + .03, .028, d + .03, (0, h + .012, .0), None, 'boya_g', pah=.008)
        with k.yerde((-.12, .062, .0), .2): k.kutu(.26, .16, .18, (0, .08, 0), None, 'boya_k', pah=.012); k.kutu(.10, .018, .02, (0, .165, .05), None, 'celik', pah=.003); [k.kutu(a, b, .004, (0, .085, .092), None, 'mermer', pah=.001) for a, b in ((.09, .028), (.028, .09))] # ilk yardım çantası
        with k.yerde((.14, .425, -.02), -.2): [k.kutu(.20 - i * .01, .024, .26, (0, .012 + i * .025, 0), roty(R(-.1, .1)), ('kagit', 'boya_k', 'boya_y')[i % 3], pah=.003) for i in range(4)] # dosyalar
        with k.yerde((.06, h + .026, -.02), .5): k.torna([(.150, 0), (.152, .006), (.130, .012), (.126, .06), (.105, .105), (.060, .132), (0, .140)], (0, 0, 0), None, 'boya_s', n=24, ovl=lambda a: 1 + .12 * abs(math.sin(a))); k.kutu(.028, .012, .24, (0, .137, 0), None, 'boya_s', pah=.005) # baret
        with k.yerde((-.19, h + .026, .04), .2): k.konserve(.045, .11, 'pas'); [k.cubuk((R(-.02, .02), .02, R(-.02, .02)), (R(-.045, .045), .17, R(-.045, .045)), .0035, ('boya_s2', 'boya_k2', 'kereste2')[i % 3], n=6) for i in range(4)] # kalemlik
    with k.parca('dolap', (2.01, UST + .6, -3.33)):
        k.kutu(.575, 1.12, .018, (.29, .02, .004), None, 'boya_g', pah=.005); [k.kutu(.47, a, .006, (.29, y, .015), None, 'boya_g', pah=.003) for y, a in ((-.29, .36), (.34, .34))]; [k.kutu(.26, .010, .008, (.29, .43 - i * .030, .019), rotx(.5), 'karanlik', pah=.001) for i in range(5)]; [k.kutu(.26, .010, .008, (.29, -.20 - i * .030, .019), rotx(.5), 'karanlik', pah=.001) for i in range(5)]
        k.kutu(.36, .13, .014, (.27, .10, .018), None, 'celik', pah=.004); [k.torna([(.038, 0), (.038, .010), (.034, .014), (.030, .026), (.012, .028), (0, .028)], (.18 + i * .09, .10, .024), rotx(PI / 2), 'pirinc', n=22, ovl=lambda a: 1 + .035 * math.cos(a * 14)) for i in range(3)]; k.hortum([(.49, -.03, .015), (.49, -.03, .055), (.49, -.19, .055), (.49, -.19, .015)], .010, 'celik', n=7); [k.cubuk((.0, y - .06, .004), (.0, y + .06, .004), .012, 'demir') for y in (-.42, .0, .44)]
def telsiz_masasi(k):
    with k.yerde((.25, UST, -3.60)): k.masa(2.16, .46, .76, tahta=3, cekmece=2) # telsiz masası
    Y = UST + .76
    with k.yerde((-.42, Y, -3.66), .10): # telsiz
        k.kutu(.44, .23, .24, (0, .125, 0), None, 'boya_y', pah=.010); k.kutu(.40, .19, .010, (0, .125, .121), None, 'celik', pah=.003); [k.kutu(.13, .007, .008, (-.115, .070 + i * .018, .127), None, 'karanlik', pah=.001) for i in range(7)]; k.kutu(.15, .055, .008, (.085, .175, .127), None, 'cam_sicak', pah=.003); [k.torna([(.020, 0), (.019, .020), (.014, .024), (0, .024)], (.03 + i * .055, .085, .126), rotx(PI / 2), 'siyah', n=14) for i in range(3)]; k.torna([(.009, 0), (.008, .014), (0, .015)], (.165, .118, .126), rotx(PI / 2), 'boya_k2', n=8)
        [k.kutu(.03, .03, .20, (x, .006, 0), None, 'siyah', pah=.004) for x in (-.18, .18)]; k.hortum([(-.13, .24, 0), (-.13, .285, 0), (.13, .285, 0), (.13, .24, 0)], .007, 'siyah', n=6)
        N = [(.21, .06, .13)] + [(.23 + .11 * t + .012 * math.sin(t * 60), .05 - .04 * t + .012 * math.cos(t * 60), .14 + .05 * t) for t in np.linspace(0, 1, 70)] + [(.36, .02, .20)]; k.hortum(N, .003, 'siyah', n=4); k.kutu(.055, .030, .085, (.375, .016, .235), roty(.4), 'siyah', pah=.010); [k.kutu(.034, .004, .004, (.375 + math.sin(.4) * v, .032, .235 + math.cos(.4) * v), roty(.4), 'demir', pah=.001) for v in (.012, .022, .032)]
    with k.yerde((.36, Y, -3.55), -.08): # açık nöbet defteri
        for q in (-1, 1): k.yuzey(lambda u, v, q=q: (q * (.002 + u * .175), .006 + .012 * math.sin(min(1, u * 1.25) * PI) ** .8, -.12 + v * .24), 8, 2, 'kagit', kal=.004, ton=.6); [k.kutu(.12, .0006, .0022, (q * .092, .0195, -.085 + i * .019), None, 'gece', pah=.0002) for i in range(8)]
        k.kutu(.37, .006, .255, (0, .002, 0), None, 'boya_k2', pah=.002); k.cubuk((.07, .027, .02), (.19, .024, .09), .0038, 'boya_s2', n=6)
    with k.yerde((1.12, Y, -3.68), .7): k.gaz_lambasi() # gaz lambası
    with k.yerde((.78, Y, -3.70), .3): [k.torna([(0, 0), (.030, 0), (.034, .02), (.026, .07), (.022, .13), (.028, .14), (.026, .155), (0, .15)], (x, .035, -.07), rotx(PI / 2), 'siyah', n=14) for x in (-.036, .036)]; k.cubuk((-.03, .035, .0), (.03, .035, .0), .010, 'siyah'); k.hortum([(-.06, .035, .02), (-.11, .008, .08), (-.02, .006, .14), (.09, .006, .10), (.06, .035, .02)], .004, 'deri_k', n=5) # dürbün
    with k.yerde((.98, Y, -3.50)): k.torna([(0, .003), (.034, 0), (.037, .004), (.038, .078), (.040, .082), (.036, .080), (.034, .010), (0, .010)], (0, 0, 0), None, 'mermer', n=18); k.torna([(0, .060), (.034, .060)], (0, 0, 0), None, 'komur', n=14); k.hortum([(.036, .064, 0), (.060, .060, 0), (.062, .034, 0), (.037, .022, 0)], .0042, 'mermer', n=6) # emaye bardak
    with k.yerde((-.02, Y, -3.74)): k.torna([(0, 0), (.044, 0), (.046, .006), (.046, .20), (.040, .215), (.034, .225)], (0, 0, 0), None, 'boya_k', n=18); k.torna([(.036, .222), (.038, .285), (.030, .295), (0, .296)], (0, 0, 0), None, 'celik', n=16) # termos
    with k.yerde((-.52, UST, -3.62), .1): k.kasa(.46, .30, .34, 'kereste', kapak=False); [k.konserve(.036, .10, ('pas', 'boya_k')[i % 2]) for i in range(0)]; k.halat_kangal(.13, 5, .012) # halat kasası
    with k.yerde((1.02, UST, -3.60), -.2): k.bidon('boya_k') # mazot bidonu
    for i, (x, z) in enumerate(((.02, -3.55), (.15, -3.62), (.06, -3.42))):
        with k.yerde((x, UST, z), i): k.konserve(.037, .105, ('pas', 'boya_k', 'pas')[i]) # konserve
def dinlenme(k):
    with k.yerde((2.30, UST, .76)): k.yatak(.66, 1.80, .34) # Ozan'ın yatağı
    with k.yerde((1.6, UST, -2.6), .12): # cam ayaklı tabure: yıldırım çarpmasın diye
        [k.cubuk((x * .185, .075, z * .185), (x * .14, .44, z * .14), .017, 'kereste2') for x in (-1, 1) for z in (-1, 1)]; [k.torna([(.030, 0), (.034, .012), (.030, .03), (.034, .045), (.026, .062), (.018, .085), (0, .086)], (x * .19, 0, z * .19), None, 'cam', n=16) for x in (-1, 1) for z in (-1, 1)]; [k.tahta(.40, .130, .026, (0, .453, -.135 + i * .135), None, 'kereste2', egri=.3) for i in range(3)]; [k.cubuk((-.165, .22, z * .165), (.165, .22, z * .165), .010, 'kereste2') for z in (-1, 1)]; [k.cubuk((x * .162, .27, -.162), (x * .162, .27, .162), .010, 'kereste2') for x in (-1, 1)]
    # direğe asılı yağmurluk: karanlıkta biri duruyor gibi
    with k.yerde((-2.52, UST, -1.1), PI / 2): # yağmurluk
        yum = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a)))); g = R(0, 9)
        def f(u, v): a = u * TAU; q = .030 * v * math.sin(a * 5 + g + v * 2) + .012 * mn.noise((math.cos(a) * 2 + g, v * 5, math.sin(a) * 2)); rx = .055 + .165 * yum(0, .16, v) + .055 * v; rz = .045 + .060 * yum(0, .2, v) + .045 * v; return math.cos(a) * (rx + q), 1.84 - 1.10 * v - .05 * abs(math.cos(a)) * yum(0, .1, v), math.sin(a) * (rz + q * .8)
        k.yuzey(f, 40, 22, 'ceket', kal=.004, ton=.7); [k.hortum([(s * .12, 1.755, .0), (s * .19, 1.70, .005), (s * .238, 1.56, .015), (s * .258, 1.36, .03), (s * .252, 1.14, .055), (s * .255, 1.06, .06)], .060, 'ceket', n=12, sivri=lambda t: .62 + .40 * min(1, t * 4) - .24 * t, ton=.7) for s in (-1, 1)]
        def b(u, v): a = (u - .5) * 4.6; e = v * PI * .62; r = .122 * (1 + .05 * math.sin(a * 3)); return math.sin(a) * r * math.sin(e + .25), 1.90 + math.cos(e) * r * .95, -math.cos(a) * r * math.sin(e + .25) * .95 + .02
        k.yuzey(b, 26, 12, 'ceket', kal=.004, ton=.6, iki=True); k.torna([(0, 0), (.085, 0)], (0, 1.885, .055), rotx(PI / 2 - .1), 'karanlik', n=16); k.hortum([(0, 2.0, -.07), (0, 2.05, -.03), (0, 2.02, .01)], .008, 'demir', n=6)
def aletler(k):
    x = BATI + .075; y = UST + .84; k.tahta(1.12, .10, .03, (x, y, -1.90), roty(PI / 2) @ rotx(PI / 2), 'kereste2'); [k.cubuk((x, y, z), (x + .10, y + .02, z), .011, 'demir', n=6) for z in (-2.38, -2.30, -2.06, -1.98, -1.74, -1.66, -1.48, -1.42)]
    with k.yerde((x + .055, UST + .02, -2.34), don=rotz(.05) @ roty(PI / 2)): k.kurek(1.12) # kürek
    with k.yerde((x + .06, UST + .02, -2.02), don=rotz(.05) @ roty(PI / 2)): # alev döveceği
        k.cubuk((0, .40, 0), (0, 1.42, 0), .015, 'kereste2'); k.kutu(.22, .05, .012, (0, .40, 0), None, 'pas', pah=.003); [k.kutu(.048, .36, .005, (-.092 + i * .046, .20, .003 * (i % 2)), rotz(R(-.03, .03)), 'deri_k', pah=.002) for i in range(5)]
    with k.yerde((x + .055, UST + .02, -1.70), don=rotz(.05) @ roty(PI / 2)): k.cubuk((0, .06, 0), (0, 1.36, 0), .015, 'kereste2'); k.kutu(.32, .030, .022, (0, .055, 0), None, 'pas', pah=.004); [k.cubuk((-.14 + i * .04, .05, 0), (-.14 + i * .04, -.01, .05), .0055, 'pas', n=5, r2=.002) for i in range(8)] # tırmık
    with k.yerde((x + .05, UST + .42, -1.45), don=roty(PI / 2) @ rotz(0)): k.balta(.62) # balta
    with k.yerde((-2.46, UST, -.62), 1.2): # sırt pompası
        k.torna([(0, .03), (.13, .03), (.145, .04), (.150, .07), (.150, .40), (.140, .435), (.06, .465), (.05, .49), (.055, .50), (.052, .52), (0, .525)], (0, 0, 0), None, 'boya_k', n=26, ovl=lambda a: 1 - .16 * abs(math.sin(a)) ** 6); [k.hortum([(q * .07, .42, .12), (q * .10, .33, .19), (q * .095, .18, .18), (q * .07, .08, .13)], .012, 'deri_k', n=6) for q in (-1, 1)]; k.hortum([(.13, .10, 0), (.21, .06, .06), (.24, .20, .16), (.20, .46, .20), (.16, .60, .16)], .009, 'siyah', n=6); k.cubuk((.16, .58, .16), (.12, .86, .10), .012, 'pirinc', r2=.007)
def lamba(k):
    k.torna([(0, .115), (.028, .112), (.034, .085), (.050, .070), (.165, .010), (.172, .002), (.170, .0015), (.164, .006), (.048, .066), (0, .078)], (.7, UST + 2.09, -1.0), None, 'boya_yesil', n=28); k.torna([(0, .0700), (.047, .0640), (.163, .0045), (.169, .0003), (.166, .0), (.160, .0020), (.046, .0600), (0, .0655)], (.7, UST + 2.09, -1.0), None, 'mermer', n=28); k.cubuk((.7, UST + 2.20, -1.0), (.7, UST + 2.31, -1.02), .006, 'siyah'); k.hortum([(.7, UST + 2.25, -1.04), (.2, UST + 2.235, -1.02), (-.9, UST + 2.24, -1.02), (-2.6, UST + 2.24, -1.02)], .005, 'siyah', n=5) # lamba şapkası, kablosu
    # denizlikteki ufak tefek: teneke saksı, mum, pilli radyo
    with k.yerde((2.66, UST + 1.005, -2.9), .2): k.konserve(.05, .11, 'pas'); [k.hortum([(0, .09, 0), (math.cos(a) * .03, .16, math.sin(a) * .03), (math.cos(a) * .10, .19 + R(-.03, .03), math.sin(a) * .10)], .0035, 'ot', n=4) for a in np.arange(7) / 7 * TAU] # kurumuş çiçek
    with k.yerde((2.64, UST + 1.005, -1.55)): k.torna([(0, .0), (.045, .0), (.050, .008), (.046, .012), (0, .010)], (0, 0, 0), None, 'pas', n=14); k.torna([(.018, .008), (.019, .055), (.012, .066), (0, .062)], (0, 0, 0), None, 'mum', n=12) # mum
def kur():
    tohum(77); M = Model('kule', .02); M.ic = [((-2.66, 15.55, -3.86), (2.70, 17.95, 1.66))]; k = Esya(M); ys = .15
    iskelet(k, ys); merdiven(k, ys); girisler(k, ys); kabin(k, ys); disari(k); siren(k); yon_masasi(k); dolap(k); telsiz_masasi(k); dinlenme(k); aletler(k); lamba(k)
    with k.parca('cati', (0, 0, -1.1)): cati(k)
    return M
if __name__ == '__main__': kur().bitir()
