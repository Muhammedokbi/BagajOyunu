"""Eşyalar: her işlev yerel çerçevede kurar, with K.yerde((x, y, z), ry): ... ile yerleştirilir. Aksi yazmıyorsa taban y=0, ön yüz +z."""
from yapi import *
class Esya(Yapi):
    # ---- yumuşak biçimler ----
    def minder(s, w, h, d, yer=(0, 0, 0), don=None, mat='bez2', us=(.42, .62, .42), kir=.012, n=(26, 14), cok=0.0, ton=None, dikis=True):
        """Şişkin, kırışık kumaş: yatak, yastık, çuval"""
        k = R(0, 99); V, U, F = [], [], []; e = lambda v, q: math.copysign(abs(v) ** q, v)
        for j in range(n[1] + 1):
            b = -PI / 2 + PI * j / n[1]
            for i in range(n[0] + 1): a = TAU * i / n[0]; x, y, z = e(math.cos(b), us[1]) * e(math.cos(a), us[0]), e(math.sin(b), us[1]), e(math.cos(b), us[1]) * e(math.sin(a), us[2]); V.append((x, y, z)); U.append((a / TAU * (w + d) * 2, (b / PI + .5) * (h + min(w, d))))
        V = np.array(V, np.float32); g = gur(V, 1.6, k) * kir * 1.6 + gur(V, 4.2, k + 5) * kir; P = V * np.array([w, h, d]) / 2 + V / np.maximum(np.linalg.norm(V, axis=1, keepdims=True), 1e-6) * g[:, None]; P[:, 1] -= cok * np.exp(-((V[:, 0]) ** 2 + (V[:, 2]) ** 2) * 2.2) * (V[:, 1] > 0)
        for j in range(n[1]):
            for i in range(n[0]): q = j * (n[0] + 1) + i; F.append((q, q + n[0] + 1, q + n[0] + 2, q + 1))
        s.M.ekle(P, F, U, mat, 'sabit', yer, don, ton)
        if dikis: L = [((w / 2 + .002) * e(math.cos(a), us[0]), 0, (d / 2 + .002) * e(math.sin(a), us[2])) for a in np.linspace(0, TAU, 40)]; s.hortum(np.array(L), .0045, mat, 'sabit', 5, ton, yer, don)
    def cuval(s, yer, ry=0.0, rz=0.0, L=.74, H=.40, D=.50, mat='cuval', bagli=True):
        with s.yerde(yer, 0, roty(ry) @ rotz(rz)):
            q = R(0, 99); nx, na = 30, 22; e = lambda v, g: math.copysign(abs(v) ** g, v); V, U, F = [], [], []
            for i in range(nx + 1): # boydan dilimler: iki uçta yassılıp büzülen, altı yere oturan çuval
                t = i / nx * 2 - 1; uc = abs(t) ** 7; w = D / 2 * (1 - .10 * abs(t) ** 3 + .05 * uc) ; hh = H / 2 * (1 - .82 * uc) * (1 - .10 * math.cos(t * 5 + q)); 
                for j in range(na + 1): a = j / na * TAU; y, z = e(math.sin(a), .72) * hh, e(math.cos(a), .52) * w; bz = .013 * math.sin(a * 7 + q) * abs(t) ** 2.2 + .012 * math.sin(t * 13 + a * 2 + q) * (1 - abs(t)) + .02 * mn.noise((t * 2.2 + q, y * 7, z * 7)); r_ = math.hypot(y, z) + 1e-6; y, z = y * (1 + bz / r_), z * (1 + bz / r_); y = max(y, -H * .40) if abs(t) < .9 else y; V.append((t * L / 2 * (1 + .03 * abs(z) / w * abs(t)), y - .02 * uc, z)); U.append((t * L / 2 + q, a / TAU * 1.5))
            F = [(i * (na + 1) + j, i * (na + 1) + j + 1, (i + 1) * (na + 1) + j + 1, (i + 1) * (na + 1) + j) for i in range(nx) for j in range(na)]; F = [f[::-1] for f in F] + [tuple(range(na)), tuple(nx * (na + 1) + j for j in range(na))[::-1]]; s.M.ekle(V, F, U, mat)
            for i in range(11): z = -D * .40 + i * D * .80 / 10; s.hortum([(-L * .470, .022, z), (-L * .490, .0, z + .018), (-L * .472, -.026, z + .03)], .0042, 'halat', n=4)
            if bagli: s.torna([(.085, -.055), (.050, -.02), (.027, .0), (.034, .02), (.060, .05), (.050, .062), (.0, .055)], (L * .49, .0, 0), rotz(-PI / 2), mat, n=14, ovl=lambda a: 1 + .16 * math.sin(a * 6)); s.torna([(.026, -.008), (.034, -.006), (.034, .008), (.026, .010)], (L * .49, .0, 0), rotz(-PI / 2), 'halat', n=10)
    def ortu(s, f, nu, nv, mat, ton=None, kal=.004): s.yuzey(f, nu, nv, mat, ton=ton, kal=kal)
    # ---- mobilya ----
    def masa(s, w, d, h, mat='kereste2', kal=.045, bacak=.07, orta=True, tahta=5, cekmece=0, yosun=0.0):
        e = d / tahta
        for i in range(tahta): s.tahta(w + R(-.006, .006), e - .004, kal, (R(-.004, .004), h - kal / 2 + R(-.001, .001), -d / 2 + e * (i + .5)), None, mat, egri=.35, yosun=yosun)
        iw, id = w / 2 - .07, d / 2 - .06
        for x in (-iw, iw):
            for z in (-id, id): s.dikme(h - kal, bacak, bacak, (x, 0, z), mat, yosun=yosun)
        for z in (-id, id): s.tahta(iw * 2 - bacak, .10, .022, (0, h - kal - .055, z), rotx(PI / 2), mat, yosun=yosun)
        for x in (-iw, iw): s.tahta(id * 2 - bacak, .10, .022, (x, h - kal - .055, 0), roty(PI / 2) @ rotx(PI / 2), mat); (s.tahta(id * 2 - bacak, .055, .03, (x, .16, 0), roty(PI / 2), mat) if orta else None)
        if orta: s.tahta(iw * 2, .055, .03, (0, .16, 0), None, mat)
        for i in range(cekmece): x = (i - (cekmece - 1) / 2) * (w * .8 / cekmece); s.kutu(w * .7 / cekmece, .085, .02, (x, h - kal - .055, id + .02), None, mat); s.torna([(0, .016), (.011, .013), (.007, .0), (.007, -.01)], (x, h - kal - .055, id + .04), rotx(PI / 2), 'pirinc', n=10)
    def sandalye(s, w=.42, mat='kereste2'):
        """Arkalık -z'de"""
        for i in range(3): s.tahta(w + .02, w / 3 - .004, .026, (0, .447, -w / 2 + w / 3 * (i + .5)), None, mat, egri=.4)
        for x in (-1, 1): s.cubuk((x * (w / 2 - .02), 0, w / 2 - .01), (x * (w / 2 - .035), .435, w / 2 - .04), .018, mat, n=8, r2=.021); s.arada((x * (w / 2 - .015), 0, -w / 2 + .0), (x * (w / 2 - .03), .96, -w / 2 - .055), .036, .032, mat); s.cubuk((x * (w / 2 - .025), .2, w / 2 - .02), (x * (w / 2 - .02), .22, -w / 2 - .008), .011, mat, n=6)
        for y in (.62, .76, .90): s.tahta(w - .06, .062, .016, (0, y, -w / 2 - .024 - (y - .62) * .09), rotx(PI / 2 - .06), mat, egri=.6)
        for z in (w / 2 - .02, -w / 2): s.cubuk((-(w / 2 - .03), .13, z), (w / 2 - .03, .13, z), .011, mat, n=6)
    def yatak(s, w=.95, L=2.0, h=.42):
        """Baş -z'de; altı boş (saklanılır)"""
        for x in (-1, 1):
            for z, b in ((-1, .92), (1, .62)): s.dikme(b, .07, .07, (x * (w / 2 - .03), 0, z * (L / 2 - .04)), 'kereste'); s.torna([(0, .05), (.03, .035), (.036, .012), (.026, -.004)], (x * (w / 2 - .03), b, z * (L / 2 - .04)), None, 'kereste', n=10)
            s.tahta(L - .1, .13, .032, (x * (w / 2 - .012), h - .01, 0), roty(PI / 2) @ rotx(PI / 2), 'kereste')
        for z, b, n in ((-1, .56, 3), (1, .40, 1)):
            for i in range(n): s.tahta(w - .1, .12, .022, (0, b + i * .13, z * (L / 2 - .04)), rotx(PI / 2), 'kereste')
        for i in range(9): s.tahta(w - .06, .11, .02, (0, h + .012, -L / 2 + .15 + i * (L - .3) / 8), None, 'kereste')
        s.minder(w - .05, .17, L - .10, (0, h + .105, 0), None, 'cuval', (.16, .5, .16), .010, (36, 12), .015, .75); s.minder(.62, .15, .36, (.01, h + .235, -L / 2 + .27), roty(.07) @ rotx(.10), 'kagit', (.42, .72, .42), .012, (26, 12), .035, .9)
        k = R(0, 99)
        def f(u, v): # battaniye: iki yandan sarkar, ortası dalgalı, başta katlı
            x = (u - .5) * (w + .36); y = h + .215; e = w / 2 - .02; z = -L / 2 + .52 + v * (L - .60) + .05 * mn.noise((u * 3, k, 2)); g = mn.noise((u * 4 + k, v * 5, 1)); q = mn.noise((u * 11, v * 9 + k, 4))
            if abs(x) > e: t = abs(x) - e; x2 = math.copysign(e + .040 + .018 * math.sin(v * 31 + k) * t * 5, x); y = y - t - .02; x = x2
            else: y += .022 * g + .010 * q - .03 * (abs(x) / e) ** 6
            return x + .008 * q, y + (.018 if v < .07 else 0), z
        s.ortu(f, 34, 30, 'bez', .35, .010)
    def dolap(s, w, h, d, mat='kereste2', ar=.15, metal=False, cizgi=True):
        """Saklanılan dolap: ön yüz z=0'da, gövde -z'ye. Ortada ar kadar aralık, içi dolu"""
        t = .022 if not metal else .006
        for x in (-1, 1): (s.kutu(t, h, d, (x * (w / 2 - t / 2), h / 2, -d / 2), None, mat, pah=.004) if metal else [s.tahta(h, d / 3 - .003, t, (x * (w / 2 - t / 2), h / 2, -d / 6 - i * d / 3), rotz(PI / 2) , mat) for i in range(3)])
        s.kutu(w, .035, d + .03, (0, h + .0, -d / 2 + .012), None, mat, pah=.008); s.kutu(w, .07, d, (0, .035, -d / 2), None, mat, pah=.006); s.kutu(w - .02, h - .06, .014, (0, h / 2, -d + .008), None, mat)
        if not metal: s.kutu(w + .06, .05, d + .08, (0, h + .035, -d / 2 + .02), None, mat, pah=.016)
        g = (w - ar) / 2 - .004
        for q in (-1, 1): # kapaklar: aralık, kapakların tam kapanmamış hâli
            x = q * (ar / 2 + g / 2); H = h - .10
            if metal:
                s.kutu(g, H, .024, (x, .07 + H / 2, .016), None, mat, pah=.004); [s.kutu(g * .55, .010, .010, (x, .07 + H * .86 - i * .026, .029), rotx(.5), mat, pah=.002) for i in range(5)]; s.kutu(g - .06, H * .62, .006, (x, .07 + H * .42, .030), None, mat, pah=.003)
            else:
                for i in range(2): s.tahta(H, g / 2 - .002, .020, (x + (i - .5) * g / 2, .07 + H / 2, .010), rotz(PI / 2) @ rotx(PI / 2), mat, egri=.4)
                for y in (.16, .5, .86): s.tahta(g - .03, .085, .016, (x, .07 + H * y, .028), rotx(PI / 2), mat, egri=.4)
            s.hortum([(q * (ar / 2 + .045), h * .47, .030), (q * (ar / 2 + .045), h * .475, .058), (q * (ar / 2 + .045), h * .565, .058), (q * (ar / 2 + .045), h * .57, .030)], .006, 'demir', n=7)
            for y in (.18, .82): s.kutu(.018, .075, .030, (q * (w / 2 + .004), .07 + H * y, .012), None, 'demir', pah=.004)
        s.M.ekle([(-ar / 2 - .01, .07, .001), (ar / 2 + .01, .07, .001), (ar / 2 + .01, h - .03, .001), (-ar / 2 - .01, h - .03, .001)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'karanlik') # dışarıdan içerisi görünmez, içeriden dışarısı görünür
    def raf(s, w, d=.24, mat='kereste', kal=.032):
        s.tahta(w, d, kal, (0, 0, 0), None, mat)
        for x in (-w / 2 + .14, w / 2 - .14): s.hortum([(x, -.016, d / 2 - .03), (x, -.03, d / 2 - .035), (x, -.09, .0), (x, -.17, -d / 2 + .02), (x, -.02, -d / 2 + .012)], .007, 'demir', n=6)
    # ---- kap kacak ----
    def kavanoz(s, r=.045, h=.13, mat='cam', kapak='pas'): s.torna([(0, .002), (r * .9, .002), (r, .012), (r, h * .74), (r * .78, h * .86), (r * .78, h * .92)], (0, 0, 0), None, mat, n=16); s.torna([(r * .84, h * .88), (r * .86, h * .90), (r * .86, h * 1.0), (r * .80, h * 1.01), (0, h * 1.015)], (0, 0, 0), None, kapak, n=16)
    def konserve(s, r=.037, h=.105, mat='pas'):
        P = [(0, .003), (r * .93, .003), (r, 0), (r * 1.02, .004), (r, .008)] + [(r * (1 + (.018 if i % 2 else 0)), h * (.25 + i * .06)) for i in range(9)] + [(r, h - .008), (r * 1.02, h - .004), (r, h), (r * .93, h - .004), (0, h - .004)]; s.torna(P, (0, 0, 0), None, mat, n=16)
    def sise(s, r=.036, h=.27, mat='cam'): s.torna([(0, .004), (r * .92, .0), (r, .010), (r, h * .58), (r * .80, h * .68), (r * .38, h * .78), (r * .34, h * .95), (r * .42, h * .955), (r * .42, h * .985), (r * .30, h)], (0, 0, 0), None, mat, n=14)
    def tencere(s, r=.12, h=.13, mat='demir'): s.torna([(0, .004), (r * .82, .0), (r * .97, .02), (r, h), (r * 1.04, h + .002), (r * 1.03, h + .006), (r * .96, h - .002), (r * .93, .024), (0, .012)], (0, 0, 0), None, mat, n=22); [s.hortum([(q * r * .99, h * .78, -.03), (q * (r + .035), h * .80, -.024), (q * (r + .035), h * .80, .024), (q * r * .99, h * .78, .03)], .005, mat, n=6) for q in (-1, 1)]
    def kova(s, r=.14, h=.26, mat='sac', kulp=.55):
        s.torna([(0, .012), (r * .72, .012), (r * .73, 0), (r * .75, .0), (r * .82, h * .33), (r * .835, h * .34), (r * .82, h * .36), (r, h), (r * 1.03, h), (r * 1.03, h - .010), (r * .985, h - .004), (r * .72, .02), (0, .018)], (0, 0, 0), None, mat, n=22); s.hortum([(math.cos(a) * r * 1.02, h - .02 + math.sin(a) * r * 1.1 * math.cos(kulp), math.sin(a) * r * 1.1 * math.sin(kulp)) for a in np.linspace(0, PI, 13)], .0035, 'demir', n=5)
    def varil(s, r=.29, h=.88, mat='pas', yan=False):
        P = [(0, .012), (r * .95, .012), (r * .97, 0), (r * 1.01, .002), (r * 1.0, .016)]
        for y in (.33, .66): P += [(r, h * y - .022), (r * 1.03, h * y - .008), (r * 1.03, h * y + .008), (r, h * y + .022)]
        P += [(r, h - .016), (r * 1.01, h - .002), (r * .97, h), (r * .95, h - .012), (0, h - .012)]
        with s.yerde(don=rotz(PI / 2) if yan else np.eye(3)): s.torna(P, (0, 0, 0), None, mat, n=30); s.torna([(0, .02), (.028, .018), (.030, 0)], (r * .62, h - .012, 0), None, 'demir', n=8); s.torna([(0, .014), (.016, .012), (.018, 0)], (-r * .6, h - .012, .05), None, 'demir', n=8)
    def bidon(s, mat='boya_y', w=.34, h=.44, d=.16):
        """Mazot bidonu (jerrycan)"""
        s.kutu(w, h - .06, d, (0, (h - .06) / 2, 0), None, mat, pah=.028)
        for q in (-1, 1): [s.arada((-w * .34, .07, q * (d / 2 + .001)), (w * .34, h - .14, q * (d / 2 + .001)), .020, .010, mat), s.arada((w * .34, .07, q * (d / 2 + .001)), (-w * .34, h - .14, q * (d / 2 + .001)), .020, .010, mat)]
        for z in (-.045, 0, .045): s.hortum([(-w * .10, h - .07, z), (-w * .10, h - .02, z), (w * .30, h - .02, z), (w * .30, h - .07, z)], .0095, mat, n=7)
        s.torna([(.030, 0), (.030, .035), (.036, .036), (.036, .052), (.0, .056)], (-w * .32, h - .075, 0), rotz(.5), mat, n=12); s.kutu(w * .02 + .012, h - .08, d + .006, (0, (h - .06) / 2, 0), None, mat, pah=.004)
    def gaz_lambasi(s, cam=True):
        """Fitilli masa lambası, 0.32 m; camı ayrı durur"""
        s.torna([(0, .0), (.075, .0), (.078, .006), (.062, .018), (.034, .026), (.030, .036), (.060, .052), (.072, .072), (.066, .094), (.036, .106), (.030, .112), (.034, .118), (.036, .128), (.026, .132)], (0, 0, 0), None, 'pirinc', n=24); s.torna([(0, .012), (.012, .010), (.012, 0)], (.044, .122, 0), rotz(-PI / 2), 'pirinc', n=8); s.cubuk((.03, .122, 0), (.046, .122, 0), .003, 'pirinc')
        for i in range(8): a = i / 8 * TAU; s.kutu(.004, .016, .010, (math.cos(a) * .036, .136, math.sin(a) * .036), roty(-a), 'pirinc', pah=.001)
        if cam: s.torna([(.026, .130), (.036, .150), (.040, .172), (.034, .200), (.023, .235), (.021, .300), (.023, .304)], (0, 0, 0), None, 'cam', n=18)
    def gemici_feneri(s, cam=False, asili=False):
        """Elde taşınan gaz feneri, 0.34 m. Işık y=0.15'te"""
        s.torna([(0, 0), (.080, 0), (.084, .006), (.082, .050), (.070, .062), (.040, .068), (.038, .080), (.048, .084), (.048, .090)], (0, 0, 0), None, 'pas', n=22); s.torna([(.030, .205), (.050, .206), (.054, .214), (.040, .232), (.046, .236), (.046, .248), (.024, .262), (.0, .266)], (0, 0, 0), None, 'pas', n=20)
        for q in (-1, 1): s.hortum([(q * .060, .055, 0), (q * .080, .075, 0), (q * .084, .15, 0), (q * .078, .215, 0), (q * .044, .240, 0)], .0062, 'pas', n=7)
        for i in range(4): a = i / 4 * TAU + .4; s.hortum([(math.cos(a) * .046, .088, math.sin(a) * .046), (math.cos(a) * .064, .15, math.sin(a) * .064), (math.cos(a) * .048, .208, math.sin(a) * .048)], .0016, 'demir', n=5)
        s.hortum([(math.cos(a) * .080, .205 + math.sin(a) * .125, 0) for a in np.linspace(0, PI, 15)] if asili else [(math.cos(a) * .082, .20 + math.sin(a) * .045, math.sin(a) * .105) for a in np.linspace(0, PI, 15)], .0024, 'demir', n=5)
        if cam: s.torna([(.044, .090), (.055, .120), (.058, .150), (.052, .185), (.042, .206)], (0, 0, 0), None, 'cam', n=18)
    # ---- aletler ----
    def balta(s, L=.72):
        """Sapın dibi (0,0,0), sap +y; ağız +x'e bakar, başı y=L-.06'da"""
        s.hortum([(.012, 0, 0), (-.004, L * .12, 0), (.0, L * .4, 0), (.008, L * .72, 0), (.0, L, 0)], .0165, 'kereste2', n=9, sivri=lambda t: 1.15 - .3 * math.sin(t * PI) ** .7); y = L - .065; V = [(-.055, y - .030, -.016), (-.055, y + .034, -.016), (-.055, y + .034, .016), (-.055, y - .030, .016), (.030, y - .026, -.017), (.030, y + .032, -.017), (.030, y + .032, .017), (.030, y - .026, .017), (.120, y - .062, -.0014), (.126, y + .062, -.0014), (.126, y + .062, .0014), (.120, y - .062, .0014)]; F = [(0, 3, 2, 1), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 9, 8), (6, 7, 11, 10), (5, 6, 10, 9), (7, 4, 8, 11), (8, 9, 10, 11)]; s.M.ekle(V, F, [(v[0], v[1]) for v in V], 'pas', duz=True, ton=.4)
    def kurek(s, L=1.05):
        """Ağzın ucu (0,0,0), sap +y"""
        def f(u, v): e = .105 * (1 - .62 * max(0, .42 - v) / .42 * (max(0, .42 - v) / .42) ** .6); x = (u - .5) * 2 * e; return x, v * .30, .028 * (x / .105) ** 2 + .020 * (1 - v) ** 2 * -1 + .014
        s.yuzey(f, 10, 12, 'pas', kal=.003, ton=.5); s.hortum([(0, .16, .010), (0, .27, .012), (0, .36, 0), (0, .46, 0)], .021, 'pas', n=9, sivri=lambda t: .55 + .45 * min(1, t * 2)); s.hortum([(0, .40, 0), (.004, L * .7, 0), (0, L, 0)], .0165, 'kereste2', n=9); s.hortum([(0, L - .01, 0), (-.030, L + .035, 0), (-.056, L + .10, 0)], .011, 'kereste2', n=7); s.hortum([(0, L - .01, 0), (.030, L + .035, 0), (.056, L + .10, 0)], .011, 'kereste2', n=7); s.cubuk((-.066, L + .105, 0), (.066, L + .105, 0), .0135, 'kereste2', n=9)
    def kazma(s, L=.92): s.hortum([(0, 0, 0), (.004, L * .5, 0), (0, L, 0)], .0175, 'kereste2', n=9, sivri=lambda t: .9 + .35 * t ** 4); s.hortum([(-.27, L - .115, 0), (-.16, L - .065, 0), (0, L - .045, 0), (.16, L - .065, 0), (.25, L - .105, 0)], .023, 'pas', n=7, sivri=lambda t: .22 + .78 * math.sin(t * PI) ** .6)
    def halat_kangal(s, r=.17, tur=6, kal=.013):
        N = []; [N.append((math.cos(i * TAU / 24) * (r + .014 * math.sin(i * 1.7)), kal + i / 24 / tur * kal * 5 + .004 * math.sin(i * 2.1), math.sin(i * TAU / 24) * (r + .014 * math.cos(i * 1.3)))) for i in range(24 * tur)]; s.hortum(N, kal, 'halat', n=6)
    def zincir(s, N, r=.0056, boy=.05, mat='pas'):
        """Noktalar boyunca bakla bakla zincir"""
        N = np.asarray(N, np.float32); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(N, axis=0), axis=1))]); n = max(1, int(L[-1] / (boy * .74))); al = lambda t: np.array([np.interp(t, L, N[:, k]) for k in range(3)])
        for i in range(n):
            t = (i + .5) / n * L[-1]; p, q = al(max(0, t - .01)), al(min(L[-1], t + .01)); D = yonel(q - p) @ rotx(PI / 2 * (i % 2) + R(-.2, .2)); a = boy / 2 - r; b = boy * .32; H = [(a * .55 * math.copysign(1, math.cos(w)) * min(1, abs(math.cos(w)) * 1.7) + a * .45 * math.cos(w), b * math.sin(w), 0) for w in np.linspace(0, TAU, 13)]; s.hortum(np.array(H), r, mat, n=5, yer=tuple(al(t)), don=D)
    def kasa(s, w, h, d, mat='kereste', kapak=True, yosun=.1):
        """Çıtalı tahta sandık"""
        for y, n in ((.012, 1),): s.kutu(w - .03, .018, d - .03, (0, y, 0), None, mat)
        ny = max(2, round(h / .16)); e = h / ny
        for i in range(ny):
            y = e * (i + .5)
            for q in (-1, 1): s.tahta(w, e - .010, .018, (0, y, q * (d / 2 - .009)), rotx(PI / 2), mat, yosun=yosun); s.tahta(d - .036, e - .010, .018, (q * (w / 2 - .009), y, 0), roty(PI / 2) @ rotx(PI / 2), mat, yosun=yosun)
        for x in (-1, 1):
            for z in (-1, 1): s.tahta(h, .055, .018, (x * (w / 2 - .035), h / 2, z * (d / 2 + .009)), rotz(PI / 2) @ rotx(PI / 2), mat, yosun=yosun); [s.civi((x * (w / 2 - .035), e * (i + .5), z * (d / 2 + .018)), (0, 0, z), .005) for i in range(ny)]
        if kapak: nz = max(2, round(d / .17)); [s.tahta(w + .02, d / nz - .004, .02, (0, h + .010, -d / 2 + d / nz * (i + .5)), None, mat, yosun=yosun) for i in range(nz)]
    def sandik(s, w=1.4, h=.8, d=.6, mat='kereste'):
        """Un ambarı: eğik kapaklı büyük sandık, demir köşebentli"""
        s.kasa(w, h * .86, d, mat, False); n = 4
        for i in range(n): s.tahta(w + .05, d / n - .003, .026, (0, h * .86 + .045 - i * .012 + .012, -d / 2 + d / n * (i + .5)), rotx(.055), mat)
        for x in (-w * .34, w * .34): s.kutu(.045, .008, d + .03, (x, h * .86 + .055, 0), rotx(.055), 'demir', pah=.002); s.kutu(.045, .16, .008, (x, h * .80, d / 2 + .022), None, 'demir', pah=.002)
        s.torna([(.028, 0), (.030, .008), (0, .012)], (0, h * .74, d / 2 + .020), rotx(PI / 2), 'demir', n=12)
    def odun(s, L=.9, r=.10, don=None):
        """Yarılmış odun ya da yuvarlak kütük, x boyunca"""
        if don is None and R() < .45: s.tomruk(L, r * R(.72, .95), r * R(.72, .95), (0, 0, 0), None, n=9, seg=2); return
        a = R(1.5, 3.3); n = 6; K = [(0, 0)] + [(math.cos(a * (i / n) - a / 2) * r * 1.15, math.sin(a * (i / n) - a / 2) * r * 1.15) for i in range(n + 1)]; K = np.array(K, np.float32); K -= K.mean(0); g, kp = uzat(K, L, 2, lambda p, u: p + np.array([0, .004 * math.sin(u * 5), 0])); V, F, U = g; D = rotx(R(0, TAU)) if don is None else don; m = len(K) + 1
        dis = [f for f in F if 1 <= f[0] % m < m - 2]; ic = [f for f in F if not 1 <= f[0] % m < m - 2]; t = R(); s.M.ekle(V, dis, U, 'kabuk', 'sabit', (0, 0, 0), D, t); s.M.ekle(V, ic, U, 'kesit2', 'sabit', (0, 0, 0), D, t); [s.M.ekle(v, f, q * 3 + .5, 'kesit', 'sabit', (0, 0, 0), D, t) for v, f, q in kp]
    # ---- toprak ----
    def tumsek(s, rx, h, rz, mat='toprak', n=(26, 9), tas=5, kir=.10):
        """Kazılmış toprak yığını"""
        k = R(0, 99); s.yuzey(lambda u, v: (math.cos(u * TAU) * v * rx * (1 + .10 * mn.noise((math.cos(u * TAU) * 2 + k, math.sin(u * TAU) * 2, 0))), h * (1 - v * v) ** 1.15 * (1 + .22 * mn.noise((v * 3 * math.cos(u * TAU) + k, v * 3 * math.sin(u * TAU), 2))) + kir * .35 * mn.noise((v * 9 * math.cos(u * TAU) + k, v * 9 * math.sin(u * TAU), 5)) * (1 - v ** 6) - .03 * v ** 8, -math.sin(u * TAU) * v * rz), *n, mat, ton=R(.3, .7), yosun=.15)
        for _ in range(tas): a, q = R(0, TAU), R(.55, 1.12); s.kaya(R(.03, .08), (math.cos(a) * rx * q, max(.0, h * (1 - q * q)) + .01, math.sin(a) * rz * q), (1.2, .8, 1), roty(R(0, 6)), bol=1, yosun=.3)
    # ---- tabela ----
    def tabela_diregi(s, h=2.1, n=3): s.dikme(h + .25, .105, .105, (0, -.2, 0), 'kereste', yosun=.35); s.torna([(.075, 0), (.0, .075)], (0, h + .045, 0), roty(PI / 4), 'kereste', n=4, yosun=.6); [s.kaya(R(.07, .12), (math.cos(a) * .15, .02, math.sin(a) * .15), (1.2, .8, 1), roty(a), bol=1, yosun=.6) for a in (.3, 1.6, 2.9, 4.4, 5.5)]
    def ok_tahtasi(s, w=1.02, h=.22, t=.030):
        """Yön oku: sivri uçlu eski tahta. Merkez (0,0,0), ok +x'e"""
        a, b = w / 2, h / 2; K = [(-a, -b), (a - .11, -b), (a, 0), (a - .11, b), (-a, b), (-a + .02, b * .3), (-a + .005, -b * .2)]; m = len(K); z = t / 2; du = R(0, 9)
        V = [(x, y, z) for x, y in K] + [(x, y, -z) for x, y in K]; s.M.ekle(V, [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] , [(v[0] + du, v[1] + du) for v in V], 'kereste2', ton=.4, duz=True); W, F, U = [], [], []
        for i in range(m): x0, y0 = K[i]; x1, y1 = K[(i + 1) % m]; q = len(W); W += [(x0, y0, z), (x0, y0, -z), (x1, y1, -z), (x1, y1, z)]; F.append((q, q + 1, q + 2, q + 3)); L = math.hypot(x1 - x0, y1 - y0); U += [(0, 0), (0, t), (L, t), (L, 0)]
        s.M.ekle(W, F, U, 'kereste2', ton=.4, duz=True); [s.civi((x, y, q * z), (0, 0, q), .008) for x in (-.40, -.34) for y in (-.04, .05) for q in (-1, 1)]
