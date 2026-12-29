"""Saç: kafa yüzeyinden çıkan tutamlar. Tutam yüzeye uyarak taranır, ağırlıkla düşer, istenen yerde kesilir, ucu incelir. Kıvırcıkta her tutam yay gibi döner.
Açılar derece: az 0 ön, 90 kulak, 180 arka; el yükseklik. Baş merkezi MZ."""
from kafa import *
MZ = np.array([0, 1.705, -.005], np.float32)
CIZGI = [(0, 27), (20, 29), (38, 28), (52, 22), (62, 10), (70, -4), (78, -7), (83, 10), (95, 18), (108, 4), (125, -20), (150, -42), (180, -49)] # saç çizgisi: (az, el)
def cizgi(L): a, e = np.radians(np.array(L, np.float32)).T; return lambda az: np.interp(np.abs(az), a, e)
def kaba(q, kulakli=True):
    """Tutamların değmediği sade kafa"""
    def f(P):
        Q = olc(q, P); d = elips(Q, (0, 1.716, -.008), (.0752 * q.en, .0865, .0980)); d = smin(d, elips(Q, (0, 1.722, .026), (.0590 * q.en, .0560, .0640)), .020); d = smin(d, elips(Q, (0, 1.654, .025), (.0585 * q.elma, .0780, .0615)), .022); d = smin(d, elips(Q, (.0435 * q.elma, 1.6620, .0560), (.0215, .0170, .0245)), .020); d = smin(d, kapsul(Q, (.009, 1.7015, .0828), (.044, 1.7015, .065), .0105, .0088), .014); d = smin(d, kapsul(Q, (0, 1.590, -.016), (0, 1.420, -.024), .054, .060), .018)
        return smin(d, elips(Q, (.0700, 1.672, -.016), (.0120, .0320, .0190)), .010) if kulakli else d
    return f
def grad(f, P, e=.0015): d0 = f(P); g = np.stack([f(P + np.eye(3, dtype=np.float32)[k] * e) - d0 for k in range(3)], 1); return d0, g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
def bir(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def acilar(P): v = P - MZ; return np.arctan2(v[:, 0], v[:, 2]), np.arctan2(v[:, 1], np.hypot(v[:, 0], v[:, 2]))
def kokler(f, r, n, kosul):
    """Koşulu sağlayan yönlerden n kök: nokta ve dışa yön"""
    L = []; m = 0
    while m < n: y = r.uniform(-.80, 1, n * 3); a = r.uniform(-PI, PI, n * 3); e = np.arcsin(y); k = kosul(a, e); L.append(np.stack([a[k], e[k]], 1)); m += int(k.sum())
    A = np.concatenate(L)[:n]; d = np.stack([np.sin(A[:, 0]) * np.cos(A[:, 1]), np.sin(A[:, 1]), np.cos(A[:, 0]) * np.cos(A[:, 1])], 1).astype(np.float32); u = np.full(n, .17, np.float32)
    for _ in range(40): u -= f(MZ + d * u[:, None]) * .85
    P = MZ + d * u[:, None]; return P.astype(np.float32), grad(f, P)[1], A
def dogrusal(h): return renk(h) ** 2.2
def serit(P, N, w, r, rk, uc_ac=1.25, dip_ko=.55, kalin=.35, sac_ton=.22, ince=False):
    """Tutam merkez çizgisinden (n,K,3) yaprak kesitli şerit. N: dışa yön, w: yarı genişlik (n,K). ince: iki köşeli, düz şerit"""
    n, K = P.shape[:2]; t = bir(np.gradient(P, axis=1)); N = bir(N - t * (N * t).sum(-1, keepdims=True)); b = np.cross(t, N); m = 2 if ince else 3; V = np.stack([P - b * w[..., None], P + b * w[..., None]] if ince else [P - b * w[..., None], P + N * (w * kalin)[..., None], P + b * w[..., None]], 2); Nn = np.stack([bir(N - b * .5), bir(N + b * .5)] if ince else [bir(N - b * .75), N, bir(N + b * .75)], 2); s = np.linspace(0, 1, K)[None, :, None]
    boy = np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1); ur, vr = r.random((n, 1, 1)), r.random((n, 1, 1)); gen = (w.max(1) / .012)[:, None, None]; U = np.stack([np.broadcast_to(ur + np.linspace(0, 1, m)[None, None] * gen, (n, K, m)), np.broadcast_to(vr + s * (boy / .10)[:, None, None], (n, K, m))], -1)
    ton = (1 + sac_ton * r.normal(0, 1, (n, 1, 1))).clip(.45, 1.8); g = ton * (dip_ko + (1 - dip_ko) * np.clip(s * 3, 0, 1)) * (1 + (uc_ac - 1) * s ** 2); C = np.concatenate([np.asarray(rk, np.float32) * np.broadcast_to(g[..., None], (n, K, m, 1)), np.ones((n, K, m, 1))], -1); i = np.arange(n * K * m).reshape(n, K, m); T = []
    for a in range(m - 1): p, q_, u, v = i[:, :-1, a], i[:, :-1, a + 1], i[:, 1:, a], i[:, 1:, a + 1]; T += [np.stack([p, q_, v], -1), np.stack([p, v, u], -1)]
    return V.reshape(-1, 3).astype(np.float32), Nn.reshape(-1, 3).astype(np.float32), U.reshape(-1, 2).astype(np.float32), np.clip(C.reshape(-1, 4), 0, 1).astype(np.float32), np.concatenate([x.reshape(-1, 3) for x in T]).astype(np.int32)
def yurut(f, P0, N0, boy, tara, r, K=9, kabar=.6, agir=.5, yum=.5, off=.004, sis=.02, dalga=0, sik=2.0, kes=None, savur=0, sap=.0035, kat=0):
    """Tutamı kökten uca yürütür. tara(P,N): tarama yönü; off: kafadan uzaklık; sis: en çok uzaklık; kes(az): uç yüksekliği; savur: ucun dışa kıvrılması"""
    n = len(P0); boy = np.broadcast_to(np.asarray(boy, np.float32), (n,)); off = np.broadcast_to(np.asarray(off, np.float32), (n,)); P = [P0]; N = [N0]; d = bir(N0 * kabar + tara(P0, N0)); ad = boy / (K - 1)
    for k in range(1, K):
        u = k / (K - 1); h = tara(P[-1], N[-1]); d = bir(d * (1 - yum) + h * yum + np.array([0, -1, 0]) * agir * u + N[-1] * savur * max(0, u - .55) * 2.2); p = P[-1] + d * ad[:, None]; m, g = grad(f, p.astype(np.float32)); lo = off * min(1, k / 2.0); p = p + g * np.maximum(lo - m, 0)[:, None] - g * (np.maximum(m - (off + sis), 0) * .6)[:, None]; P.append(p.astype(np.float32)); N.append(g); d = bir(P[-1] - P[-2])
    P, N = np.stack(P, 1), np.stack(N, 1); s = np.linspace(0, 1, K)
    if kes is not None: # kesim yüksekliğinde biter
        for i in range(n):
            az = np.arctan2(P[i, :, 0], P[i, :, 2] + .005); yk = kes(az) + r.normal(0, sap) + r.random() ** 1.5 * kat; a = np.flatnonzero(P[i, :, 1] < yk)
            if len(a): j = max(a[0], 1); o = float((P[i, j - 1, 1] - yk[j]) / max(P[i, j - 1, 1] - P[i, j, 1], 1e-5)) if a[0] else .25; u = (j - 1 + np.clip(o, 0, 1)) / (K - 1) * s; P[i] = np.stack([np.interp(u, s, P[i, :, k]) for k in range(3)], 1); N[i] = np.stack([np.interp(u, s, N[i, :, k]) for k in range(3)], 1)
    for _ in range(2): P[:, 1:-1] = P[:, 1:-1] * .5 + (P[:, :-2] + P[:, 2:]) * .25 # köşeleri yumuşat
    if np.any(dalga): t = bir(np.gradient(P, axis=1)); b = np.cross(t, bir(N)); fz = r.uniform(0, TAU, (n, 1)); L = (np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1) / .05)[:, None]; a = np.broadcast_to(np.asarray(dalga, np.float32), (n,))[:, None] * np.clip(s * 2.2, 0, 1); P = P + b * (a * np.sin(fz + s * L * sik * TAU))[..., None] + bir(N) * (a * .55 * np.cos(fz * 1.7 + s * L * sik * TAU))[..., None]
    return P, bir(N)
def en_prof(n, K, gen, r, uc=.10, kok=.55, sap=.25): s = np.linspace(0, 1, K)[None]; return (np.broadcast_to(np.asarray(gen, np.float32), (n,)) * (1 + sap * r.normal(0, 1, n)).clip(.5, 1.6))[:, None] * np.minimum(kok + (1 - kok) * np.clip(s / .22, 0, 1), 1) * (1 - (1 - uc) * s ** 2.6)
def yaylar(f, P0, N0, boy, r, K=14, rho=.0052, tur=1.6, gen=.0022, agir=.35, dag=.45, rk=(0, 0, 0), sac_ton=.25, uc_ac=1.5, tara=None):
    """Kıvırcık: her tutam kendi çevresinde döner"""
    n = len(P0); s = np.linspace(0, 1, K); boy = np.broadcast_to(np.asarray(boy, np.float32), (n,)); d0 = bir(N0 + r.normal(0, dag, (n, 3)) + (tara(P0, N0) if tara else 0)); yol = P0[:, None] + d0[:, None] * (s[None, :, None] * boy[:, None, None]) + np.array([0, -1, 0]) * (agir * boy[:, None, None] * s[None, :, None] ** 2); t = bir(np.gradient(yol, axis=1)); e1 = bir(np.cross(t, bir(r.normal(0, 1, (n, 1, 3))))); e2 = np.cross(t, e1); fz = r.uniform(0, TAU, (n, 1)); yn = r.choice((-1, 1), (n, 1)); a = fz + yn * s[None] * TAU * tur * r.uniform(.8, 1.25, (n, 1)); ro = rho * r.uniform(.75, 1.25, (n, 1)) * np.clip(.25 + s * 2.4, 0, 1)[None]; m = e1 * np.cos(a)[..., None] + e2 * np.sin(a)[..., None]; P = yol + m * ro[..., None]
    h = P.reshape(-1, 3).astype(np.float32); q, g = grad(f, h); h += g * np.maximum(.0015 - q, 0)[:, None]; P = h.reshape(n, K, 3); dis = bir(P - MZ); w = en_prof(n, K, gen, r, .30, .7); return serit(P, bir(m * .8 + dis), w, r, rk, uc_ac, .45, .5, sac_ton, True)
def hacim(q, r, cz, kalin, rk, h=.0042, ucgen=2600, tup=.0, sik=60, koyu=.42, kulakli=False):
    """Tutamların altındaki dolgun kütle: aradan ten görünmez. kalin(az,el): kalınlık"""
    f = kaba(q, kulakli); s0 = r.uniform(0, 99)
    def g(P):
        az, el = acilar(P); t = kalin(np.abs(az), el); d = f(P) - t; d = smax(d, (cz(az) - el) * .085, .006); return d + (tup * gur(P, sik, s0) if tup else 0)
    V, T = yuzey(g, (-.135, 1.50, -.15), (.135, 1.88, .14), h, ucgen); N = egim(g, V, .002); az, el = acilar(V); U = np.stack([az * .085 / .024, V[:, 1] / .10], 1).astype(np.float32); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    if float((np.cross(b - a, c - a) * N[T[:, 0]]).sum()) < 0: T = T[:, ::-1]
    return V, N, U, np.tile(np.array([*(np.asarray(rk) * koyu), 1], np.float32), (len(V), 1)), T
def topla(L):
    k = 0; T = []
    for q in L: T.append(q[4] + k); k += len(q[0])
    return tuple(np.concatenate([q[i] for q in L]) for i in range(4)) + (np.concatenate(T),)
# ---- tarama yönleri ----
def tepeden(cx=0, cy=1.795, cz=-.045, on=0): # tepedeki dönekten her yana
    c = np.array([cx, cy, cz], np.float32); return lambda P, N: (lambda v: bir(v - N * (v * N).sum(1, keepdims=True)))(P - c + np.array([0, 0, on], np.float32))
def sabit(v): v = np.asarray(v, np.float32); return lambda P, N: bir(v - N * (N @ v)[:, None])
def karis(*L): return lambda P, N: bir(sum(t(P, N) * w for t, w in L))
def oynak(t, r, g): # her tutam biraz başka yana
    kay = {}
    def h(P, N): d = kay.setdefault(len(P), r.normal(0, g, (len(P), 3)).astype(np.float32)); return bir(t(P, N) + d)
    return h
def kes_hat(L): a, y = np.array(L, np.float32).T; a = np.radians(a); return lambda az: np.interp(np.abs(az), a, y) # (az derece, y)
def kes_hat2(L): a, y = np.array(L, np.float32).T; a = np.radians(a); return lambda az: np.interp(az, a, y)
def dip_maske(L, ac=3.0, uz=2.0):
    """Ten dokusundaki saç dibi: çizginin üstü kapalı"""
    c = cizgi(L); return lambda az, el: ss(-math.radians(uz), math.radians(ac), el - c(az))
