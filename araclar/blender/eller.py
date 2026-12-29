"""Yiğit'in eldivenli elleri: kalem tutan sağ el, sapı kavrayan el (sol; sağ el oyunda aynalanır), defteri alttan tutan sol el, ceket kolları."""
from sdf import *
import sys
mm = lambda *l: [tuple(v / 1000 for v in p) for p in l]
def birim(v): v = np.asarray(v, np.float32); return v / np.linalg.norm(v)
def el(P, J, W, on, sirt, k=1.0, sis=1.0):
    """J: bas (kök, eklem, boğum, uç), isaret, orta, yuzuk, serce (kök, boğum1, boğum2, uç). W bilek, on ön kolun yönü, sirt elin sırtı"""
    r = {'isaret': (.0112, .0098, .0086, .0074), 'orta': (.0114, .0101, .0088, .0076), 'yuzuk': (.0110, .0095, .0084, .0072), 'serce': (.0100, .0085, .0074, .0062), 'bas': (.0150, .0128, .0108, .0088)}; d = None; F = {}
    for a in ('isaret', 'orta', 'yuzuk', 'serce', 'bas'):
        N = [np.asarray(v, np.float32) for v in J[a]]; R = [v * k for v in r[a]]; e = zincir(P, N, R, .003 * k)
        for i in (1, 2): # boğumlar: üstte kemik çıkıntısı, içte deri kıvrımı
            t = birim(N[i + 1] - N[i - 1]); ks = N[i] - (N[i - 1] + N[i + 1]) / 2; ks = birim(ks) if np.linalg.norm(ks) > .0012 else birim(sirt); q = P - N[i]; u = q @ t; g = np.exp(-(u / (.0052 * k)) ** 2); v = q @ ks; e = e - g * .0011 * k * np.clip(v / R[i], 0, 1) * sis + .00055 * k * sis * np.sin(u / k * 2100) * np.exp(-(u / (.0085 * k)) ** 2) * np.clip(-v / R[i] * 1.4 + .25, 0, 1)
        F[a] = e
    W = np.asarray(W, np.float32); on, sirt = birim(on), birim(sirt); yan = birim(np.asarray(J['serce'][0]) - np.asarray(J['isaret'][0])); avuc = None
    for i, a in enumerate(('isaret', 'orta', 'yuzuk', 'serce')): # el ayası: bilekten köklere yelpaze
        w = W + yan * (-.0135 + i * .009) * k; e = kapsul(P, w, J[a][0], .0125 * k, .0122 * k); avuc = e if avuc is None else smin(avuc, e, .011 * k)
        s = np.asarray(J[a][0]) + sirt * .0042 * k; avuc = smin(avuc, elips(P, s, (.0085 * k,) * 3), .008 * k) # kök kemikleri
        avuc = smin(avuc, kapsul(P, w * .35 + np.asarray(J[a][0]) * .65 + sirt * .0088 * k, np.asarray(J[a][0]) + sirt * .0075 * k, .0026 * k, .0040 * k), .006 * k) # kirişler
    T0, T1 = np.asarray(J['bas'][0]), np.asarray(J['bas'][1]); avuc = smin(avuc, kapsul(P, T0 - sirt * .003 * k, T0 * .35 + T1 * .65 - sirt * .002 * k, .0185 * k, .0150 * k), .012 * k); avuc = smin(avuc, kapsul(P, W + yan * .014 * k - sirt * .006 * k, np.asarray(J['serce'][0]) * .75 + W * .25 - sirt * .006 * k, .0145 * k, .0125 * k), .010 * k)
    perde = kapsul(P, T0 * .3 + T1 * .7, np.asarray(J['isaret'][0]) * .8 + W * .2, .0085 * k, .0095 * k); avuc = smin(avuc, perde, .012 * k) # başparmak perdesi
    d = avuc
    for a in ('isaret', 'orta', 'yuzuk', 'serce'): d = smin(d, F[a], .0032 * k)
    d = smin(d, F['bas'], .006 * k)
    # bilek ve eldivenin ağzı
    B = W + on * .020 * k; Q = np.stack([on, np.cross(sirt, on), sirt], 1); q = (P - W) @ Q; u = q[:, 0]; ra, rb = .0275 * k, .0205 * k; bl = (np.hypot(q[:, 1] / ra, q[:, 2] / rb) - 1) * rb; bl = np.maximum(bl, np.abs(u - .012 * k) - .030 * k); d = smin(d, bl, .012 * k)
    ag = (np.hypot(q[:, 1] / (.0325 * k), q[:, 2] / (.0262 * k)) - 1) * .0255 * k; ag = ag + .0011 * k * np.sin(np.arctan2(q[:, 2], q[:, 1]) * 9 + u * 160 / k) * ss(.016 * k, .044 * k, u); ag = smax(np.abs(ag) - .0016 * k, np.abs(u - .034 * k) - .018 * k, .002 * k); d = smin(d, ag, .004 * k); by = (np.hypot(q[:, 1] / (.0315 * k), q[:, 2] / (.0250 * k)) - 1) * .0245 * k; d = np.minimum(d, smax(np.abs(by - .001 * k) - .0018 * k, np.abs(u - .021 * k) - .0062 * k, .0012 * k)); return d # kemer
def kol(P, a, yon, L, r0, r1, sirt, k0=0.0):
    """Ceket kolu: ağzı çift dikişli, kıvrım kıvrım"""
    a = np.asarray(a, np.float32); yon = birim(yon); z = birim(np.asarray(sirt) - yon * (np.asarray(sirt) @ yon)); y = np.cross(z, yon); q = (P - a) @ np.stack([yon, y, z], 1); u = q[:, 0]; ac = np.arctan2(q[:, 2], q[:, 1]); t = np.clip(u / L, 0, 1); r = r0 + (r1 - r0) * t ** .8; K = gur(np.stack([u * 9, np.cos(ac) * .8, np.sin(ac) * .8], 1), 1.0, k0)
    kv = .0042 * np.sin(u * 105 + 2.2 * np.sin(ac + k0) + K * 5) * ss(.045, .10, u) * ss(L * 1.02, L * .55, u) * (.55 + .45 * np.cos(ac - 1.1)); h = np.hypot(q[:, 1] / 1.08, q[:, 2] * 1.04); d = h - r - kv - K * .0045 * ss(.02, .08, u); d = np.where(u < .022, d - .0016 * (1 - ss(.017, .022, u)), d); d = smax(d, -u, .0025); d = smax(d, u - L, .004)
    return smax(d, np.minimum(r - .0075 - h, .034 - u), .0016)
def koy(M, dugum, J, W, on, sirt, kolyon, L, k=1.0, h=.00145, uc=5200, kuc=2600, r0=.040, r1=.056, kay=.030):
    N = np.concatenate([np.asarray(v, np.float32) for v in J.values()] + [np.asarray([W], np.float32)]); lo, hi = N.min(0) - .034 * k, N.max(0) + .034 * k; b = np.asarray(W) + birim(on) * .055 * k; lo, hi = np.minimum(lo, b - .036 * k), np.maximum(hi, b + .036 * k); f = lambda P: el(P, J, W, on, sirt, k); V, T = yuzey(f, lo, hi, h, uc); ag_ekle(M, V, egim(f, V), T, 'deri', dugum, 1, .5)
    a = np.asarray(W, np.float32) + birim(on) * kay * k; g = lambda P: kol(P, a, kolyon, L, r0 * k, r1 * k, sirt, 3.1); e = a + birim(kolyon) * L; lo, hi = np.minimum(a, e) - .066 * k, np.maximum(a, e) + .066 * k; V, T = yuzey(g, lo, hi, .0034, kuc); V2 = V; ag_ekle(M, V2, egim(g, V2, .0012), T, 'ceket', dugum, 1, .5)
# --- kalem tutan sağ el: sayfa düzlemi z=0, x sağa, y yukarı, z göze doğru; kalemin ucu başlangıç noktasında ---
A = birim((.835, -.08, .545))
YAZ = {'isaret': mm((76.5, -.4, 62.7), (43.3, 13.3, 60.6), (36.4, 5.5, 40.4), (21.5, 3.6, 24.6)), 'orta': mm((81.2, 9.9, 45), (52, 30, 42), (45, 13, 19), (27.3, 4.8, 8.6)), 'yuzuk': mm((90.6, 15.1, 27.5), (66, 32, 22), (62, 12, 11), (46, 1, 8.4)), 'serce': mm((101.3, 17.4, 12.5), (80, 27, 12), (76, 9.5, 8.4), (64, -3, 7.6)), 'bas': mm((122.6, -35.9, 46.6), (74, -33, 50), (46, -22.9, 40), (26.7, -13.6, 23.2))}
# --- sapı kavrayan sol el: sap yerel x boyunca, başparmak +x'te, ön kol (kx,ky,kz) yönünde ---
KOL = (-.075, .19, .25)
def kavrama(): u = lambda i: (1.5 - i) * .0212; f = {a: [(u(i) * 1.04, .0375 + .0022 * (i in (1, 2)), .020), (u(i), .0315, -.0215), (u(i) * .97, -.0035, -.0285), (u(i) * .95, -.0215, -.0095)] for i, a in enumerate(('isaret', 'orta', 'yuzuk', 'serce'))}; f['bas'] = [(.020, .046, .066), (.041, .021, .040), (.060, .0085, .0245), (.0765, .0045, .0115)]; return f
# --- feneri saran sağ el: gövde yerel z boyunca, ışık -z'ye; başparmak üstte öne uzanır ---
def halka(z, a, r, kay=(0, -.003, -.006, -.008)): return [(math.cos(math.radians(q)) * w, math.sin(math.radians(q)) * w, z + k) for q, w, k in zip(a, r, kay)]
FEN = {'isaret': halka(-.034, (12, -60, -121, -178), (.0345, .0335, .0275, .0262)), 'orta': halka(-.013, (6, -64, -126, -182), (.0360, .0345, .0280, .0262)), 'yuzuk': halka(.008, (-2, -70, -130, -184), (.0352, .0335, .0275, .0260)), 'serce': halka(.027, (-12, -76, -132, -182), (.0325, .0310, .0262, .0250)), 'bas': [(.020, .010, .070), (.012, .0275, .036), (.001, .0290, .004), (-.004, .0275, -.024)]}
# --- defteri alttan tutan sol el: sayfa düzlemi z=0, başparmak sayfanın üstünde, dört parmak arkada ---
TUT = {'isaret': mm((-72, -52, -30), (-40, -22, -33), (-20, -6, -27), (-3, 8, -19)), 'orta': mm((-58, -64, -35), (-18, -44, -38), (6, -32, -30), (26, -22, -19.5)), 'yuzuk': mm((-46, -79, -35), (-8, -67, -37), (14, -59, -29), (33, -53, -19)), 'serce': mm((-38, -94, -31), (-8, -90, -33), (10, -86, -27), (26, -82, -18)), 'bas': mm((-84, -114, -14), (-90, -83, 3), (-82, -56, 13.5), (-72.5, -30, 10.6))}
def kalem(k, d):
    D = yonel(A) @ rotz(-PI / 2); k.torna([(0, 0), (.0011, .0045), (.0013, .0055)], (0, 0, 0), D, 'komur', d, 8, .5); k.torna([(.0013, .0055), (.0036, .0195)], (0, 0, 0), D, 'kesit', d, 12, .8, uv=3); k.torna([(.0037, .0188), (.0038, .0205), (.0038, .1370)], (0, 0, 0), D @ roty(.3), 'boya_s', d, 6, .5, uv=6)
    k.torna([(.0039, .1360), (.0041, .1365), (.0041, .1385), (.0038, .1390), (.0038, .1400), (.0041, .1405), (.0041, .1425), (.0038, .1430), (.0040, .1437), (.0040, .1470)], (0, 0, 0), D, 'pirinc', d, 14, .6); k.torna([(.0037, .1465), (.0037, .1530), (.0030, .1545), (0, .1548)], (0, 0, 0), D, 'boya_k', d, 12, .9)
def el_feneri(k, d):
    D = rotx(-PI / 2); dis = []
    for i in range(27): dis += [(.0156, -.052 + i * .0035), (.0156, -.0502 + i * .0035), (.0148, -.0497 + i * .0035), (.0148, -.0487 + i * .0035)]
    k.torna([(0, -.0735), (.0118, -.0735), (.0138, -.0718), (.0140, -.061), (.0126, -.0595), (.0126, -.0565), (.0150, -.0550)] + dis + [(.0152, .0445), (.0152, .058), (.0138, .0595), (.0138, .0622), (.0165, .064), (.0200, .0705), (.0258, .0820), (.0270, .0855), (.0270, .0935), (.0258, .0945), (.0258, .0965), (.0270, .0975), (.0272, .1055), (.0262, .1070), (.0236, .1070), (.0232, .1030)], (0, 0, 0), D, 'siyah', d, 26, .5)
    k.torna([(.0068, 0), (.0068, .0016), (.0052, .0022), (.0050, .0034), (.0038, .0042), (0, .0044)], (0, .0150, -.0515), None, 'deri', d, 14, .1)
    for i in range(6): a = i / 6 * TAU; k.kutu(.0052, .0016, .0062, (math.cos(a) * .0270, math.sin(a) * .0270, -.0895), rotz(a + PI / 2), 'siyah', d, .0005, .6)
def bloknot(k, d, E=.15, B=.2):
    k.kutu(E + .008, B + .006, .0022, (0, -.001, -.0104), None, 'deri', d, .0008, .35); r = np.random.default_rng(3)
    for i in range(5): k.kutu(E - .0004 * i, B - .0006 * i, .0015, (float(r.uniform(-.0006, .0006)), float(r.uniform(-.0008, .0002)), -.00865 + i * .0017), rotz(float(r.uniform(-.004, .004))), 'kagit', d, .0002, .5 + .1 * i)
    n = 15; ad = (E - .016) / (n - 1); N = [(-E / 2 + .008 + ad * (t / 16 - 0), B / 2 - .001 + math.sin(t / 16 * TAU) * .0066, -.0045 + math.cos(t / 16 * TAU) * .0066) for t in range(16 * (n - 1) + 1)]; k.hortum(N, .00055, 'celik', d, 5, .5)
def hepsi():
    M = Model('eller', None); k0 = Kur(M); kalem(k0, 'yaz'); bloknot(k0, 'defter'); el_feneri(k0, 'fener'); koy(M, 'defter', TUT, (-.088, -.138, -.022), birim((-.30, -.92, .26)), birim((-.35, .10, -.93)), (-.34, -.88, .34), .30)
    koy(M, 'fener', FEN, (.036, -.026, .100), birim((.16, -.40, .90)), birim((.95, .28, 0)), (.20, -.44, .88), .40); on = birim((.60, -.76, .10)); koy(M, 'yaz', YAZ, (.1456, -.0438, .0272), on, (.55, .62, .52), (.56, -.76, .33), .30)
    KV = kavrama(); y = birim(KOL); W = np.array([0, .040, .034]) + y * .076; koy(M, 'kavra', KV, tuple(W), y, birim(np.cross((1, 0, 0), y) * -1), KOL, .385)
    return M
if __name__ == '__main__':
    M = hepsi(); S = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if S:
        RENK.update(deri=(.10, .055, .03), ceket=(.05, .06, .04)); k = Kur(M); k.cubuk((-.12, .003, -.002), (.14, .003, -.002), .0165, 'demir', 'kavra'); I = ((-.3, .5, .6, 9), (.6, .2, .4, 4))
        goster(M, S / 'yaz1.png', (.02, 0, .40), (.075, -.01, .02), (520, 520), 50, I, 20, ['yaz']); goster(M, S / 'def1.png', (.0, .0, .50), (0, -.03, 0), (520, 520), 50, I, 20, ['defter', 'yaz']); goster(M, S / 'fen1.png', (-.26, .24, .42), (0, 0, .02), (520, 520), 50, I, 20, ['fener']); goster(M, S / 'fen2.png', (-.36, -.02, -.06), (0, 0, .02), (520, 520), 50, I, 20, ['fener'])
    else: M.bitir(menzil=.05, zemin=False)
