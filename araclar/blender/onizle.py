"""modeller/<ad>.blend dosyasının kamerasını modele oturtur, kaydeder ve fotoğrafını çeker: modeller/onizleme/<ad>.jpg.   python onizle.py kulube cami ...  (boşsa hepsi)"""
import bpy, sys, pathlib, time, math
import numpy as np
from mathutils import Vector
KOK = pathlib.Path(__file__).resolve().parents[2] / 'modeller'; (KOK / 'onizleme').mkdir(exist_ok=True)
# bakış yönü, oyunun eksenleriyle: x doğu, y yukarı, z güney
BAK = {'kulube': (.95, .34, .75), 'kamp': (.7, .55, .9), 'kopru': (.8, .45, 1), 'degirmen': (-.75, .36, .9), 'kule': (.75, .16, .9), 'mezarlik': (.45, .55, 1), 'atolye': (.45, .95, .9), 'cami': (-.75, .30, -1), 'trafo': (.8, .55, .9), 'cikis': (.5, .45, 1), 'eller': (.15, .55, 1), 'zindan': (.4, .55, 1), 'esya': (.35, .3, 1), 'aletler': (.3, .25, 1)}
bpy.context.preferences.filepaths.save_version = 0
for ad in sys.argv[1:] or sorted(p.stem for p in KOK.glob('*.blend')):
    t = time.time(); bpy.ops.wm.open_mainfile(filepath=str(KOK / f'{ad}.blend')); s = bpy.context.scene; P = []
    for o in bpy.data.collections[ad].all_objects:
        if o.type != 'MESH': continue
        v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); P.append(v[::max(1, len(v) // 1500)])
    P = np.concatenate(P); x, y, z = BAK.get(ad, (.7, .4, .9)); yon = np.array([x, -z, y]); yon /= np.linalg.norm(yon); sag = np.cross([0, 0, 1], yon); sag /= np.linalg.norm(sag); ust = np.cross(yon, sag); c = (P.min(0) + P.max(0)) / 2; k = s.camera; a = k.data.angle / 2; tx, ty = math.tan(a), math.tan(a) * 9 / 16
    for _ in range(12): # kadrajı ortala
        q = P - c; e = q @ yon; d = float(np.max(np.maximum(np.abs(q @ sag) / tx, np.abs(q @ ust) / ty) + e)) * 1.05; u = (q @ sag) / (d - e); w = (q @ ust) / (d - e); c = c + sag * (u.max() + u.min()) / 2 * d + ust * (w.max() + w.min()) / 2 * d
    k.location = Vector((c + yon * d).tolist()); k.rotation_euler = Vector(yon.tolist()).to_track_quat('Z', 'Y').to_euler(); k.data.clip_end = d * 6; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.view_settings.exposure = .35; s.render.resolution_x, s.render.resolution_y = 1280, 720; bpy.ops.wm.save_as_mainfile(filepath=str(KOK / f'{ad}.blend'), compress=True)
    s.cycles.samples = 24; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 88; s.render.filepath = str(KOK / 'onizleme' / f'{ad}.jpg'); bpy.ops.render.render(write_still=True); print(ad, f'{time.time() - t:.0f} sn')
