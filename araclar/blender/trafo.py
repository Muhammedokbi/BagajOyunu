"""Trafo: tuğla pano odası, tel kafes içinde transformatör, telleri ormana giden direk. Ölçüler src/oyun/yer/trafo.js ile aynıdır (F: beton zemin üstü)."""
from esyalar import *
O = json.loads((pathlib.Path(__file__).parent / 'olcu.json').read_text())['trafo']; F = .13; H = 2.35
def izolator(k, x, y, z, n=5, r=.080, g=.068, don=None):
    """Porselen izolatör: tabak tabak etekli"""
    P = [(0, -.02), (.035, -.02), (.038, 0)]
    for i in range(n): b = i * g; P += [(.040, b + .004), (r, b + .012), (r * 1.03, b + .020), (r * .96, b + .028), (.044, b + .046), (.040, b + .060)]
    P += [(.036, n * g), (.022, n * g + .02), (0, n * g + .02)]
    with k.yerde((x, y, z), 0, don): k.torna(P, (0, 0, 0), None, 'porselen', n=18); k.torna([(.018, n * g + .02), (.018, n * g + .09), (.026, n * g + .092), (.026, n * g + .115), (0, n * g + .12)], (0, 0, 0), None, 'pirinc', n=10)
def kur():
    tohum(27); M = Model('trafo', 0); k = Esya(M)
    # beton kaide: derzli plakalar, kırık kenarlar
    for a, b in bol(-4.25, 5.35, 1.5, 2.1):
        for c, e in bol(-3.65, 2.95, 1.5, 2.1): k.tas_blok(b - a - .012, .32, e - c - .012, ((a + b) / 2, F - .16, (c + e) / 2), None, 'beton', yosun=.35, kir=.010)
    # pano odası
    px = -2.3; x0, x1, z0, z1 = px - 1.45, px + 1.45, -2.2, .4
    k.tugla_duvar(x0, z1, x1, z1, F, 2.7, .12, ek=.02); k.tugla_duvar(x1, z1, x1, z0, F, 2.7, .12, ek=.02); k.tugla_duvar(x1, z0, x0, z0, F, 2.7, .12, ek=.02); k.tugla_duvar(x0, z0, x0, z1, F, 2.7, .12, [(.72, 1.88, 0, 2.08)], ek=.02)
    k.kutu(3.32, .17, 3.07, (px, F + 2.79, -.85), None, 'beton', pah=.03, yosun=.7); k.kutu(3.22, .06, 2.97, (px, F + 2.90, -.85), None, 'sac', pah=.01, yosun=.6); [k.kutu(2.96, .20, .13, (px, F + 2.60, z), None, 'beton', pah=.015, yosun=.3) for z in (z1 + .005, z0 - .005)]
    for x in (px - .9, px + .9): k.kutu(.36, .20, .03, (x, F + 2.30, z1 + .065), None, 'demir', pah=.004); [k.kutu(.32, .016, .05, (x, F + 2.23 + i * .035, z1 + .07), rotx(.6), 'demir', pah=.002) for i in range(5)] # menfez
    with k.yerde((x0 - .03, F, -.9), PI / 2): # sac kapı (batı yüzü)
        for s in (-1, 1): k.kutu(.06, 2.10, .16, (s * .53, 1.05, .0), None, 'demir', pah=.006)
        k.kutu(1.12, .06, .16, (0, 2.08, 0), None, 'demir', pah=.006); k.kutu(.99, 2.02, .045, (0, 1.02, -.01), None, 'boya_g', pah=.006); k.kutu(.80, .72, .012, (0, 1.52, -.036), None, 'boya_g', pah=.004); k.kutu(.80, .72, .012, (0, .52, -.036), None, 'boya_g', pah=.004); [k.kutu(.60, .012, .03, (0, 1.70 + i * .032, -.046), rotx(-.6), 'boya_g', pah=.002) for i in range(5)]; k.hortum([(-.38, .98, -.03), (-.38, .98, -.085), (-.26, .98, -.085)], .011, 'celik', n=8); k.kutu(.05, .16, .012, (-.38, .98, -.036), None, 'demir', pah=.003)
    # pano: sac kasa, contalı kenar, menteşeli kapak
    k.kutu(1.02, 1.22, .20, (px, F + 1.42, .49), None, 'boya_g', pah=.010); [k.kutu(w, h, .03, (px + x, F + 1.42 + y, .60), None, 'boya_g', pah=.006) for w, h, x, y in ((1.02, .05, 0, .585), (1.02, .05, 0, -.585), (.05, 1.22, .485, 0), (.05, 1.22, -.485, 0))]; k.kutu(1.14, .035, .28, (px, F + 2.055, .52), rotx(.12), 'boya_g', pah=.006)
    for i in range(3): k.hortum([(px - .30 + i * .16, F + .81, .47), (px - .30 + i * .16, F + .30, .46), (px - .30 + i * .16, F + .0, .46)], .024, 'siyah', n=9); k.torna([(.030, 0), (.034, .004), (.034, .03), (.030, .034)], (px - .30 + i * .16, F + .775, .47), None, 'demir', n=12)
    k.hortum([(px + .36, F + 2.03, .46), (px + .36, F + 2.45, .47), (px + .36, F + 2.60, .55)], .018, 'siyah', n=8)
    with k.yerde((px - .86, F + 1.42, .98), -1.06): k.kutu(1.0, 1.2, .026, (0, 0, 0), None, 'boya_g', pah=.006); [k.kutu(w, h, .020, (x, y, z), None, 'boya_g', pah=.004) for z in (-.018,) for w, h, x, y in ((.96, .03, 0, .57), (.96, .03, 0, -.57), (.03, 1.14, .47, 0), (.03, 1.14, -.47, 0))]; k.torna([(.020, 0), (.022, .02), (0, .026)], (-.40, 0, .014), rotx(PI / 2), 'celik', n=12)
    k.torna([(.0, .05), (.045, .05), (.048, .0), (.06, -.01), (.14, -.05), (.138, -.055), (.05, -.02)], (px, F + 2.70, .70), None, 'boya_y', n=22); k.hortum([(px, F + 2.72, .42), (px, F + 2.80, .52), (px, F + 2.80, .66), (px, F + 2.75, .70)], .014, 'demir', n=8)
    # tel kafesin direkleri ve kuşakları (telin kendisi oyunda çizilir)
    X0, X1, Z0, Z1, dx, dw = -.6, 4.0, -2.9, 1.2, 1.1, 1.0
    for ax, az, bx, bz in ((X0, Z1, dx, Z1), (dx + dw, Z1, X1, Z1), (X1, Z1, X1, Z0), (X1, Z0, X0, Z0), (X0, Z0, X0, -2.2), (X0, -2.2, px + 1.42, -2.2), (X0, Z1, px + 1.42, .37)):
        L = math.hypot(bx - ax, bz - az); n = max(1, round(L / 1.6)); ry = math.atan2(-(bz - az), bx - ax); [k.cubuk((ax, F + y, az), (bx, F + y, bz), .021, 'demir', n=9) for y in (.05, H)]
        for i in range(n + 1): x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n; k.cubuk((x, F - .05, z), (x, F + H + .10, z), .031, 'demir', n=10); k.torna([(.031, 0), (.040, .004), (.038, .024), (0, .042)], (x, F + H + .095, z), None, 'demir', n=10); k.torna([(.085, 0), (.08, .02), (.04, .05), (.032, .055)], (x, F - .005, z), None, 'beton', n=12)
        d = np.array([bx - ax, 0, bz - az]) / L; nn = np.array([-d[2], 0, d[0]]) # üstte dikenli tel
        for j in range(2):
            N = [(ax + (bx - ax) * t + nn[0] * (.05 + j * .06), F + H + .16 + j * .07 + .010 * math.sin(t * 9 + j), az + (bz - az) * t + nn[2] * (.05 + j * .06)) for t in np.linspace(0, 1, max(3, int(L / .4)))]; k.hortum(N, .0028, 'pas', n=4); [k.cubuk(tuple(np.array(N[0]) * (1 - t) + np.array(N[-1]) * t + np.array([0, .018, 0]) + d * .010), tuple(np.array(N[0]) * (1 - t) + np.array(N[-1]) * t - np.array([0, .018, 0]) - d * .010), .0016, 'pas', n=3) for t in np.arange(.05, 1, .16 / L * 1.2)]
    with k.parca('kapi', (dx, F, Z1)): # kafes kapısı: menteşe x=0
        h = H - .05; [k.cubuk((0, y, 0), (dw, y, 0), .020, 'demir', n=9) for y in (.03, 1.15, H - .08)]; [k.cubuk((x, .03, 0), (x, H - .08, 0), .022, 'demir', n=9) for x in (.02, dw - .02)]; k.cubuk((.03, .05, 0), (dw - .03, 1.12, 0), .012, 'demir', n=7); k.kutu(.16, .23, .11, (dw - .09, 1.12, .03), None, 'boya_k', pah=.012); k.torna([(.026, 0), (.028, .01), (.012, .014), (0, .014)], (dw - .09, 1.16, .086), rotx(PI / 2), 'celik', n=14); k.hortum([(dw - .13, 1.05, .085), (dw - .13, 1.05, .12), (dw - .05, 1.05, .12)], .008, 'celik', n=7); k.hortum([(dw - .09, 1.235, .03), (dw - .09, 1.6, .035), (dw - .05, 2.2, .02)], .009, 'siyah', n=6); [k.torna([(.030, -.05), (.030, .05)], (0, y, 0), None, 'pas', n=10) for y in (.35, 1.9)]
    # transformatör
    tx, tz = 2.95, -1.75; k.tas_blok(2.0, .24, 1.5, (tx, F + .12, tz), None, 'beton', yosun=.25, kir=.008); [k.kutu(1.5, .07, .09, (tx, F + .275, tz + s * .28), None, 'demir', pah=.008) for s in (-1, 1)]
    k.kutu(1.35, 1.30, .80, (tx, F + .95, tz), None, 'boya_y', pah=.035); k.kutu(1.50, .07, .95, (tx, F + 1.615, tz), None, 'boya_y', pah=.012); [k.torna([(.016, 0), (.016, .014), (0, .016)], (tx + x, F + 1.65, tz + z), None, 'demir', n=6) for x in np.linspace(-.70, .70, 8) for z in (-.43, .43)]
    for i in range(10): # soğutma radyatörleri
        x = tx - .60 + i * .133
        for s in (-1, 1): k.kutu(.020, 1.02, .24, (x, F + .92, tz + s * .55), None, 'boya_y', pah=.009)
    for s in (-1, 1): [k.cubuk((tx - .66, F + y, tz + s * .55), (tx + .66, F + y, tz + s * .55), .040, 'boya_y', n=12) for y in (.44, 1.40)]
    k.torna([(0, -.58), (.10, -.575), (.19, -.54), (.205, -.50), (.205, .50), (.19, .54), (.10, .575), (0, .58)], (tx, F + 2.06, tz - .24), rotz(PI / 2), 'boya_y', n=24); [k.kutu(.06, .30, .10, (tx + x, F + 1.80, tz - .24), None, 'boya_y', pah=.008) for x in (-.36, .36)]; k.hortum([(tx + .45, F + 1.88, tz - .24), (tx + .45, F + 1.72, tz - .10), (tx + .45, F + 1.63, tz + .02)], .030, 'boya_y', n=9); k.torna([(0, .0), (.05, .0), (.052, .018), (0, .02)], (tx - .585, F + 2.06, tz - .24), rotz(PI / 2), 'cam', n=18)
    for i in range(3): izolator(k, tx - .42 + i * .42, F + 1.66, tz + .22); izolator(k, tx - .42 + i * .42, F + 1.66, tz - .02, 2, .050, .05) if i < 2 else None
    k.kutu(.30, .18, .008, (tx - .40, F + 1.30, tz + .405), None, 'celik', pah=.003); k.torna([(.0, 0), (.055, 0), (.058, .02), (.05, .026), (0, .026)], (tx + .35, F + 1.35, tz + .40), rotx(PI / 2), 'pirinc', n=20); k.torna([(.03, 0), (.034, .03), (.05, .03), (.05, .05), (0, .055)], (tx + .56, F + .42, tz + .40), rotx(PI / 2), 'pirinc', n=14)
    k.yuzey(lambda u, v: (tx + .5 + math.cos(u * TAU) * v * .62 * (1 + .2 * math.sin(u * 19)), F + .006, tz + .95 + math.sin(u * TAU) * v * .40 * (1 + .2 * math.cos(u * 13))), 24, 3, 'siyah', ton=.1) # yağ sızıntısı
    # direkler, traversler, lente
    for i, (x, z, y) in enumerate(((1.7, -4.4, 0), (-19, -5.4, O['direk'][1]))):
        k.tomruk(9.3, .175, .125, (x, y + 4.15, z), rotz(PI / 2), n=16, seg=8, mat='kereste', yosun=.25, budak=.5); k.kiris(2.05, .13, .12, (x + .10, y + 8.2, z), roty(PI / 2)); [k.arada((x + .12, y + 7.65, z), (x + .12, y + 8.14, z + s * .62), .035, .010, 'demir') for s in (-1, 1)]; k.kaya(.42, (x, y + .02, z), (1.2, .55, 1), yosun=.6)
        for s in (-.85, 0, .85): k.cubuk((x + .10, y + 8.24, z + s), (x + .10, y + 8.32, z + s), .012, 'demir'); k.torna([(.020, 0), (.056, .01), (.060, .04), (.036, .06), (.050, .085), (.048, .12), (.030, .14), (.036, .165), (.0, .18)], (x + .10 - .10, y + 8.30, z + s), None, 'porselen', n=16)
        [k.cubuk((x - .24, y + 2.6 + j * .42, z), (x + .24, y + 2.6 + j * .42, z), .010, 'demir', n=6) for j in range(10)] if i == 0 else None
    k.hortum([(1.7, 7.7, -4.4), (3.2, 3.9, -6.2), (4.6, .05, -7.9)], .008, 'celik', n=5); k.kutu(.20, .26, .03, (1.7, 2.1, -4.21), None, 'boya_s', pah=.004)
    # Ahmet'in köşesi: gaz lambası (camı oyunda parlar), battaniye, tas, takım çantası
    with k.parca('lamba', (-.15, F, -.45)): k.gemici_feneri()
    k.yuzey(lambda u, v: ((u - .5) * 1.5, .030 + .035 * abs(mn.noise((u * 5, v * 4, 2))) + .012 * mn.noise((u * 14, v * 11, 3)), (.5 - v) * .72 + .03 * math.sin(u * 9)), 24, 12, 'bez2', yer=(.55, F, -2.35), don=roty(.1), kal=.012); k.minder(.36, .12, .26, (-.02, F + .09, -2.36), roty(.2), 'cuval', (.5, .7, .5), .012, (22, 12), .03, .7)
    with k.yerde((1.15, F, -1.7)): k.torna([(0, .004), (.06, 0), (.085, .015), (.098, .05), (.103, .052), (.092, .046), (.066, .010), (0, .009)], (0, 0, 0), None, 'boya_g', n=22)
    with k.yerde((3.55, F, .72), .3): k.kutu(.46, .19, .22, (0, .095, 0), None, 'boya_k', pah=.012); k.hortum([(-.10, .19, 0), (-.10, .25, 0), (.10, .25, 0), (.10, .19, 0)], .009, 'siyah'); k.kutu(.47, .012, .23, (0, .14, 0), None, 'siyah', pah=.002)
    with k.yerde((3.62, F, .16)): [k.hortum([(math.cos(t) * (.19 + i * .006), .02 + i * .022, math.sin(t) * (.19 + i * .006)) for t in np.linspace(0, TAU, 24)], .012, 'siyah', n=6) for i in range(5)] # kablo kangalı
    with k.yerde((4.72, F, .8)): k.dolap(1.05, 1.95, .6, 'boya_g', metal=True)
    return M
if __name__ == '__main__': kur().bitir()
