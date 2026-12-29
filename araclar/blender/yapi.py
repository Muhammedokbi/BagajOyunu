"""Duvar, çatı, döşeme gibi yapı parçaları. acik: [(u0, u1, y0, y1)] duvar boyunca metre, oyundaki duvar() ile aynı."""
from ortak import *
import ortak
def bol(a, b, lo, hi):
    """a-b aralığını rastgele parçalara böler"""
    k, o = [a], a
    while b - o > hi: o += R(lo, hi); k.append(o)
    if b - k[-1] < lo * .5 and len(k) > 1: k.pop()
    return list(zip(k, k[1:] + [b]))
def cikar(a, b, l):
    """[a,b] aralığından l aralıklarını düşer"""
    q = [(a, b)]
    for c, d in l:
        y = []
        for x0, x1 in q:
            if d <= x0 or c >= x1: y.append((x0, x1)); continue
            if c > x0: y.append((x0, c))
            if d < x1: y.append((d, x1))
        q = y
    return q
class Yapi(Kur):
    def cerceve(s, x0, z0, x1, z1): L = math.hypot(x1 - x0, z1 - z0); d = np.array([(x1 - x0) / L, 0, (z1 - z0) / L]); return L, d, np.array([-d[2], 0, d[0]])
    def sac_levha(s, w, h, yer, don, mat, dugum='sabit', ton=None): s.kutu(w, h, .01, yer, don, mat, dugum, .002, ton)
    def dolgu(s, x0, z0, x1, z1, y0, h, kal, acik, mat):
        """Açıklıklı düz duvar gövdesi (taşların arkasındaki harç, kütüklerin arasındaki dolgu)"""
        L, d, n = s.cerceve(x0, z0, x1, z1); D = np.stack([d, [0, 1, 0], n], 1); u = 0.0
        def koy(a, b, c, e):
            if b - a < .02 or e - c < .02: return
            m = (a + b) / 2; s.kutu(b - a, e - c, kal, (x0 + d[0] * m, y0 + (c + e) / 2, z0 + d[2] * m), D, mat, pah=.004, ton=.5)
        for a, b, c, e in sorted(acik): koy(u, a, 0, h); koy(a, b, 0, c); koy(a, b, e, h); u = b
        koy(u, L, 0, h)
    def tas_yuz(s, w, h, yer, don, cik=.05, mat='tas', ton=None, yosun=.25, dugum='sabit', nu=4, nv=3):
        """Duvardan taşan tek taşın yüzü"""
        k = R(0, 99); V, U = [], []; du = np.array([R(0, 9), R(0, 9)]); e = [R(-.07, .07) for _ in range(4)]; kn = min(.30, .045 / (w / 2)), min(.36, .045 / (h / 2)); A = (-1, -1 + kn[0], R(-.2, .2), 1 - kn[0], 1); B = (-1, -1 + kn[1], 1 - kn[1], 1); nu, nv = 4, 3
        for j, b in enumerate(B):
            for i, a in enumerate(A):
                kos = i in (0, nu) and j in (0, nv); x = a * (.93 if kos else 1) + e[0] * b * .35 * (abs(a) > .5); y = b * (.90 if kos else 1) + e[1] * a * .35; g = mn.noise((a * 1.3 + k, b * 1.3, k * .3)); kr = i in (0, nu) or j in (0, nv); z = -.026 if kr else cik * (1 + g * .7); V.append((x * w / 2, y * h / 2, z)); U.append((x * w / 2 + du[0], y * h / 2 + du[1]))
        F = [(i + j * (nu + 1), i + 1 + j * (nu + 1), i + 1 + (j + 1) * (nu + 1), i + (j + 1) * (nu + 1)) for j in range(nv) for i in range(nu)]; s.M.ekle(V, F, U, mat, dugum, yer, don, ton, yosun)
    def tas_blok(s, w, h, d, yer, don=None, mat='tas', ton=None, yosun=.25, dugum='sabit', kir=.018):
        """Yontma taş: yüzleri düz, kenarları dar pahlı, köşeleri hafif oynak. Büyük taşın yüzü ayrıca dalgalı"""
        H = np.array([w, h, d], np.float32) / 2; p = min(R(.013, .024), float(H.min()) * .30); K = {(x, y, z): np.array([R(-1, 1), R(-1, 1), R(-1, 1)]) * np.minimum(kir * .75, H * .16) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)}
        V, U, F, G = [], [], [], {}; du = np.array([R(0, 9), R(0, 9)]); ince = w * h * d > .055; k = R(0, 99); m = 3 if ince else 1
        for ek in range(3):
            e1, e2 = (ek + 1) % 3, (ek + 2) % 3
            for yn in (-1, 1):
                ix = len(V)
                for j in range(m + 1):
                    for i in range(m + 1):
                        a, b_ = i / m * 2 - 1, j / m * 2 - 1; v = np.zeros(3); v[ek] = yn * H[ek]; v[e1] = a * (H[e1] - p); v[e2] = b_ * (H[e2] - p); o = np.zeros(3)
                        for s1 in (-1, 1):
                            for s2 in (-1, 1): q = [0, 0, 0]; q[ek], q[e1], q[e2] = yn, s1, s2; o += K[tuple(q)] * (1 + s1 * a) * (1 + s2 * b_) / 4
                        v = v + o
                        if ince and 0 < i < m and 0 < j < m: v[ek] += yn * (mn.noise((v[0] * 2.4 + k, v[1] * 2.4, v[2] * 2.4 + ek * 5)) * kir * 1.1)
                        if abs(a) == 1 and abs(b_) == 1: G[(ek, yn, int(a), int(b_))] = len(V)
                        V.append(v); u = {0: (v[2], v[1]), 1: (v[0], v[2]), 2: (v[0], v[1])}[ek]; U.append(np.array(u) + du)
                for j in range(m):
                    for i in range(m): c = ix + i + j * (m + 1); f = (c, c + 1, c + m + 2, c + m + 1); F.append(f if yn > 0 else f[::-1])
        for ek in range(3):
            e1, e2 = (ek + 1) % 3, (ek + 2) % 3
            for y1 in (-1, 1):
                for y2 in (-1, 1): q = (G[(e1, y1, y2, -1)], G[(e1, y1, y2, 1)], G[(e2, y2, 1, y1)], G[(e2, y2, -1, y1)]); F.append(q if y1 * y2 < 0 else q[::-1])
        for x in (-1, 1):
            for y in (-1, 1):
                for z in (-1, 1): q = (G[(0, x, y, z)], G[(1, y, z, x)], G[(2, z, x, y)]); F.append(q if x * y * z > 0 else q[::-1])
        s.M.ekle(V, F, U, mat, dugum, yer, don, ton, yosun)
    def tas_duvar(s, x0, z0, x1, z1, y0, h, kal, acik=(), mat='tas', ic=True, yosun=.3, boy=(.34, .74), sira=(.2, .33), ust=False, kose=True, lento='kereste'):
        """İki yüzü taş örgülü duvar; açıklıkların yanında blok taşlar, üstünde lento"""
        L, d, n = s.cerceve(x0, z0, x1, z1); s.dolgu(x0, z0, x1, z1, y0, h, kal - .062, acik, 'harc'); Y = bol(0, h, *sira)
        for yan in ((1, -1) if ic else (1,)):
            D = np.stack([d * yan, [0, 1, 0], n * yan], 1)
            for i, (a, b) in enumerate(Y):
                ac = [(p, q) for p, q, c, e in acik if e > a + .06 and c < b - .06]
                for p, q in cikar(-kal * .5 if kose else 0, L + kal * .5 if kose else L, ac):
                    for u, v in bol(p, q, *boy):
                        if v - u < .07: continue
                        m = (u + v) / 2; s.tas_yuz(v - u - .010, b - a - .010, (x0 + d[0] * m + n[0] * yan * (kal / 2 - .012), y0 + (a + b) / 2, z0 + d[2] * m + n[2] * yan * (kal / 2 - .012)), D, R(.010, .040), mat, None, yosun * (1.5 - (a + b) / 2 / h) * (1 if yan > 0 else .3))
        D = np.stack([d, [0, 1, 0], n], 1)
        for p, q, c, e in acik:
            for u, yn in ((p, -1), (q, 1)):
                for i, (a, b) in enumerate(bol(c, e, .22, .36)): g = .20 if i % 2 else .30; m = u + yn * g / 2; s.tas_blok(g, b - a - .012, kal + .05, (x0 + d[0] * m, y0 + (a + b) / 2, z0 + d[2] * m), D, mat, None, yosun * .5)
            m = (p + q) / 2; g = q - p + .56
            if e < h - .1: (s.kiris(g, kal + .07, .2, (x0 + d[0] * m, y0 + e + .1, z0 + d[2] * m), D @ np.eye(3), lento) if lento == 'kereste' else s.tas_blok(g, .26, kal + .07, (x0 + d[0] * m, y0 + e + .13, z0 + d[2] * m), D, mat, None, yosun))
            if c > .1: s.tas_blok(q - p + .3, .1, kal + .12, (x0 + d[0] * m, y0 + c - .03, z0 + d[2] * m), D, mat, None, yosun)
        if ust:
            for u, v in bol(0, L, .4, .8): m = (u + v) / 2; s.tas_blok(v - u - .01, .14, kal + .08, (x0 + d[0] * m, y0 + h + .05, z0 + d[2] * m), D @ rotz(R(-.02, .02)), mat, None, yosun * 1.6)
    def kutuk_duvar(s, x0, z0, x1, z1, y0, h, acik=(), r=.118, tasma=.24, yarim=False, mat='kereste'):
        """Yatay kütük duvar: köşede başları dışarı taşar, açıklıklarda kesilir. yarim: komşu duvara göre yarım kütük yukarıda"""
        L, d, n = s.cerceve(x0, z0, x1, z1); s.dolgu(x0, z0, x1, z1, y0, h, .075, acik, 'harc'); a = r * 1.80; y = r * (.85 if not yarim else .0); D = yonel(d)
        while y < h + r * .3:
            ac = [(p, q) for p, q, c, e in acik if e > y + r * .2 and c < y - r * .2]
            for p, q in cikar(-tasma - R(0, .06), L + tasma + R(0, .06), ac):
                if q - p < .1: continue
                m = (p + q) / 2; s.tomruk(q - p, r * R(.93, 1.05), r * R(.93, 1.05), (x0 + d[0] * m + n[0] * R(-.008, .008), y0 + y, z0 + d[2] * m + n[2] * R(-.008, .008)), D, n=12, mat=mat, yosun=.18 if y < .5 else .05, budak=.45)
            y += a
        for p, q, c, e in acik: # kasa: kütük uçlarını tutan dikme ve başlık
            for u in (p, q): m = u + (.02 if u == p else -.02); s.kutu(.055, e - c + .04, .27, (x0 + d[0] * m, y0 + (c + e) / 2, z0 + d[2] * m), np.stack([d, [0, 1, 0], n], 1), 'kereste2', pah=.008)
            for v in ((c, e) if c > .1 else (e,)): m = (p + q) / 2; s.kutu(q - p + .16, .06, .3, (x0 + d[0] * m, y0 + v, z0 + d[2] * m), np.stack([d, [0, 1, 0], n], 1), 'kereste2', pah=.01)
    def tahta_duvar(s, x0, z0, x1, z1, y0, h, kal, acik=(), en=(.15, .24), mat='kereste', dik=True, iki=True, yosun=.1, ara=.006, eksik=0.0):
        """Tahta kaplama. iki: içte de tahta; eksik: düşmüş tahta payı"""
        L, d, n = s.cerceve(x0, z0, x1, z1); D = np.stack([d, [0, 1, 0], n], 1); t = .022
        for yan in ((1, -1) if iki else (1,)):
            o = n * yan * (kal / 2 - t / 2)
            if dik:
                for u, v in bol(0, L, *en):
                    if yan > 0 and R() < eksik: continue
                    m = (u + v) / 2; ac = [(c, e) for p, q, c, e in acik if p < v - .02 and q > u + .02]; ek = R(-.03, .03) if yan > 0 else 0
                    for a, b in cikar(0 if ek > -.0 else -ek * .5, h, ac):
                        if b - a > .06: s.tahta(b - a, v - u - ara, t, (x0 + d[0] * m + o[0], y0 + (a + b) / 2, z0 + d[2] * m + o[2]), np.stack([[0, 1, 0], n * yan, np.cross([0, 1, 0], n * yan)], 1), mat, yosun=yosun, kes=mat, seg=max(1, min(2, round((b - a) / 1.6))))
            else:
                for a, b in bol(0, h, *en):
                    for u, v in cikar(0, L, [(p, q) for p, q, c, e in acik if c < b - .02 and e > a + .02]):
                        for p, q in bol(u, v, 1.6, 3.2):
                            if q - p < .05: continue
                            m = (p + q) / 2; s.tahta(q - p - .004, b - a - ara, t, (x0 + d[0] * m + o[0], y0 + (a + b) / 2, z0 + d[2] * m + o[2]), np.stack([d, n * yan, np.cross(d, n * yan)], 1) @ rotx(.05 if yan > 0 else 0), mat, yosun=yosun, kes=mat)
        for p, q, c, e in acik:
            for u in (p, q): s.kutu(.07, e - c + .07, kal + .05, (x0 + d[0] * u, y0 + (c + e) / 2, z0 + d[2] * u), D, 'kereste2', pah=.008)
            for v in ((c, e) if c > .1 else (e,)): s.kutu(q - p + .14, .07, kal + .06, (x0 + d[0] * (p + q) / 2, y0 + v, z0 + d[2] * (p + q) / 2), D, 'kereste2', pah=.008)
    def tugla_duvar(s, x0, z0, x1, z1, y0, h, kal, acik=(), boy=.225, sira=.074, yosun=.12, ek=0.0, mat='tugla'):
        """Şaşırtmalı tuğla örgü, tek yüz (dış). ek: köşede dönen pay"""
        L, d, n = s.cerceve(x0, z0, x1, z1); D = np.stack([d, [0, 1, 0], n], 1); s.dolgu(x0, z0, x1, z1, y0, h, kal - .02, acik, 'harc'); i, y = 0, 0.0
        while y < h - .02:
            ac = [(p, q) for p, q, c, e in acik if e > y + .02 and c < y + sira - .02]
            for p, q in cikar(-ek, L + ek, ac):
                u = p - (boy / 2 if i % 2 else 0)
                while u < q - .01:
                    a, b = max(u, p), min(u + boy, q); u += boy
                    if b - a < .03: continue
                    m = (a + b) / 2; c = R(-.004, .005); s.M.ekle(*tugla(b - a - .012, sira - .012, .05), mat, 'sabit', (x0 + d[0] * m + n[0] * (kal / 2 + .002 + c), y0 + y + sira / 2, z0 + d[2] * m + n[2] * (kal / 2 + .002 + c)), D @ rotz(R(-.012, .012)), None, yosun)
            y += sira; i += 1
    def doseme(s, x0, x1, z0, z1, y, en=(.16, .25), mat='kereste', boyuna=True, delik=(), t=.032, yosun=0.0, dugum='sabit', civili=True):
        """Tahta döşeme: boyuna True ise tahtalar x boyunca. delik: (x0, x1, z0, z1)"""
        a0, a1, b0, b1 = (z0, z1, x0, x1) if boyuna else (x0, x1, z0, z1)
        for a, b in bol(a0, a1, *en):
            D2 = [((p, q) if boyuna else (u, v)) for p, q, u, v in delik if (b > u + .02 and a < v - .02 if boyuna else b > p + .02 and a < q - .02)]
            for c, e in cikar(b0, b1, D2):
                for p, q in bol(c, e, 1.7, 3.6):
                    m, w = (p + q) / 2, (a + b) / 2; g = R(-.003, .002); s.tahta(q - p - .005, b - a - .006, t, (m, y - t / 2 + g, w) if boyuna else (w, y - t / 2 + g, m), None if boyuna else roty(PI / 2), mat, dugum, yosun=yosun, egri=.5, seg=None if civili else 1)
                    for k in ((p + .07, q - .07) if civili else ()):
                        for o in (-.05, .05): s.civi((k, y + g + .001, w + o) if boyuna else (w + o, y + g + .001, k), r=.006, dugum=dugum)
    def yamac(s, W, L, T, D, tur='hartama', yosun=.5, eksik=.0, mer=True, kapak=(1, 1)):
        """Tek çatı yüzü. D: x boy, y dışa, z saçağa doğru; T: üst kenarın ortası"""
        T = np.asarray(T, np.float32); yer = lambda u, v, z=0: tuple(T + D @ np.array([u, z, v]))
        if tur == 'hartama':
            n = round(L / .29); a = L / n
            for i in range(n):
                v = L - i * a
                for u0, u1 in bol(-W / 2, W / 2, .15, .31):
                    if R() < eksik: continue
                    b = u1 - u0 - .008; e = a * 1.55 + R(-.03, .05); pul(s, b, e, .02, yer((u0 + u1) / 2, v - e / 2 + R(-.02, .035), .028), D @ rotx(.062) @ roty(R(-.03, .03)), yosun)
            s.kutu(W, .02, L, yer(0, L / 2, -.02), D, 'kereste', pah=.004, ton=.3)
        else:
            N = int(W / .0762) * 4
            for k0, k1 in bol(0, L, 1.5, 2.1):
                m = 5; V, U = [], []; du = R(0, 9); kv = R(0, 9)
                for j in range(m + 1):
                    for i in range(N + 1): x = -W / 2 + W * i / N; z = k0 - .06 + (k1 - k0 + .1) * j / m; V.append((x, .0095 * math.sin(x / .0762 * TAU) + .012 * mn.noise((x * .8 + kv, z * 1.2, 1)) + .012 * (1 - j / m), z)); U.append((x + du, z))
                F = [(i + 1 + j * (N + 1), i + j * (N + 1), i + (j + 1) * (N + 1), i + 1 + (j + 1) * (N + 1)) for j in range(m) for i in range(N)]; s.M.ekle(V, F, U, 'sac', 'sabit', yer(0, 0, .02), D, None, yosun * .3); s.M.ekle(np.array(V) - [0, .003, 0], [f[::-1] for f in F], U, 'sac', 'sabit', yer(0, 0, .02), D, None, 0)
            for v in np.arange(.2, L, .8): s.kiris(W - .04, .07, .045, yer(0, v, -.02), D, 'kereste', seg=3) # aşıklar
        s.tahta(W + .04, .15, .024, yer(0, L + .008, -.045), D @ rotx(PI / 2), 'kereste', yosun=.3)
        for x, v in ((-1, kapak[0]), (1, kapak[1])):
            if v: s.tahta(L + .04, .17, .026, yer(x * (W / 2 + .012), L / 2, -.05), np.stack([D[:, 2], D[:, 0] * x, np.cross(D[:, 2], D[:, 0] * x)], 1), 'kereste', yosun=.3)
        if mer:
            for u in np.linspace(-W / 2 + .2, W / 2 - .2, max(2, round(W / .75))): s.kiris(L - .03, .075, .1, yer(u, L / 2 - .01, -.085), np.stack([D[:, 2], D[:, 1], np.cross(D[:, 2], D[:, 1])], 1), 'kereste', seg=2)
    def cati_kaplama(s, w, d, y, aci, tasma=.45, tur='hartama', yosun=.5, mahya=True, eksik=.0, mer=True, yz=0.0):
        """Kırma çatı, mahya x boyunca: oyundaki cati(w, d, y, aci, tasma) ile aynı yüzey"""
        h = d / 2 * math.tan(aci); L = (d / 2 + tasma) / math.cos(aci); W = w + tasma * 2
        for q in (1, -1): z, yn = np.array([0, -math.sin(aci), q * math.cos(aci)]), np.array([0, math.cos(aci), q * math.sin(aci)]); D = np.stack([np.cross(yn, z), yn, z], 1); s.yamac(W, L, (0, y + h + .07, yz), D, tur, yosun, eksik, mer)
        if mahya:
            for q in (1, -1): D = rotx(q * aci); s.tahta(W + .06, .17, .024, tuple(np.array([0, y + h + .1, yz]) + D @ np.array([0, .012, q * .07])), D, 'kereste', yosun=.6)
        return y + h
    def egik(s, W, L, orta, don, tur='sac', yosun=.4, mer=True):
        """Tek eğimli sundurma çatısı. don: +z yüzü aşağı inen kenara bakar"""
        D = np.asarray(don, np.float32); s.yamac(W, L, np.asarray(orta, np.float32) - D[:, 2] * L / 2, D, tur, yosun, 0, mer)
    def alinlik(s, x, d, y, aci, mat='kereste', kal=.12, yn=1, delik=None, yz=0.0):
        """Çatının üçgen yüzü: dikey tahtalar, x'te durur, z boyunca d"""
        t = math.tan(aci); D = np.stack([[0, 1, 0], [yn, 0, 0], np.cross([0, 1, 0], [yn, 0, 0])], 1)
        for a, b in bol(-d / 2, d / 2, .15, .23):
            m = (a + b) / 2; h = (d / 2 - max(abs(a), abs(b))) * t; h2 = (d / 2 - abs(m)) * t
            if h2 < .06: continue
            for yn2 in (1, -1): s.tahta(h2 + .02, b - a - .006, .022, (x + yn * yn2 * (kal / 2 - .011), y + h2 / 2, yz + m), D, mat, yosun=.12, kes=mat)
        void = delik
    def basamak(s, x0, z0, x1, z1, y0, y1, en, n, mat='kereste', yanlik=True, korkuluk=None):
        """Tahta merdiven kolu: (x0,z0) dip, (x1,z1) tepe"""
        d = np.array([x1 - x0, 0, z1 - z0]); L = np.linalg.norm(d); d = d / L; w = np.array([-d[2], 0, d[0]]); D = np.stack([w, [0, 1, 0], np.cross(w, [0, 1, 0])], 1)
        for i in range(n): u = (i + .5) / n; s.tahta(en, L / n + .035, .042, tuple(np.array([x0, y0 + (y1 - y0) * (i + 1) / n - .021, z0]) + d * L * u), D, mat, yosun=.1)
        if yanlik:
            for q in (-1, 1): a = np.array([x0, y0 - .02, z0]) + w * q * (en / 2 + .02) - d * .12; b = np.array([x1, y1 - .06, z1]) + w * q * (en / 2 + .02); s.arada(a, b, .24, .05, mat, tur='kiris', yukari=tuple(w * q))
def pul(s, w, L, t, yer, D, yosun):
    """Tek hartama: üstü, önü ve yanları"""
    a, b = w / 2, L / 2; e = R(-.004, .006); V = [(-a, t / 2 * .4, -b), (a, t / 2 * .4, -b), (a, t / 2 + e, b), (-a, t / 2, b), (-a, t / 2, b), (a, t / 2 + e, b), (a, -t / 2, b), (-a, -t / 2, b), (-a, t / 2 * .4, -b), (-a, t / 2, b), (-a, -t / 2, b), (-a, -t / 2, -b), (a, t / 2 * .4, -b), (a, t / 2 + e, b), (a, -t / 2, b), (a, -t / 2, -b)]; o = np.array([R(0, 9), R(0, 9)]); U = [(v[2] + o[0], v[0] + v[1] + o[1]) for v in V]; s.M.ekle(V, [(3, 2, 1, 0), (7, 6, 5, 4), (8, 11, 10, 9), (12, 13, 14, 15)], U, 'hartama', 'sabit', yer, D, None, yosun * R(.4, 1.3))
def tugla(w, h, d):
    """Pahlı tuğla yüzü"""
    a, b, p = w / 2, h / 2, .006; V = [(-a + p, -b + p, 0), (a - p, -b + p, 0), (a - p, b - p, 0), (-a + p, b - p, 0), (-a, -b, -p * 1.4), (a, -b, -p * 1.4), (a, b, -p * 1.4), (-a, b, -p * 1.4), (-a, -b, -d), (a, -b, -d), (a, b, -d), (-a, b, -d)]; o = np.array([R(0, 9), R(0, 9)]); return V, [(0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3), (8, 9, 5, 4), (9, 10, 6, 5), (10, 11, 7, 6), (11, 8, 4, 7)], [(v[0] + o[0], v[1] + o[1]) for v in V]
def kiremit_yamac(s, W, L, T, D, eksik=.02, yosun=.5, a=.185, g=.30, v0=None, atla=None):
    """Alaturka kiremit: altta oluk, üstte yarım silindir kiremitler tek tek"""
    T = np.asarray(T, np.float32); yer = lambda u, v, z=0: tuple(T + D @ np.array([u, z, v])); n = int(W / a); a = W / n; m = int(math.ceil(L / g)); g = L / m; K = 5
    for i in range(n): # oluklar
        u = -W / 2 + a * (i + .5); V, U = [], []; o = R(0, 9)
        vb = max(0, v0(u)) if v0 else 0
        if vb > L - .05: continue
        for v in (vb, L + .05): V += [(math.cos(q) * a * .56, .030 - math.sin(q) * .045, v) for q in np.linspace(0, PI, K)]; U += [(j * .05 + o, v) for j in range(K)]
        s.M.ekle(V, [(j + 1, j, j + K, j + K + 1) for j in range(K - 1)], U, 'kiremit', 'sabit', yer(u, 0), D, None, yosun * .6)
    for i in range(n + 1):
        for j in range(m):
            if R() < eksik or (v0 and j * g < v0(-W / 2 + a * i) - g * .4) or (atla and atla(yer(-W / 2 + a * i, (j + .5) * g))): continue
            u = -W / 2 + a * i; e = R(-.012, .012); r0, r1, t = a * .36, a * .44, g * 1.25; V, U = [], []; o = (R(0, 9), R(0, 9))
            for r, v, c in ((r0, 0, 0), (r1, t, .012), (r1 - .014, t, .012)): V += [(math.cos(q) * r, math.sin(q) * r * .92 + c, v) for q in np.linspace(0, PI, K + 1)]; U += [(k * .035 + o[0], v + o[1]) for k in range(K + 1)]
            k = K + 1; F = [(q, q + 1, q + k + 1, q + k) for q in range(K)] + [(k + q, k + q + 1, 2 * k + q + 1, 2 * k + q) for q in range(K)]; s.M.ekle(V, [f[::-1] for f in F], U, 'kiremit', 'sabit', yer(u + e, j * g + R(-.015, .02), .034 + R(0, .006)), D @ roty(R(-.035, .035)) @ rotx(-.035), None, yosun * R(.3, 1.3))
Yapi.kiremit_yamac = kiremit_yamac
def kiremit_cati(s, w, d, y, aci, tasma=.45, eksik=.02, yosun=.5):
    """cati() ile aynı yüzey, kiremitli; mahya x boyunca"""
    h = d / 2 * math.tan(aci); L = (d / 2 + tasma) / math.cos(aci); W = w + tasma * 2
    for q in (1, -1):
        z, yn = np.array([0, -math.sin(aci), q * math.cos(aci)]), np.array([0, math.cos(aci), q * math.sin(aci)]); D = np.stack([np.cross(yn, z), yn, z], 1); T = np.array([0, y + h + .05, 0]); yer = lambda u, v, c=0: tuple(T + D @ np.array([u, c, v])); s.kiremit_yamac(W, L, T, D, eksik, yosun); s.kutu(W, .024, L, yer(0, L / 2, -.022), D, 'kereste', pah=.004, ton=.35)
        for u in np.linspace(-W / 2 + .12, W / 2 - .12, max(3, round(W / .62))): s.kiris(L - .02, .085, .11, yer(u, L / 2 - .01, -.09), np.stack([D[:, 2], D[:, 1], np.cross(D[:, 2], D[:, 1])], 1), 'kereste', seg=2)
        s.tahta(W, .13, .024, yer(0, L + .006, -.03), D @ rotx(PI / 2), 'kereste', yosun=.3)
    for i in range(int(W / .33)): u = -W / 2 + .33 * (i + .5); s.torna([(.105, -.19), (.088, .19)], (u, y + h + .045, R(-.01, .01)), rotz(PI / 2) @ roty(0), 'kiremit', n=9, aci=TAU, yosun=yosun)
    return y + h
Yapi.kiremit_cati = kiremit_cati
def tas_doseme(s, x0, x1, z0, z1, y, en=(.38, .62), boy=(.42, .85), mat='tas', yosun=.15, delik=(), kal=.07):
    """Düzensiz taş levha döşeme"""
    for a, b in bol(z0, z1, *en):
        for u, v in cikar(x0, x1, [(p, q) for p, q, c, e in delik if b > c + .02 and a < e - .02]):
            for p, q in bol(u, v, *boy): s.tas_blok(q - p - .014, kal, b - a - .014, ((p + q) / 2, y - kal / 2 + R(-.006, .004), (a + b) / 2), rotx(R(-.008, .008)) @ rotz(R(-.008, .008)), mat, None, yosun, kir=.006)
    s.kutu(x1 - x0, .03, z1 - z0, ((x0 + x1) / 2, y - kal + .012, (z0 + z1) / 2), None, 'harc', ton=.3)
Yapi.tas_doseme = tas_doseme
