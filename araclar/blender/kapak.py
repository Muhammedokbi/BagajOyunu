"""V3 kapağı: kırmızı ışıkta dikiz aynasında Bertuğ. Aynı sahnenin tek karesi, istenen boyda.
  ARA=… python kapak.py <çıktı.png> <en>x<boy> <açı çarpanı> <kaydır x> <kaydır y> [örnek] [kare]"""
import sys
KA = sys.argv[1:]; KW, KH = (int(v) for v in KA[1].split('x')); sys.argv = ['kapak', '/tmp/kapak-ara', '0', '1', str(KW), KA[5] if len(KA) > 5 else '64']
from ayna_sahne import *
kur_kare(int(KA[6]) if len(KA) > 6 else 117); s = bpy.context.scene; k = s.camera.data
s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = KW, KH, 100; k.sensor_fit = 'HORIZONTAL'; k.lens = k.lens / float(KA[2]); k.shift_x, k.shift_y = float(KA[3]), float(KA[4]); s.render.filepath = KA[0]; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('kapak', KW, KH)
