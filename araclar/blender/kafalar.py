"""Kafaları kurar ve yazar.   python kafalar.py kadir berk ...  (boşsa hepsi)      BAK=1: yalnız fotoğrafını çek
Çıkanlar: model/yer/kafa-<ad>.bin.gz, gorsel/yuz/<ad>.jpg (ten dokusu), gorsel/yuz/tel.jpg (saç teli)"""
import os
from kisi import *
YUZ = KOK / 'gorsel' / 'yuz'; ARA = pathlib.Path(os.environ.get('ARA', '/tmp/kafa-ara')); ARA.mkdir(parents=True, exist_ok=True); YUZ.mkdir(parents=True, exist_ok=True)
def tel_doku(n=256):
    """Saç teli: boyuna çizgiler, iki yana döşenir"""
    r = np.random.default_rng(4); s = np.zeros((n, n), np.float32); X = np.fft.fftfreq(n) * n; Y = X[:, None]; k = r.standard_normal((n, n)); F = np.fft.fft2(k) * np.exp(-(Y / 2.2) ** 2) * (np.abs(X) > 3) * np.exp(-(X / 70) ** 2); s = np.real(np.fft.ifft2(F)); s = (s - s.mean()) / s.std(); return np.clip(.74 + .17 * s, .25, 1)
def dikis(V, N, U, C, T):
    """Arkadaki doku dikişini geçen üçgenlerin köşeleri çoğaltılır"""
    u = U[T, 0]; g = (u.max(1) - u.min(1)) > .5; Y = T.copy(); ek = []; k = len(V); H = {}
    for t in np.flatnonzero(g):
        for j in range(3):
            i = int(T[t, j])
            if U[i, 0] < .5:
                if i not in H: H[i] = k + len(ek); ek.append(i)
                Y[t, j] = H[i]
    if ek: e = np.array(ek); U2 = U[e].copy(); U2[:, 0] += 1; V, N, C, U = np.concatenate([V, V[e]]), np.concatenate([N, N[e]]), np.concatenate([C, C[e]]), np.concatenate([U, U2])
    return V, N, U, C, Y
def kure_ag(c, R0, rk, n=10):
    V, T = [], []; m = n // 2
    for i in range(m + 1):
        for j in range(n): a, b = i / m * PI, j / n * TAU; V.append((math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)))
    for i in range(m):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; T += [(a, b, b + n), (a, b + n, a + n)]
    N = np.array(V, np.float32); return N * R0 + np.array(c, np.float32), N, np.zeros((len(N), 2), np.float32), np.tile(np.array([*rk, 1], np.float32), (len(N), 1)), np.array(T, np.int32)
def kur(ad):
    t0 = time.time(); K = KISI[ad]; q = K.q; r = np.random.default_rng(K.tohum); f = kafa_sdf(q); V, T = yuz_agi(f, 13000); N = egim(f, V, .0007)
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    if float((np.cross(b - a, c - a) * N[T[:, 0]]).sum()) < 0: T = T[:, ::-1]
    im = doku(q, K.k, f, K.tohum); Image.fromarray((im * 255).astype(np.uint8)).save(YUZ / f'{ad}.jpg', quality=88, subsampling=0); t1 = time.time()
    P = {'sac': topla([x for x in K.sac(q, r, K.rk)] + [kirpik(q, f, r)]), 'goz': gozler(q, K.iris, *K.ak, tohumu=K.tohum)}
    if K.gozluk: P.update(gozluk(q, K.gozluk))
    if K.halka: # küçük metal halkalar
        L = []
        for x, y, w in K.halka: z = max(float(v[2]) for v in V[np.argsort((V[:, 0] - x) ** 2 + (V[:, 1] - y) ** 2)[:6]]); L.append(kure_ag((x, y, z + w * .5), w, (.55, .55, .58)))
        P['altin'] = topla(([P['altin']] if 'altin' in P else []) + L)
    s = P['sac']; Ps, Fs = np.concatenate([V, s[0]]), np.concatenate([T, s[4] + len(V)]); A = ao_isin(V, N, Ps, Fs, .045, 18); w = lambda p: np.stack([.0007 * gur(p, 21, 3), .0005 * gur(p, 24, 9), .0006 * gur(p, 22, 17)], 1) # iki yan birebir aynı olmasın
    C = np.concatenate([np.repeat(A[:, None], 3, 1), np.ones((len(A), 1), np.float32)], 1); P['ten'] = dikis(V + w(V) * ss(.0, .004, np.abs(V[:, :1])), N, uv(V), C, T); As = ao_isin(s[0][::3], s[1][::3], Ps, Fs, .03, 8); As = np.interp(np.arange(len(s[0])), np.arange(0, len(s[0]), 3), As); s[3][:, :3] *= (.30 + .70 * As)[:, None]
    for m, (v, n, u, c, t) in P.items(): # her üçgen normaline göre dönük olsun
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); g = (fn * (n[t[:, 0]] + n[t[:, 1]] + n[t[:, 2]])).sum(1) < 0; t = t.copy(); t[g] = t[g][:, ::-1]; P[m] = (v, n, u, c, t)
    if K.yara: k2 = SimpleNamespace(**{**vars(K.k), **K.yara}); Image.fromarray((doku(q, k2, f, K.tohum) * 255).astype(np.uint8)).save(YUZ / f'{ad}-yara.jpg', quality=88, subsampling=0)
    M = Model('kafa-' + ad, None); M.ek = {a: round(float(getattr(q, b)), 5) for a, b in dict(ara='goz_ara', en='goz_en', ust='goz_ust', alt='goz_alt', eg='goz_eg', der='goz_der', ay='agiz_y', aen='agiz_en', gul='gul', boy='boy').items()}; M.yaz({'kafa': P}); np.savez_compressed(ARA / f'{ad}.npz', **{f'{m}_{i}': x for m, p in P.items() for i, x in enumerate(p)}); print(ad, {m: len(p[4]) for m, p in P.items()}, f'{t1 - t0:.0f}+{time.time() - t1:.0f} sn')
def oku(ad): z = np.load(ARA / f'{ad}.npz'); D = {}; [D.setdefault(k.rsplit('_', 1)[0], [None] * 5).__setitem__(int(k[-1]), z[k]) for k in z.files]; return D
def malz(ad, m, yol=YUZ):
    k = bpy.data.materials.get(m if m not in ('ten',) else f'ten-{ad}')
    if k: return k
    k = bpy.data.materials.new(m if m != 'ten' else f'ten-{ad}'); k.use_nodes = True; n, l = k.node_tree.nodes, k.node_tree.links; b = n['Principled BSDF']; v = n.new('ShaderNodeVertexColor'); v.layer_name = 'Renk'; r = {'ten': (.52, 0), 'sac': (.62, 0), 'goz': (.06, 0), 'cerceve': (.18, 0), 'altin': (.25, 1), 'mercek': (.02, 0)}[m]; b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = r
    if m in ('ten', 'sac'): i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(str(yol / (f'{ad}.jpg' if m == 'ten' else 'tel.jpg')), check_existing=True); i.image.colorspace_settings.name = 'sRGB'; c = n.new('ShaderNodeMix'); c.data_type, c.blend_type = 'RGBA', 'MULTIPLY'; c.inputs[0].default_value = 1; l.new(i.outputs[0], c.inputs[6]); l.new(v.outputs[0], c.inputs[7]); l.new(c.outputs[2], b.inputs['Base Color'])
    else: l.new(v.outputs[0], b.inputs['Base Color'])
    if m == 'ten': b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.008, .003, .0015); b.inputs['Subsurface Scale'].default_value = 1
    if m == 'mercek': b.inputs['Alpha'].default_value = .08
    return k
def sahneye(ad, kol, kay=(0, 0, 0), don=0.0, yol=YUZ):
    D = oku(ad); O = []
    for m, (V, N, U, C, T) in D.items():
        q = roty(don); W = (V - [0, 0, 0]) @ q.T + np.asarray(kay, np.float32); Nn = N @ q.T; me = bpy.data.meshes.new(f'{ad}_{m}'); me.from_pydata(np.stack([W[:, 0], -W[:, 2], W[:, 1]], 1).tolist(), [], T.tolist()); u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', U[T.ravel()].ravel()); a = me.color_attributes.new('Renk', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel()); me.normals_split_custom_set_from_vertices(np.stack([Nn[:, 0], -Nn[:, 2], Nn[:, 1]], 1).tolist()); me.materials.append(malz(ad, m, yol)); o = bpy.data.objects.new(f'{ad}_{m}', me); kol.objects.link(o); O.append(o)
    return O
def isik_kamera(s, hedef, bak, mm=85, guc=1.0):
    Z = lambda v: Vector((float(v[0]), float(-v[2]), float(v[1])))
    for (x, y, z), g, b, c in (((.9, .8, 1.5), 22, .5, (1, .95, .88)), ((-1.3, .2, .9), 7, .9, (.80, .88, 1)), ((.2, 1.0, -1.3), 16, .5, (.85, .92, 1))): l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = g * guc, b, c; o = bpy.data.objects.new('l', l); o.location = Z(np.add(hedef, (x, y, z))); o.rotation_euler = (Z(hedef) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    c = bpy.data.cameras.new('Kamera'); c.lens = mm; c.clip_start = .01; o = bpy.data.objects.new('Kamera', c); o.location = Z(bak); o.rotation_euler = (Z(hedef) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .34, .38, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; s.world = w; s.render.engine = 'CYCLES'; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast' if False else 'None'; return o
def bak(l, yol, donler=(0, -.62), boy=(420, 520), ornek=20):
    """Kişileri yan yana dizip resmini çeker"""
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; k = 0; ar = .27; n = len(l) * len(donler)
    for ad in l:
        for d in donler: sahneye(ad, s.collection, (k * ar, 0, 0), d); k += 1
    c = isik_kamera(s, ((n - 1) * ar / 2, 1.672, 0), ((n - 1) * ar / 2, 1.690, 6), 85); c.data.type = 'ORTHO'; c.data.ortho_scale = n * ar; s.cycles.samples = ornek; s.render.resolution_x, s.render.resolution_y = boy[0] * n, boy[1]; s.render.filepath = str(yol); s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 90; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    if not (YUZ / 'tel.jpg').exists(): Image.fromarray((tel_doku() * 255).astype(np.uint8)).save(YUZ / 'tel.jpg', quality=88)
    L = sys.argv[1:] or list(KISI)
    if not os.environ.get('BAK'): [kur(ad) for ad in L]
    if os.environ.get('RESIM'): bak(L, os.environ['RESIM'])
