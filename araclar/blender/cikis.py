"""Taş ağız: zindanın toprak altından çıkan kapısı; tepesini toprak ve ağaç kökleri örtmüş. Ölçüler src/oyun/mekanlar.js cikisKur ile aynıdır. 'kapak': çukurun dibindeki mühürlü taş"""
from esyalar import *
def kok(k, N, r): k.hortum(N, r, 'kabuk', n=8, sivri=lambda t: 1 - .8 * t, yosun=.3)
def kur():
    tohum(8); M = Model('cikis', .03); k = Esya(M)
    # toprak sırtı
    q = 3.3
    def sirt(u, v):
        a = u * TAU; x, z = math.cos(a) * v, math.sin(a) * v; X, Z = x * 4.6, -3.05 + z * 3.75; h = 3.35 * (1 - v ** 2.3) ** .75 if v < 1 else 0; h *= 1 + .16 * mn.noise((X * .5 + q, Z * .5, 1)); h += .18 * mn.noise((X * 1.4, Z * 1.4, q)) * (1 - v ** 6) + .05 * mn.noise((X * 4, Z * 4, q)) * (1 - v ** 8)
        if Z > -.35: h = min(h, 2.75 + .2 * mn.noise((X * 2, 0, q))); Z = min(Z, -.05 - .1 * abs(mn.noise((X * 2, h, 3)))) if abs(X) < 1.6 else Z
        return X, h - .10, Z
    k.yuzey(sirt, 52, 18, 'toprak', ton=.35, yosun=.75)
    for i in range(34): a, r_ = R(0, TAU), R(.55, 1.05); X, Z = math.cos(a) * 4.6 * r_, -3.05 + math.sin(a) * 3.75 * r_; (k.kaya(R(.10, .32), (X, max(.0, 3.0 * (1 - r_ ** 2.3) ** .75 if r_ < 1 else 0) - .02, Z), (1.2, .75, 1), roty(R(0, 6)), yosun=.8) if not (abs(X) < 1.9 and Z > -.6) else None)
    # kapı: söveler, lento taşları, kemer
    for s in (-1, 1):
        for i, (a, b) in enumerate(bol(-.3, 2.12, .34, .48)): k.tas_blok(.62 if i % 2 else .54, b - a - .014, 1.18 if i % 2 else 1.06, (s * (1.05 + (.02 if i % 2 else 0)), (a + b) / 2, .3), roty(R(-.03, .03)), yosun=.65)
        for i, (a, b) in enumerate(bol(-.3, 1.45 - .0, .30, .44)): # yana açılan kanat duvarı
            for t in (0, 1): k.tas_blok(.50, b - a - .014, .78, (s * (1.42 + t * .40), (a + b) / 2, 1.0 + t * .68), roty(s * .5), yosun=.7) if b < 1.35 - t * .38 else None
    for i in range(9): # basık kemer
        a = PI * (.10 + .80 * i / 8); x, y = -math.cos(a) * 1.02, 1.78 + math.sin(a) * .52; k.tas_blok(.27, .46, 1.10, (x, y + .16, .32), rotz(-(PI / 2 - a) * -1 * .72 if False else (a - PI / 2) * -.72), yosun=.6)
    for a, b in bol(-1.75, 1.75, .5, .9): k.tas_blok(b - a - .014, .30, 1.25, ((a + b) / 2, 2.66 + R(-.03, .03), .28), roty(R(-.03, .03)), yosun=.95)
    k.M.ekle([(-.80, 0, -.12), (.80, 0, -.12), (.80, 2.3, -.12), (-.80, 2.3, -.12)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'karanlik')
    for i in range(3): k.tas_blok(1.52, .14, .40, (0, .04 - i * .05, .92 - i * .38 + .0), roty(R(-.02, .02)), yosun=.5)
    for i in range(9): k.kaya(R(.16, .42), (R(.9, 2.4) * (1 if i % 2 else -1), .05, R(1.5, 2.9)), (1.2, .7, 1), roty(R(0, 6)), yosun=.7)
    for i in range(14): k.kaya(R(.05, .14), (R(-1.4, 1.4), .03, R(1.0, 2.9)), (1.2, .7, 1), roty(R(0, 6)), bol=1, yosun=.5)
    # kökler: sırttan sarkar, kapının üstünden iner
    for x0, dx, y1, z1, r_ in ((-1.3, .35, 1.1, .95, .055), (-.55, -.10, 1.75, 1.0, .035), (.35, .30, 1.45, 1.05, .045), (1.15, .30, .75, 1.0, .06), (.0, .05, 2.05, .98, .025), (-1.0, -.35, 1.6, 1.02, .03), (1.55, .25, 1.35, .9, .035)):
        N = [(x0 - dx * .8, 3.05, -.7), (x0 - dx * .3, 2.92, .2), (x0, 2.72, .82)] + [(x0 + dx * t + .06 * math.sin(t * 7 + x0 * 5), 2.62 + (y1 - 2.62) * t, z1 + .05 * math.sin(t * 5 + x0)) for t in (.2, .4, .6, .8, 1)]; kok(k, N, r_); [kok(k, [N[3 + j], (N[3 + j][0] + R(-.3, .3), N[3 + j][1] - R(.15, .3), N[3 + j][2] + .06), (N[3 + j][0] + R(-.45, .45), N[3 + j][1] - R(.35, .6), N[3 + j][2] + .03)], r_ * .45) for j in (0, 2)]
    # parmaklık
    with k.parca('parmaklik', (-.72, 0, .35)):
        for i in range(6): x = .12 + i * .24; k.cubuk((x, .02, 0), (x, 2.05, 0), .017, 'pas', n=8); k.torna([(.017, 0), (.026, .02), (0, .10)], (x, 2.04, 0), None, 'pas', n=7)
        for y in (.30, 1.05, 1.78): k.kutu(1.44, .055, .022, (.72, y, 0), None, 'pas', pah=.004); [k.kaya(.027, (.12 + i * .24, y, .0), mat='pas', bol=1, pur=.1, yosun=0) for i in range(6)]
        k.kutu(.12, .17, .05, (1.36, 1.05, .01), None, 'demir', pah=.008); [k.torna([(.030, -.05), (.030, .05)], (.0, y, 0), None, 'pas', n=10) for y in (.30, 1.78)]
    # çukurun dibindeki kapak: oyulmuş taş çerçeve, dört çivi yuvası, kaldırılmış demir kapak
    with k.parca('kapak', (0, 0, 0)):
        for x, z, w, d in ((0, .39, 1.02, .16), (0, -.39, 1.02, .16), (.41, 0, .20, .62), (-.41, 0, .20, .62)): k.tas_blok(w, .17, d, (x, .05, z), None, 'tas', yosun=.3, kir=.008)
        k.torna([(0, .0), (.40, .0)], (0, .10, 0), roty(PI / 4), 'karanlik', n=4)
        for x in (-.4, .4):
            for z in (-.38, .38): k.torna([(.030, .139), (.044, .141), (.046, .150), (.030, .152)], (x, 0, z), None, 'pas', n=14); k.torna([(0, .143), (.030, .143)], (x, 0, z), None, 'karanlik', n=12)
        with k.yerde((.62, .22, .22), 0, eul(0, .3, .5)): k.kutu(.70, .05, .70, (0, 0, 0), None, 'pas', pah=.010); [k.kutu(.66, .02, .06, (0, .032, z), None, 'demir', pah=.004) for z in (-.24, .24)]; [k.kutu(.06, .02, .66, (x, .032, 0), None, 'demir', pah=.004) for x in (-.24, .24)]; k.hortum([(math.sin(a) * .07, .045 + .012 * math.cos(a), math.cos(a) * .07) for a in np.linspace(0, TAU, 21)], .012, 'demir', n=7); [k.civi((x, .045, z), r=.015) for x in (-.24, .24) for z in (-.24, .24)]
    # fırtınada devrilmiş karaçam: ince ucu -x'te, 15 m; kırık dallar, kök tablası
    with k.parca('devrik', (0, 0, 0)):
        k.tomruk(15, .20, .33, (0, 0, 0), None, n=13, seg=16, yosun=.3, budak=1.1)
        for i in range(26):
            x = R(-7.2, 4.5); a = R(-.4, PI + .4); r_ = .20 + (x + 7.5) / 15 * .12; L = R(.35, 1.5); d = np.array([-.35, math.sin(a), math.cos(a)]); d /= np.linalg.norm(d); p0 = np.array([x, math.sin(a) * r_ * .7, math.cos(a) * r_ * .7]); k.hortum([tuple(p0), tuple(p0 + d * L * .5 + np.array([0, -.03, 0])), tuple(p0 + d * L + np.array([-.05, .06, .04]))], R(.022, .048), 'kabuk', n=6, sivri=lambda t: 1 - .65 * t)
        for i in range(15):
            a = i / 15 * TAU + R(-.1, .1); L = R(.7, 1.35); k.hortum([(7.35, math.sin(a) * .2, math.cos(a) * .2), (7.62, math.sin(a) * .5, math.cos(a) * .5), (7.7 + R(-.1, .15), math.sin(a) * L, math.cos(a) * L)], R(.05, .10), 'kabuk', n=7, sivri=lambda t: 1 - .8 * t)
        k.kaya(.62, (7.55, 0, 0), (.5, 1, 1), None, 'toprak', bol=2, pur=.3, yosun=.3)
    return M
if __name__ == '__main__': kur().bitir()
