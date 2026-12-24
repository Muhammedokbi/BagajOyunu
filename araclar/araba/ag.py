"""Üçgen ağ araçları: uzaklık alanı, alanla kesme, çokgen uzaklığı, yüzey çıkarma."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes
import fast_simplification as fs

def ag(P, N, M): return dict(P=np.asarray(P, np.float64).reshape(-1, 3, 3), N=np.asarray(N, np.float64).reshape(-1, 3, 3), M=np.asarray(M, np.int32).reshape(-1))
def bos(): return ag(np.zeros((0, 3, 3)), np.zeros((0, 3, 3)), np.zeros(0))
def topla(*a): a = [q for q in a if q is not None and len(q['P'])] or [bos()]; return ag(np.concatenate([q['P'] for q in a]), np.concatenate([q['N'] for q in a]), np.concatenate([q['M'] for q in a]))
def sec(a, m): return ag(a['P'][m], a['N'][m], a['M'][m])
def birim(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def yuzN(a): return birim(np.cross(a['P'][:, 1] - a['P'][:, 0], a['P'][:, 2] - a['P'][:, 0]))
def bilesen(T, n): e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]]); c, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False); return c, l[T[:, 0]]

def ornekle(a, ara=.006):
    """yüzeyden sık nokta ve normal örnekleri"""
    P, N = a['P'], a['N']; L = np.maximum.reduce([np.linalg.norm(P[:, i] - P[:, (i + 1) % 3], axis=1) for i in range(3)]); k = np.maximum(1, np.ceil(L / ara)).astype(int); op, on = [], []
    for n in np.unique(k):
        m = k == n; i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1)); q = (i + j) <= n; u = i[q] / n; v = j[q] / n; w = 1 - u - v; B = np.stack([w, u, v], 1)
        op.append(np.einsum('kb,fbc->fkc', B, P[m]).reshape(-1, 3)); on.append(np.einsum('kb,fbc->fkc', B, N[m]).reshape(-1, 3))
    op, on = np.concatenate(op), np.concatenate(on); _, i = np.unique(np.round(op / (ara * .5)).astype(np.int64), axis=0, return_index=True); return op[i], birim(on[i])

class Uzak:
    """kapalı ağın işaretli uzaklığı (içeride eksi)"""
    def __init__(s, a, ara=.006): s.p, s.n = ornekle(a, ara); s.t = cKDTree(s.p)
    def __call__(s, q, ust=np.inf):
        q = np.asarray(q, np.float64); d, i = s.t.query(q.reshape(-1, 3), workers=4, distance_upper_bound=ust); y = i < len(s.p); v = q.reshape(-1, 3)[y] - s.p[i[y]]; k = (v * s.n[i[y]]).sum(1); o = np.full(len(d), np.nan); o[y] = np.where(d[y] < .035, k, d[y] * np.where(k < 0, -1, 1)); return o.reshape(q.shape[:-1])

def cokgen(p):
    p = np.asarray(p, np.float64).reshape(-1, 2); a = p; e = np.roll(p, -1, 0) - p
    def f(u, v):
        s = np.shape(u); q = np.stack([np.ravel(u), np.ravel(v)], 1); out = np.empty(len(q))
        for b in range(0, len(q), 60000):
            w = q[b:b + 60000, None] - a[None]; t = np.clip((w * e).sum(2) / ((e * e).sum(1) + 1e-15), 0, 1); d = np.sqrt((((w - e[None] * t[..., None]) ** 2).sum(2)).min(1))
            y0, y1 = a[:, 1], np.roll(a[:, 1], -1); Q = q[b:b + 60000]; k = (y0[None] > Q[:, 1:2]) != (y1[None] > Q[:, 1:2]); xk = a[None, :, 0] + (Q[:, 1:2] - y0[None]) * e[None, :, 0] / np.where(np.abs(e[None, :, 1]) < 1e-12, 1e-12, e[None, :, 1]); ic = ((k & (Q[:, 0:1] < xk)).sum(1) % 2) == 1; out[b:b + 60000] = np.where(ic, -d, d)
        return out.reshape(s)
    return f

def incelt(a, f, boy=.03, tur=3):
    """f=0 çizgisine yakın üçgenleri kenarlarından böler; komşular aynı kenarı aynı biçimde böler"""
    for _ in range(tur):
        P, N, M = a['P'], a['N'], a['M']
        if not len(P): return a
        V = f(P.reshape(-1, 3)).reshape(-1, 3); L = np.stack([np.linalg.norm(P[:, i] - P[:, (i + 1) % 3], axis=1) for i in range(3)], 1); ya = np.minimum(np.abs(V), np.abs(np.roll(V, -1, 1))) < L * 1.15; B = (L > boy) & ya
        if not B.any(): return a
        k = B.sum(1); cp, cn, cm = [P[k == 0]], [N[k == 0]], [M[k == 0]]
        for say in (1, 2, 3):
            m = np.flatnonzero(k == say)
            if not len(m): continue
            b = B[m]; j = np.argmax(b, 1) if say == 1 else np.argmin(b, 1) if say == 2 else np.zeros(len(m), int); r = (j[:, None] + np.arange(3)) % 3; g = np.arange(len(m))[:, None]; p, n = P[m][g, r], N[m][g, r]
            op = [(p[:, q] + p[:, (q + 1) % 3]) / 2 for q in range(3)]; on = [birim(n[:, q] + n[:, (q + 1) % 3]) for q in range(3)]; p0, p1, p2 = p[:, 0], p[:, 1], p[:, 2]; n0, n1, n2 = n[:, 0], n[:, 1], n[:, 2]
            T = {1: [(p0, op[0], p2), (op[0], p1, p2)], 2: [(p0, p1, op[1]), (p0, op[1], op[2]), (op[1], p2, op[2])], 3: [(p0, op[0], op[2]), (p1, op[1], op[0]), (p2, op[2], op[1]), (op[0], op[1], op[2])]}[say]
            U = {1: [(n0, on[0], n2), (on[0], n1, n2)], 2: [(n0, n1, on[1]), (n0, on[1], on[2]), (on[1], n2, on[2])], 3: [(n0, on[0], on[2]), (n1, on[1], on[0]), (n2, on[2], on[1]), (on[0], on[1], on[2])]}[say]
            for x, y in zip(T, U): cp.append(np.stack(x, 1)); cn.append(np.stack(y, 1)); cm.append(M[m])
        a = ag(np.concatenate(cp), np.concatenate(cn), np.concatenate(cm))
    return a

def kes(a, f, boy=.03):
    """(f<0 tarafı, f>=0 tarafı)"""
    if not len(a['P']): return bos(), bos()
    if boy: a = incelt(a, f, boy)
    P, N, M = a['P'], a['N'], a['M']; V = f(P.reshape(-1, 3)).reshape(-1, 3); neg = V < 0; k = neg.sum(1); ic, dis = [sec(a, k == 3)], [sec(a, k == 0)]
    for say, hedef, diger in ((1, ic, dis), (2, dis, ic)):
        m = np.flatnonzero(k == say)
        if not len(m): continue
        yal = neg[m] if say == 1 else ~neg[m]; j = np.argmax(yal, 1); r = (j[:, None] + np.arange(3)) % 3; g = np.arange(len(m))[:, None]; p, n, v = P[m][g, r], N[m][g, r], V[m][g, r]
        t1 = (v[:, 0] / (v[:, 0] - v[:, 1]))[:, None]; t2 = (v[:, 0] / (v[:, 0] - v[:, 2]))[:, None]; q1, q2 = p[:, 0] + (p[:, 1] - p[:, 0]) * t1, p[:, 0] + (p[:, 2] - p[:, 0]) * t2; n1, n2 = birim(n[:, 0] + (n[:, 1] - n[:, 0]) * t1), birim(n[:, 0] + (n[:, 2] - n[:, 0]) * t2)
        hedef.append(ag(np.stack([p[:, 0], q1, q2], 1), np.stack([n[:, 0], n1, n2], 1), M[m])); diger.append(ag(np.concatenate([np.stack([q1, p[:, 1], p[:, 2]], 1), np.stack([q1, p[:, 2], q2], 1)]), np.concatenate([np.stack([n1, n[:, 1], n[:, 2]], 1), np.stack([n1, n[:, 2], n2], 1)]), np.concatenate([M[m], M[m]])))
    return topla(*ic), topla(*dis)

smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / k * .25
smax = lambda a, b, k: -smin(-a, -b, k)
yumusak = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def kutu(x, y, z, bx, by, bz, r=0): qx, qy, qz = np.abs(x) - bx + r, np.abs(y) - by + r, np.abs(z) - bz + r; return np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2) + np.minimum(np.maximum(np.maximum(qx, qy), qz), 0) - r
def kapsul(x, y, z, a, b, ra, rb=None): rb = ra if rb is None else rb; ba = np.subtract(b, a); px, py, pz = x - a[0], y - a[1], z - a[2]; h = np.clip((px * ba[0] + py * ba[1] + pz * ba[2]) / (ba @ ba), 0, 1); return np.sqrt((px - ba[0] * h) ** 2 + (py - ba[1] * h) ** 2 + (pz - ba[2] * h) ** 2) - (ra + (rb - ra) * h)

def yuzey(f, lo, hi, h, hedef=None, mal=0, icten=False, parca=None):
    """f=0 yüzeyi; hedef: üçgen sayısı; icten: normaller boşluğa bakar (içeriden görülen astar). Normal alanın eğiminden gelir."""
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ek = [lo[i] + np.arange(n[i]) * h for i in range(3)]; X = np.meshgrid(*ek, indexing='ij'); F = f(*X) if parca is None else np.concatenate([f(*[q[i:i + parca] for q in X]) for i in range(0, n[0], parca)])
    v, t, _, _ = marching_cubes(F.astype(np.float32), 0.0, spacing=(h, h, h)); v = v.astype(np.float32)
    if hedef and len(t) > hedef: v, t = fs.simplify(v, t.astype(np.int32), target_count=int(hedef)); v = np.asarray(v)
    G = [np.gradient(F, h, axis=i) for i in range(3)]; g = np.stack([map_coordinates(q, (v / h).T, order=1, mode='nearest') for q in G], 1); g = birim(g) * (-1 if icten else 1); P = (v + lo)[t]; yn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N = g[t]; ters = (yn * N.sum(1)).sum(1) < 0; P[ters] = P[ters][:, ::-1]; N = N.copy(); N[ters] = N[ters][:, ::-1]
    alan = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) > 1e-10; return ag(P[alan], N[alan], np.full(alan.sum(), mal))

def sinir(a, tol=1e-5):
    """ağın açık kenarlarından sıralı çizgiler"""
    P = a['P'].reshape(-1, 3); k = np.round(P / tol).astype(np.int64); _, ilk, ters = np.unique(k, axis=0, return_index=True, return_inverse=True); ters = ters.reshape(-1, 3); q = P[ilk]; E = np.concatenate([ters[:, [0, 1]], ters[:, [1, 2]], ters[:, [2, 0]]]); s = np.sort(E, 1); _, i, c = np.unique(s, axis=0, return_index=True, return_counts=True); return q, E[i[c == 1]]
def zincir(q, E):
    from collections import defaultdict
    kom = defaultdict(list)
    for a, b in E: kom[a].append(b); kom[b].append(a)
    gor, out = set(), []
    for bas in sorted(kom, key=lambda k: len(kom[k]) == 2):
        if bas in gor: continue
        l = [bas]; gor.add(bas)
        while True:
            s = [k for k in kom[l[-1]] if k not in gor]
            if not s: break
            l.append(s[0]); gor.add(s[0])
        out.append((q[l], len(l) > 2 and l[0] in kom[l[-1]]))
    return out
def boru(yol, r, kapali=False, yan=6, mal=0, yassi=1.0):
    """çizgi boyunca fitil"""
    y = np.asarray(yol, float); n = len(y); t = birim((np.roll(y, -1, 0) - np.roll(y, 1, 0)) if kapali else np.gradient(y, axis=0)); u = np.array([0, 1, .001]) if abs(t[0][1]) < .9 else np.array([1, 0, 0.]); R = []
    for i in range(n): u = birim(u - t[i] * (u @ t[i])); R.append((u, np.cross(t[i], u)))
    a = np.arange(yan) / yan * 2 * np.pi; H = np.array([[y[i] + (R[i][0] * np.cos(k) * yassi + R[i][1] * np.sin(k)) * r for k in a] for i in range(n)]); D = np.array([[R[i][0] * np.cos(k) + R[i][1] * np.sin(k) for k in a] for i in range(n)]); P, N = [], []
    for i in range(n if kapali else n - 1):
        j = (i + 1) % n
        for k in range(yan): l = (k + 1) % yan; P += [[H[i, k], H[j, k], H[j, l]], [H[i, k], H[j, l], H[i, l]]]; N += [[D[i, k], D[j, k], D[j, l]], [D[i, k], D[j, l], D[i, l]]]
    q = ag(P, N, np.full(len(P), mal)); ters = (yuzN(q) * q['N'].sum(1)).sum(1) < 0; q['P'][ters] = q['P'][ters][:, ::-1]; q['N'][ters] = q['N'][ters][:, ::-1]; return q
def kutuAg(c, b, pah=.0015, R=None, mal=0):
    """pahlı kutu"""
    c, b = np.array(c, float), np.array(b, float); R = np.eye(3) if R is None else np.array(R, float); P, N = [], []; ic = b - pah
    def dort(q, n): P.extend([[q[0], q[1], q[2]], [q[0], q[2], q[3]]]); N.extend([[n[0], n[1], n[2]], [n[0], n[2], n[3]]])
    for e in range(3):
        u, v = (e + 1) % 3, (e + 2) % 3
        for s in (-1, 1):
            q = [];
            for a, k in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = np.zeros(3); p[e] = s * b[e]; p[u] = a * ic[u]; p[v] = k * ic[v]; q.append(p)
            n = np.zeros(3); n[e] = s; dort(q, [n] * 4)
        for a in (-1, 1): # e eksenine koşut dört pah
            for k in (-1, 1):
                q = []; n = np.zeros(3); n[u] = a; n[v] = k; n = birim(n)
                for s, y in ((-1, 0), (1, 0), (1, 1), (-1, 1)): p = np.zeros(3); p[e] = s * ic[e]; p[u] = a * (ic[u] if y else b[u]); p[v] = k * (b[v] if y else ic[v]); q.append(p)
                dort(q, [n] * 4)
    P, N = np.array(P) @ R.T + c, np.array(N) @ R.T; a = ag(P, N, np.full(len(P), mal)); t = (yuzN(a) * a['N'].sum(1)).sum(1) < 0; a['P'][t] = a['P'][t][:, ::-1]; return a
def donX(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def donZ(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def yuzeye(f, p, tur=8, dis=.0006):
    """noktaları alanın sıfır yüzeyine indirir"""
    p = np.array(p, float); e = 1e-4
    for _ in range(tur): v = f(p[:, 0], p[:, 1], p[:, 2]); g = np.stack([(f(*(p + e * np.eye(3)[i]).T) - f(*(p - e * np.eye(3)[i]).T)) / (2 * e) for i in range(3)], 1); p = p - (v - dis)[:, None] * g / ((g * g).sum(1, keepdims=True) + 1e-9)
    return p
