"""Yontma: uzaklık işlevleri (SDF) numpy ızgarasında hesaplanır, yüzeyi çıkarılır, Blender'ın Decimate'i ile sadeleştirilir. P: (n,3) dizi, birim metre."""
from ortak import *
from skimage.measure import marching_cubes
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def kapsul(P, a, b, r0, r1=None):
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); d = b - a; q = P - a; t = np.clip(q @ d / max(float(d @ d), 1e-12), 0, 1); return np.linalg.norm(q - t[:, None] * d, axis=1) - (r0 + ((r0 if r1 is None else r1) - r0) * t)
def elips(P, c, r, don=None):
    q = P - np.asarray(c, np.float32); q = q if don is None else q @ np.asarray(don, np.float32); r = np.asarray(r, np.float32); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1) + 1e-9; return k0 * (k0 - 1) / k1
def zincir(P, N, R, k=.004):
    d = None
    for i in range(len(N) - 1): e = kapsul(P, N[i], N[i + 1], R[i], R[i + 1]); d = e if d is None else smin(d, e, k)
    return d
def _izgara(lo, hi, h): n = [max(4, int(math.ceil((b - a) / h)) + 1) for a, b in zip(lo, hi)]; X = np.meshgrid(*[np.linspace(a, a + h * (m - 1), m, dtype=np.float32) for a, m in zip(lo, n)], indexing='ij'); return n, np.stack([x.ravel() for x in X], 1)
def yuzey(f, lo, hi, h, ucgen=None):
    """İşlevin sıfır yüzeyi. Önce kaba ızgara, sonra yalnız yüzeyin çevresi ince hesaplanır. Dönen: V, T"""
    n, P = _izgara(lo, hi, h); K = 4; kn, KP = _izgara([v - h * K for v in lo], [v + h * K * 2 for v in hi], h * K); kd = f(KP).reshape(kn); D = np.full(len(P), h * 3, np.float32); ix = np.stack(np.unravel_index(np.arange(len(P)), n), 1) // K + 1; ix = np.minimum(ix, np.array(kn) - 2); yk = np.zeros(len(P), bool); kod = np.zeros(len(P), np.float32) + 1e9
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): v = kd[ix[:, 0] + dx, ix[:, 1] + dy, ix[:, 2] + dz]; m = np.abs(v) < np.abs(kod); kod[m] = v[m]
    yk = np.abs(kod) < h * K * 1.9; D[~yk] = np.sign(kod[~yk]) * h * 3; D[yk] = f(P[yk]); V, T, _, _ = marching_cubes(D.reshape(n), 0, spacing=(h, h, h), gradient_direction='ascent', allow_degenerate=False); V = V.astype(np.float32) + np.asarray(lo, np.float32); return (V, T) if ucgen is None or len(T) <= ucgen else sade(V, T, ucgen)
def sade(V, T, hedef):
    me = bpy.data.meshes.new('s'); me.from_pydata(V.tolist(), [], T.tolist()); o = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = hedef / len(T); m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); q = o.evaluated_get(dg).to_mesh(); q.calc_loop_triangles(); W = np.empty(len(q.vertices) * 3, np.float32); q.vertices.foreach_get('co', W); X = np.empty(len(q.loop_triangles) * 3, np.int32); q.loop_triangles.foreach_get('vertices', X); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return W.reshape(-1, 3), X.reshape(-1, 3)
def egim(f, V, e=.0006):
    N = np.empty_like(V)
    for k in range(3): d = np.zeros(3, np.float32); d[k] = e; N[:, k] = f(V + d) - f(V - d)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
def kutu_ayir(V, N, T, olcek=1.0, ek=()):
    """Her üçgen baskın eksenine göre düzlemsel uv alır; ayrılan köşeler çoğaltılır"""
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; e = np.abs(np.cross(b - a, c - a)).argmax(1); K = T * 3 + e[:, None]; u, geri = np.unique(K, return_inverse=True); i, x = u // 3, u % 3; W = V[i]; U = np.where((x == 0)[:, None], W[:, [2, 1]], np.where((x == 1)[:, None], W[:, [0, 2]], W[:, [0, 1]])) * olcek; return W, N[i], U.astype(np.float32), geri.reshape(-1, 3).astype(np.int32), [q[i] for q in ek]
def ag_ekle(M, V, N, T, mat, dugum='sabit', olcek=1.0, ton=.5, yosun=0.0):
    """Hazır normalli ağı modele koyar. ton ve yosun sayı ya da köşe başına dizi"""
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    if float((np.cross(b - a, c - a) * N[T[:, 0]]).sum()) < 0: T = T[:, ::-1] # yüzler dışarı baksın
    dz = lambda v: np.broadcast_to(np.asarray(v, np.float32), (len(V),)).copy(); W, Nn, U, X, (t, y) = kutu_ayir(V, N, T, olcek, (dz(ton), dz(yosun))); C = np.stack([np.ones(len(W), np.float32), np.zeros(len(W), np.float32), t, y], 1); M.p.setdefault(dugum, {}).setdefault(mat, []).append((W.astype(np.float32), Nn.astype(np.float32), U, C, X, M.etiket())); return M
def goster(M, yol, bak, hedef, boy=(640, 640), mm=50, isik=((2, 3, 2, 60),), ornek=24, dugumler=None, zemin=(.02, .02, .022)):
    """Modeli Blender'ın Cycles'ı ile hızlıca resme döker: gözle bakmak için"""
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; Z = lambda v: (v[0], -v[2], v[1]); mt = {}
    for d in (dugumler or M.p):
        for ad, (V, N, U, C, T) in M.topla(d).items():
            w = V + np.asarray(M.yer.get(d, (0, 0, 0)), np.float32); me = bpy.data.meshes.new(ad); me.from_pydata(np.stack([w[:, 0], -w[:, 2], w[:, 1]], 1).tolist(), [], T.tolist()); me.normals_split_custom_set_from_vertices(np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1).tolist()); q = mt.get(ad) or mt.setdefault(ad, malzeme(ad)); me.materials.append(q); o = bpy.data.objects.new(ad, me); s.collection.objects.link(o)
    for x, y, z, g in isik: l = bpy.data.lights.new('l', 'AREA'); l.energy = g; l.size = 1.2 if g > 20 else .3; o = bpy.data.objects.new('l', l); o.location = Z((x, y, z)); o.rotation_euler = (Vector(Z(hedef)) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.lens = mm; o = bpy.data.objects.new('c', c); o.location = Z(bak); o.rotation_euler = (Vector(Z(hedef)) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler(); c.clip_start = .005; s.collection.objects.link(o); s.camera = o; w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*zemin, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 6; s.world = w; s.render.engine = 'CYCLES'; s.cycles.samples = ornek; s.cycles.use_denoising = False; s.render.resolution_x, s.render.resolution_y = boy; s.render.filepath = str(yol); s.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
