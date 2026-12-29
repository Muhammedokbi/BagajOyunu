"""V3'ün camili kapağı: yağmurlu gece, ışıkları yanan cami, kapıda Okbi ile Mehdi; Bertuğ dışarıda, giremiyor.
  ARA=… python kapak_cami.py <çıktı.png> <en>x<boy> [örnek] [mercek mm]      ayrıca <çıktı>-derinlik.png yazar (sis sonradan eklenir)"""
import os, sys
from beden import *
from kafalar import sahneye
from scipy import ndimage as nd
from PIL import ImageDraw, ImageFilter
KA = sys.argv[1:]; KW, KH = (int(v) for v in KA[1].split('x')); ORN = int(KA[2]) if len(KA) > 2 else 48; MM = float(KA[3]) if len(KA) > 3 else 25; Z = lambda v: Vector((float(v[0]), float(-v[2]), float(v[1])))
bpy.ops.wm.open_mainfile(filepath=str(KOK / 'modeller' / 'cami.blend')); s = bpy.context.scene
with bpy.data.libraries.load(str(KOK / 'modeller' / 'atolye.blend')) as (a, b): b.collections = [c for c in a.collections if c == 'atolye']
s.collection.children.link(b.collections[0])
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.name.startswith('Zemin'): bpy.data.objects.remove(o)
for ad, g in (('cam_sicak', 9), ('kandil', 14), ('vitray', 5), ('vitray_dis', 6), ('mum', 8), ('kor', 10)): # pencereler yanıyor
    for m in bpy.data.materials:
        if m.name.split('.')[0] == ad and m.use_nodes: p = m.node_tree.nodes.get('Principled BSDF'); p.inputs['Emission Strength'].default_value = g
def isik(yer, hedef, rk, g, b, tur='AREA'):
    l = bpy.data.lights.new('l', tur); l.energy, l.color = g, rk
    if tur == 'AREA': l.size = b
    else: l.shadow_soft_size = b
    o = bpy.data.objects.new('l', l); o.location = Z(yer); o.rotation_euler = (Z(hedef) - o.location).to_track_quat('-Z', 'Y').to_euler() if hedef is not None else (0, 0, 0); s.collection.objects.link(o); return o
KAM, HED = np.array([-12.6, 1.15, -30.0]), np.array([.6, 1.15, 0]); KAY = float(KA[4]) if len(KA) > 4 else .215; YANA = float(KA[5]) if len(KA) > 5 else 0; BSOL = float(KA[6]) if len(KA) > 6 else 1.05; d = (HED - KAM) * [1, 0, 1]; d /= np.linalg.norm(d); sag = np.array([-d[2], 0, d[0]]) # sağ: ekranın sağı
isik((-26, 24, -20), (0, 6, 0), (.42, .60, 1), 5200, 9); isik((14, 20, 26), (0, 6, 0), (.40, .58, 1), 4200, 8)
for x, z, g in ((-2.6, -7.3, 120), (2.2, -7.3, 120), (0, -5.2, 90)): isik((x, 7.0, z), None, (1, .66, .30), g, .25, 'POINT')
isik((-6.5, 2.4, -4), None, (1, .55, .22), 90, .3, 'POINT'); isik((3, 2.2, -5), None, (1, .5, .2), 110, .3, 'POINT')
for ad, x, z, dn, by in (('okbi', -.55, -7.15, PI + .22, 'okbi'), ('mehdi', .55, -7.25, PI - .05, 'mehdi')): sahneye(ad, s.collection, (x, 4.72, z), dn); sahneye_beden(by, s.collection, (x, 4.72, z), dn)
B = KAM * [1, 0, 1] + d * 3.15 - sag * BSOL; dn = math.atan2(d[0], d[2]) + .42; sahneye('cin', s.collection, tuple(B), dn); sahneye_beden('cin', s.collection, tuple(B), dn)
isik(tuple(B + [-1.6, 2.3, -.6]), tuple(B + [0, 1.4, 0]), (.46, .66, 1), 62, .7); isik(tuple(B + sag * 1.5 + [0, 1.0, -.4]), tuple(B + [0, 1.3, 0]), (1, .10, .04), 7, .35); isik(tuple(B + d * 2.6 + sag * 1.2 + [0, 1.6, 0]), tuple(B + [0, 1.4, 0]), (1, .66, .36), 9, .8)
# ıslak zemin: çamur, aralarında ışığı tutan su birikintileri
m = bpy.data.materials.new('camur'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = .55; t.inputs['Detail'].default_value = 6; r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .44, .52; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (.04, .04, .04, 1), (.85, .85, .85, 1); g = n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], p.inputs['Roughness'])
q = n.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.inputs[6].default_value, q.inputs[7].default_value = (.006, .007, .009, 1), (.040, .030, .021, 1); l.new(r.outputs[0], q.inputs[0]); l.new(q.outputs[2], p.inputs['Base Color']); t2 = n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = 9; t2.inputs['Detail'].default_value = 8; l.new(g.outputs['Object'], t2.inputs['Vector']); bu = n.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = .05; l.new(r.outputs[0], bu.inputs['Strength']); l.new(t2.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], p.inputs['Normal'])
me = bpy.data.meshes.new('yer'); me.from_pydata([(-120, -120, -.02), (120, -120, -.02), (120, 120, -.02), (-120, 120, -.02)], [], [(0, 1, 2, 3)]); me.materials.append(m); s.collection.objects.link(bpy.data.objects.new('yer', me))
# çamlar: kameraya dönük perdeler, uzakta
rr = np.random.default_rng(21)
def cam_kalibi(r):
    I = Image.new('L', (420, 1000), 0); c = ImageDraw.Draw(I); gv = r.uniform(6, 9); c.polygon([(210 - gv, 1000), (210 + gv, 1000), (212, 6), (208, 6)], fill=255); y = r.uniform(14, 30); alt = r.uniform(640, 880)
    while y < alt:
        for yan in (-1, 1):
            if r.random() < .10: continue
            L = r.uniform(70, 185) * min(1, .10 + y / 420); sark = r.uniform(.15, .55); u, vo = 210., y + r.uniform(-9, 9); v0 = vo
            for k in range(16):
                f = (k + 1) / 16; un, vn = 210 + yan * L * f, v0 + L * sark * f ** 1.5; c.line([(u, vo), (un, vn)], fill=250, width=max(1, int(4 - 3 * f)))
                for _ in range(7): a_, b_ = un - yan * r.uniform(0, L / 14), vn + r.uniform(-3, 4); c.polygon([(a_, b_), (a_ + yan * r.uniform(5, 15), b_ + r.uniform(4, 13)), (a_ - yan * 2, b_ + (1 - f) * 12 + r.uniform(4, 12))], fill=int(r.uniform(190, 255)))
                u, vo = un, vn
        y += r.uniform(13, 34)
    return np.asarray(I, np.float32) / 255
KL = []
for i in range(6):
    A = cam_kalibi(rr); im = bpy.data.images.new(f'cam{i}', 420, 1000, alpha=True, float_buffer=False); R_ = np.zeros((1000, 420, 4), np.float32); R_[..., 3] = A; im.pixels.foreach_set(R_[::-1].ravel()); mt_ = bpy.data.materials.new(f'cam{i}'); mt_.use_nodes = True; n, l = mt_.node_tree.nodes, mt_.node_tree.links; p = n['Principled BSDF']; p.inputs['Base Color'].default_value = (.010, .016, .014, 1); p.inputs['Roughness'].default_value = .9; ti = n.new('ShaderNodeTexImage'); ti.image = im; l.new(ti.outputs['Alpha'], p.inputs['Alpha']); KL.append(mt_)
def cam(x, z, h, i):
    y = KAM - np.array([x, 0, z]); y = np.array([y[2], 0, -y[0]]) / (np.hypot(y[0], y[2]) + 1e-9); w = h * .21; me = bpy.data.meshes.new('cam'); P = np.array([x, -.3, z]); me.from_pydata([Z(P - y * w), Z(P + y * w), Z(P + y * w + [0, h, 0]), Z(P - y * w + [0, h, 0])], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(KL[i % 6]); o = bpy.data.objects.new('cam', me); s.collection.objects.link(o); o.visible_shadow = False
k = 0
while k < 150:
    x, z = rr.uniform(-60, 62), rr.uniform(-14, 70)
    if (-14 < x < 17 and z < 14) or (abs((x - KAM[0]) * sag[0] + (z - KAM[2]) * sag[2]) < 13 and (x - KAM[0]) * d[0] + (z - KAM[2]) * d[2] < 19): continue
    cam(x, z, rr.uniform(13, 21), k); k += 1
for yan, ile, h in ((-12.5, 17, 17), (-15.5, 22, 20), (14.5, 18, 18), (17.5, 23, 20)): P = KAM + d * ile + sag * yan; cam(P[0], P[2], h, k); k += 1
w = s.world; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); [w.node_tree.links.remove(x) for x in list(bg.inputs[0].links)]; bg.inputs[0].default_value, bg.inputs[1].default_value = (.030, .050, .085, 1), .62
c = bpy.data.cameras.new('Kamera'); c.sensor_fit = 'HORIZONTAL' if KW >= KH else 'VERTICAL'; c.lens = MM; c.clip_start, c.clip_end = .05, 400; c.shift_y = KAY; c.shift_x = YANA; o = bpy.data.objects.new('Kamera', c); o.location = Z(KAM); o.rotation_euler = (Z(HED) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; c.dof.use_dof = False
s.render.engine = 'CYCLES'; s.cycles.samples = ORN; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 24; s.cycles.sample_clamp_indirect = 3; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = KW, KH, 100; s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = 1.0; s.render.image_settings.file_format = 'PNG'; s.render.filepath = KA[0]; bpy.ops.render.render(write_still=True)
# derinlik: aynı sahne, her şey uzaklığı kadar açık
dm = bpy.data.materials.new('uzaklik'); dm.use_nodes = True; n, l = dm.node_tree.nodes, dm.node_tree.links; n.clear(); cd, dv, em, ou = n.new('ShaderNodeCameraData'), n.new('ShaderNodeMath'), n.new('ShaderNodeEmission'), n.new('ShaderNodeOutputMaterial'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 80; l.new(cd.outputs['View Distance'], dv.inputs[0]); l.new(dv.outputs[0], em.inputs[0]); tr, mx, al = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'), None
l.new(em.outputs[0], ou.inputs[0])
for mt_ in bpy.data.materials:
    if mt_.name.startswith('cam') and mt_.name[3:].isdigit(): # çamların saydamlığı kalsın
        n, l = mt_.node_tree.nodes, mt_.node_tree.links; o_ = [q for q in n if q.type == 'OUTPUT_MATERIAL'][0]; ti = [q for q in n if q.type == 'TEX_IMAGE'][0]; cd, dv, em, tr, mx = n.new('ShaderNodeCameraData'), n.new('ShaderNodeMath'), n.new('ShaderNodeEmission'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 80; l.new(cd.outputs['View Distance'], dv.inputs[0]); l.new(dv.outputs[0], em.inputs[0]); l.new(ti.outputs['Alpha'], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o_.inputs[0])
for ob in s.objects:
    if ob.type == 'MESH' and not (ob.data.materials and ob.data.materials[0] and ob.data.materials[0].name[:3] == 'cam' and ob.data.materials[0].name[3:].isdigit()): ob.data.materials.clear(); ob.data.materials.append(dm)
bg.inputs[0].default_value, bg.inputs[1].default_value = (1, 1, 1, 1), 1; s.cycles.samples = 4; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Raw'; s.view_settings.exposure = 0; s.render.image_settings.color_depth = '16'; s.render.filepath = KA[0].replace('.png', '-derinlik.png'); bpy.ops.render.render(write_still=True); print('cami kapağı', KW, KH)
