"""Yerden alınan küçük eşyalar: pil, fişek, bidon, anahtar, muska, ayakkabı, levye. Boyları ve duruşları oyundaki eski çizimlerle aynıdır (src/oyun/esya.js)."""
from esyalar import *
from sdf import *
ONE = rotx(-PI / 2) # torna ekseni -z'ye
def bidon(k): # üç kulplu sac bidon: yanları çapraz bastırılmış, ağzı kapaklı
    k.kutu(.150, .300, .310, (0, -.010, 0), None, 'boya_k', pah=.030, ton=.45); k.kutu(.158, .286, .012, (0, -.012, 0), None, 'boya_k', pah=.004, ton=.35); k.kutu(.012, .306, .316, (0, -.010, 0), None, 'boya_k', pah=.005, ton=.30) # kaynak dikişi
    for s in (-1, 1):
        for a in (-1, 1): k.hortum([(s * .0745, -.010 + a * .105, -.112), (s * .0790, -.010 + a * .050, -.056), (s * .0800, -.010, 0), (s * .0790, -.010 - a * .050, .056), (s * .0745, -.010 - a * .105, .112)], .0085, 'boya_k', n=8, ton=.40)
        k.torna([(0, .003), (.030, .003), (.036, .001), (.038, 0)], (s * .0752, -.010, 0), rotz(-s * PI / 2), 'boya_k', n=22, ton=.38)
    for x in (-.044, 0, .044): k.hortum([(x, .132, -.100), (x, .168, -.094), (x, .176, -.040), (x, .176, .030), (x, .166, .070), (x, .134, .074)], .0072, 'boya_k', n=9, ton=.5)
    k.torna([(.030, 0), (.030, .020), (.027, .024), (.027, .030), (.031, .031), (.031, .044), (.026, .048), (0, .049)], (0, .124, .118), rotx(.62), 'demir', n=20, ovl=lambda a: 1 + .012 * math.cos(a * 16)); k.hortum([(-.034, .136, .112), (-.036, .166, .126), (0, .176, .134), (.036, .166, .126), (.034, .136, .112)], .0030, 'demir', n=6); k.torna([(.014, 0), (.014, .010), (0, .011)], (0, .128, .078), rotx(.2), 'pas', n=14)
    for s in (-1, 1): k.kutu(.150, .014, .020, (0, -.163, s * .130), None, 'boya_k', pah=.005, ton=.30)
def anahtar(k): # dövme demir anahtar
    k.torna([(.0135 + math.cos(a) * .0029, math.sin(a) * .0029) for a in np.linspace(0, TAU, 11)], (0, .004, 0), rotx(PI / 2), 'pas', n=26, ovl=lambda a: 1 + .10 * math.cos(a * 2)); k.torna([(.0050, 0), (.0052, .004), (.0036, .006), (.0034, .046), (.0044, .048), (.0044, .051), (.0028, .053), (.0026, .060), (0, .061)], (0, -.0125, 0), rotx(PI), 'pas', n=12)
    k.kutu(.0155, .0045, .0030, (.0085, -.0585, 0), None, 'pas', pah=.0006); k.kutu(.0125, .0050, .0030, (.0070, -.0665, 0), None, 'pas', pah=.0006); k.kutu(.0040, .0130, .0030, (.0040, -.0625, 0), None, 'pas', pah=.0006); k.kutu(.0036, .0060, .0030, (.0150, -.0610, 0), None, 'pas', pah=.0006)
def muska(k): # üçgen deri muska: dikişli, ortası kabarık, siyah ip ve pirinç boncuk
    A = [(math.sin(a) * .034, math.cos(a) * .034) for a in (0, TAU / 3, 2 * TAU / 3)]; f = lambda u, v, s: (lambda p, m: (p[0], .009 + s * (.0035 + .0060 * (27 * m) ** .6), .080 + p[1]))((A[0][0] * (1 - u) + (A[1][0] * (1 - v) + A[2][0] * v) * u, A[0][1] * (1 - u) + (A[1][1] * (1 - v) + A[2][1] * v) * u), max(0, (1 - u) * u * (1 - v) * u * v))
    for s in (-1, 1): k.yuzey(lambda u, v, s=s: f(u, v, s), 14, 14, 'deri', iki=True, ton=.35)
    for i in range(3): a, b = np.array(A[i]), np.array(A[(i + 1) % 3]); k.cubuk((a[0], .009, .080 + a[1]), (b[0], .009, .080 + b[1]), .0042, 'deri', n=8, ton=.2); [k.hortum([(p[0] * .90 - .0016, .0140, .080 + p[1] * .90), (p[0] * .92, .0158, .080 + p[1] * .92), (p[0] * .94 + .0016, .0140, .080 + p[1] * .94)], .0007, 'halat', n=4) for p in (a + (b - a) * t for t in np.linspace(.12, .88, 8))]
    k.torna([(0, -.0062), (.0042, -.0052), (.0066, 0), (.0042, .0052), (0, .0062)], (0, .009, .050), rotx(PI / 2), 'pirinc', n=16); k.hortum([(math.sin(a) * (.058 + .005 * math.sin(a * 3)), .0045 + .0025 * math.sin(a * 5), .045 - .058 + math.cos(a) * (.056 + .004 * math.cos(a * 4))) for a in np.linspace(.04, TAU - .04, 46)], .0017, 'siyah', n=6)
def levye(k): # kaz ayağı: bir ucu çatallı ve kıvrık, öbür ucu yassı
    sek = lambda t: 1.0; k.hortum([(-.300, .020, 0), (-.18, .020, 0), (0, .020, 0), (.18, .020, 0), (.262, .021, 0), (.298, .034, 0), (.318, .060, 0), (.312, .088, 0), (.290, .101, 0)], .0112, 'boya_k', n=6, ton=.35, sivri=lambda t: 1.0 if t < .86 else 1.0 - .28 * (t - .86) / .14)
    k.kutu(.052, .0062, .026, (-.320, .0172, 0), rotz(.10), 'celik', pah=.002); k.kutu(.030, .0036, .028, (-.350, .0140, 0), rotz(.12), 'celik', pah=.001)
    for s in (-1, 1): k.hortum([(.296, .099, s * .004), (.276, .100, s * .0085), (.254, .092, s * .0110), (.236, .078, s * .0120)], .0068, 'celik', n=6, sivri=lambda t: 1 - .62 * t)
    [k.torna([(.0118, 0), (.0128, .001), (.0128, .010), (.0118, .011)], (x, .020, 0), rotz(PI / 2), 'demir', n=10) for x in (-.05, .05)]
def ayakkabi(k): # eski deri ayakkabı: ağzı açık, burnu kırışık, bağcıksız
    def f(P):
        x, y, z = P.T; X = np.stack([x, z], 1); N = np.array([(0, -.078), (.002, -.010), (.006, .052), (.004, .088)], np.float32); R = (.0260, .0235, .0335, .0260); d2 = None
        for i in range(3): p, q = N[i], N[i + 1]; e = q - p; t = np.clip((X - p) @ e / (e @ e), 0, 1); c = np.linalg.norm(X - p - t[:, None] * e, axis=1) - (R[i] + (R[i + 1] - R[i]) * t); d2 = c if d2 is None else smin(d2, c, .02)
        tb = smax(d2 - .0022, np.abs(y - .0055) - .0055, .002); tb = np.minimum(tb, smax(np.hypot(x, z + .064) - .0245, np.abs(y - .002) - .010, .002)); u = zincir(P, [(0, .040, -.066), (.001, .052, -.030), (.004, .036, .040), (.004, .027, .080)], (.0285, .0270, .0275, .0205), .02); u = smax(u, .008 - y, .003); u = u + .0016 * np.sin(z * 260 + x * 30) * ss(.03, .055, z) * ss(.085, .065, z) * (y > .03) + .0012 * gur(P, 30, 3)
        ic = zincir(P, [(0, .062, -.066), (.001, .060, -.030), (.002, .046, .006)], (.0225, .0210, .0165), .02); ic2 = zincir(P, [(0, .036, -.062), (.002, .032, .060)], (.0225, .0195), .02); u = smax(u, -np.minimum(ic, ic2), .003); u = smax(u, y - .066 + .10 * np.maximum(0, z + .05), .003); return np.minimum(tb, u)
    V, T = yuzey(f, (-.05, -.012, -.12), (.055, .085, .13), .0026, 5200); ag_ekle(k.M, V + [0, .008, 0], egim(f, V, .0008), T, 'deri', 'ayakkabi', 1.0, .30)
def kur():
    tohum(77); M = Model('kucuk', None); k = Esya(M)
    with k.parca('pil', (0, 0, 0)):
        for s in (-1, 1):
            c = (s * .0205, .0170, 0); k.torna([(0, -.0300), (.0150, -.0300), (.0168, -.0285), (.0168, .0285), (.0150, .0300), (0, .0300)], c, ONE, 'boya_s', n=22, ton=.55); k.torna([(.0170, .0060), (.0171, .0065), (.0171, .0283), (.0152, .0302)], c, ONE, 'siyah', n=22); k.torna([(0, .0302), (.0142, .0302), (.0142, .0308), (.0062, .0312), (.0056, .0340), (.0040, .0348), (0, .0348)], c, ONE, 'celik', n=18); k.torna([(0, -.0302), (.0142, -.0302), (.0142, -.0312), (0, -.0314)], c, ONE, 'celik', n=18); k.torna([(.0170, .0035), (.0172, .0038), (.0172, .0052), (.0170, .0055)], c, ONE, 'celik', n=22)
    with k.parca('fisek', (0, 0, 0)):
        for i, (x, y) in enumerate(((-.0235, .0215), (.0235, .0215), (0, .0620))):
            c = (x, y, .012 - i * .008); k.torna([(0, -.052), (.0185, -.052), (.0228, -.0505), (.0230, -.0475), (.0216, -.0455), (.0216, -.0240), (.0211, -.0230)], c, ONE, 'pirinc', n=26); k.torna([(0, -.0526), (.0052, -.0526), (.0060, -.0520)], c, ONE, 'celik', n=14); k.torna([(.0209, -.0245), (.0209, .0480), (.0196, .0520), (.0150, .0530), (.0060, .0480), (0, .0465)], c, ONE, 'boya_k', n=32, ton=.6, ovl=lambda a: 1 + .012 * math.cos(a * 16)); [k.hortum([(c[0] + math.cos(a) * .0165, c[1] + math.sin(a) * .0165, c[2] - .0530), (c[0] + math.cos(a) * .0080, c[1] + math.sin(a) * .0080, c[2] - .0495), (c[0], c[1], c[2] - .0478)], .0017, 'boya_k', n=4, ton=.3) for a in np.arange(6) / 6 * TAU]
    for ad, f in (('bidon', bidon), ('anahtar', anahtar), ('muska', muska), ('levye', levye)):
        with k.parca(ad, (0, 0, 0)): f(k)
    k.M.yer['ayakkabi'] = (0, 0, 0); ayakkabi(k); return M
if __name__ == '__main__': kur().bitir(menzil=.05, zemin=False)
