"""Bütün karakterleri giydirilmiş hâlde tek dosyada toplar: modeller/karakterler.blend. Dokular modeller/dokular/karakter içine kopyalanır.
  ARA=<ara dosyalar> python karakterler.py"""
import os, sys, shutil
from beden import *
from kafalar import sahneye
SIRA = ['kadir', 'yigit', 'devrim', 'alperen', 'omer', 'ozan', 'berk', 'ahmet', 'okbi', 'mehdi', 'cin']; GIY = {'yigit': 'kadir'}
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.filepaths.save_version = 0; s = bpy.context.scene; ana = bpy.data.collections.new('karakterler'); s.collection.children.link(ana); H = KOK / 'modeller' / 'dokular' / 'karakter'; H.mkdir(parents=True, exist_ok=True)
    for i, ad in enumerate(SIRA):
        k = bpy.data.collections.new({'cin': 'Bertug'}.get(ad, ad.capitalize())); ana.children.link(k); x = (i - (len(SIRA) - 1) / 2) * .86; sahneye(ad, k, (x, 0, 0), 0); sahneye_beden(GIY.get(ad, ad), k, (x, 0, 0), 0)
    for i in bpy.data.images: # dokular yanında gelsin, dosya taşınınca kopmasın
        f = pathlib.Path(bpy.path.abspath(i.filepath))
        if f.exists() and f.suffix == '.jpg': shutil.copy2(f, H / f.name); i.filepath = '//dokular/karakter/' + f.name
    g = bpy.data.lights.new('Güneş', 'SUN'); g.energy, g.angle, g.color = 3.2, .09, (1, .95, .88); go = bpy.data.objects.new('Güneş', g); go.rotation_euler = (.95, .10, .55); s.collection.objects.link(go); w = bpy.data.worlds.new('Gök'); w.use_nodes = True; s.world = w; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .50, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    c = bpy.data.cameras.new('Kamera'); c.lens = 70; c.clip_start = .01; o = bpy.data.objects.new('Kamera', c); en = len(SIRA) * .86 + .3; o.location = (0, -en * 70 / 36, 1.25); o.rotation_euler = (Vector((0, 0, .93)) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y = 1920, 560; s.render.engine = 'CYCLES'; s.cycles.samples = 40; s.cycles.use_denoising = True
    bpy.ops.wm.save_as_mainfile(filepath=str(KOK / 'modeller' / 'karakterler.blend'), compress=True)
    if '--foto' in sys.argv: s.cycles.samples = 14; s.render.image_settings.file_format = 'JPEG'; s.render.filepath = str(KOK / 'modeller' / 'onizleme' / 'karakterler.jpg'); bpy.ops.render.render(write_still=True)
