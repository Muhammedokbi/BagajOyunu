// BAGAJ: çekim listesi. Koordinatlar metre, süreler saniye.
// Kamera çerçeveleri: dunya | araba (arabaya bağlı) | kabin (sarsıntılı şasi) | yol (yol eğrisini izleyen vinç)
import { Kurgu, projeDurumu } from './kurgu.js';
import { CEKIM, SURE, ISARET as I } from './zaman.js';
import { VARSAYILAN } from './varsayilan.js';
import { zeminY } from '../dunya/yol.js';

const goz = (x, z, h = 1.62) => +(zeminY(x, z) + h).toFixed(3); // zeminden göz hizası

const PARK = { yol: 0.2, serit: 0.35, yon: 0.98, hiz: 0, motor: 0, silecekAcik: 0, radyo: 0, stop: 0.5, far: 0.85 };
const y = (ad, liste) => liste.map((v) => +(v - CEKIM[ad].bas).toFixed(3)); // mutlak işaretten çekim içi zamana
/** Bagajdan gelen darbe: kapak bir an kalkıp iner */
const darbe = (anlar, guc) => { const l = [[0, 0]]; anlar.forEach((t, i) => { const g = guc[i] ?? 1; l.push([t - 0.01, 0, 'l'], [t + 0.05, g, 'o'], [t + 0.15, g * 0.18, 'i'], [t + 0.22, g * 0.32, 'o'], [t + 0.34, 0, 'i']); }); return l; };
/** Şimşek: iki vuruşlu parlama */
const simsek = (anlar, guc = [], sonum = 0.75) => { const l = [[0, 0]]; anlar.forEach((t, i) => { const g = guc[i] ?? 1; l.push([t - 0.02, 0, 'l'], [t + 0.03, g, 'l'], [t + 0.1, g * 0.22, 'l'], [t + 0.16, g * 0.9, 'l'], [t + sonum, 0, 'io']); }); return l; };

export function filmKurgusu() {
  const f = new Kurgu(VARSAYILAN), C = CEKIM;

  // 1. Kuş bakışı: siste kıvrılan yolda tek bir araba
  f.cekim(C.kus, { kamera: { cerceve: 'yol', fov: 36, menzil: 135, sarsinti: 0.25, hareket: 0.6 }, araba: { hiz: 15 }, hava: { sis: 0.0135, sisTavan: 10, ortam: 7.5 }, renk: { pozlama: 2.1, vinyet: 0.85 } }, {
    'hava.simsek': simsek(y('kus', [I.simsekKus]), [0.34]), 'araba.yol': [[0, -432], [12.5, -244, 'l']], 'kamera.x': [[0, -3.2], [12.5, 1.2, 'io']], 'kamera.y': [[0, 33], [12.5, 12.5, 'io']], 'kamera.z': [[0, -33], [12.5, -17, 'io']],
    'kamera.hx': [[0, 0.5], [12.5, 0.9, 'l']], 'kamera.hy': [[0, 0], [12.5, 0.8, 'l']], 'kamera.hz': [[0, 7], [12.5, 9, 'io']], 'renk.karartma': [[0, 1], [0.6, 1, 'l'], [3.6, 0, 'io']],
  });
  // 2. Bagajın üstünde başlar, geri çekilir; film adı stop lambalarının arasında
  f.cekim(C.arka, { kamera: { cerceve: 'araba', fov: 30, sarsinti: 0.7, x: -0.1 }, araba: { stop: 0.62 }, hava: { sis: 0.022, ortam: 4.2 }, renk: { pozlama: 1.65 } }, {
    'araba.yol': [[0, -420], [11, -250, 'l']], 'araba.hiz': [[0, 15], [11, 17, 'l']], 'araba.stop': [[0, 0.62], [8.4, 0.62, 'l'], [11, 0.8, 'l']],
    'kamera.x': [[0, -0.34], [4.2, -0.04, 'io'], [11, -0.02, 'l']], 'kamera.y': [[0, 1.02], [4.2, 0.98, 'io'], [11, 1.25, 'i']], 'kamera.z': [[0, -3.0], [4.2, -5.9, 'agir'], [8.0, -6.3, 'l'], [11, -21, 'i']],
    'kamera.hx': [[0, -0.05], [4.2, 0, 'io']], 'kamera.hy': [[0, 0.70], [4.2, 0.86, 'io'], [11, 1.0, 'io']], 'kamera.hz': [[0, -2.0], [4.2, -1, 'io']], 'kamera.odak': [[0, 1.1], [4.2, 4, 'io'], [11, 17, 'i']], 'kamera.diyafram': [[0, 0.7], [4.2, 0.35, 'io']],
  });
  // 3. Tekerlek hizasından öne doğru: su yarılıyor, huzme ağaçları tarıyor
  f.cekim(C.teker, { kamera: { cerceve: 'araba', fov: 37, sarsinti: 1.1, odak: 2.2, diyafram: 0.32, hareket: 1.2 }, araba: { hiz: 16, stop: 0.62 }, hava: { sis: 0.021, ortam: 5.4 }, renk: { pozlama: 1.95, damla: 0.35 } }, {
    'araba.yol': [[0, -240], [5, -160, 'l']], 'kamera.x': [[0, 1.32], [5, 2.05, 'io']], 'kamera.y': [[0, 0.34], [5, 0.62, 'io']], 'kamera.z': [[0, -3.7], [5, -1.0, 'io']], 'kamera.hx': [[0, 0.95], [5, 0.35, 'io']], 'kamera.hy': [[0, 0.5], [5, 0.74, 'io']], 'kamera.hz': [[0, 1.5], [5, 4.6, 'io']], 'kamera.odak': [[0, 2.0], [5, 3.2, 'io']],
  });
  // 4. Sürücünün gözünden yol, radyoda haber
  const SURUCU = { kamera: { cerceve: 'kabin', fov: 37, x: 0.35, sarsinti: 0.55, odak: 9, diyafram: 0.22 }, el: { direksiyon: 1 }, araba: { hiz: 15.5, icAydinlatma: 0.06 }, hava: { sis: 0.02, ortam: 4.6 }, renk: { pozlama: 1.8, vinyet: 0.9 } };
  f.cekim(C.pov, SURUCU, {
    'araba.yol': [[0, -452], [C.pov.sure, -365, 'l']], 'araba.direksiyon': [[0, 0.02], [2.6, -0.12, 'io'], [5.6, 0.10, 'io']], 'kamera.y': [[0, 1.135]], 'kamera.z': [[0, -0.26], [C.pov.sure, -0.13, 'io']], 'kamera.hx': [[0, 0.16]], 'kamera.hy': [[0, 1.045]], 'kamera.hz': [[0, 1.2]],
  });
  // 4b. Yol kenarından: araba levhanın önünden geçer
  f.cekim(C.gecis, { kamera: { cerceve: 'yer', fov: 36, sarsinti: 0.5, odak: 9, diyafram: 0.12, hareket: 1.4 }, hava: { sis: 0.021, ortam: 4.4, huzme: 0.8 }, renk: { pozlama: 1.65, damla: 0.4 } }, {
    'araba.yol': [[0, -345.5], [C.gecis.sure, -287, 'l']], 'araba.hiz': [[0, 16.7]], 'kamera.x': [[0, 7.3], [C.gecis.sure, 7.1, 'l']], 'kamera.y': [[0, 1.0], [C.gecis.sure, 1.06, 'l']], 'kamera.z': [[0, -313.6], [C.gecis.sure, -313.2, 'l']],
    'kamera.hx': [[0, 3.7], [1.7, 3.55, 'l'], [3.5, 2.9, 'io']], 'kamera.hy': [[0, 1.75], [3.5, 1.6, 'io']], 'kamera.hz': [[0, -305.6], [3.5, -303, 'io']],
  });
  // 4c. Yeniden içeride: aynaya, sonra radyoya bakış
  f.cekim(C.pov2, SURUCU, {
    'araba.yol': [[0, -287], [C.pov2.sure, -226, 'l']], 'araba.direksiyon': [[0, 0.06], [3.9, -0.05, 'io']], 'kamera.y': [[0, 1.13]], 'kamera.z': [[0, -0.16], [3.9, -0.08, 'io']],
    'kamera.hx': [[0, 0.17], [0.7, 0.17, 'l'], [1.4, 0.0, 'io'], [2.55, 0.0, 'l'], [3.3, 0.05, 'io']], 'kamera.hy': [[0, 1.05], [0.7, 1.05, 'l'], [1.4, 1.2, 'io'], [2.55, 1.2, 'l'], [3.3, 0.84, 'io']], 'kamera.hz': [[0, 1.2], [0.7, 1.2, 'l'], [1.4, 0.3, 'io'], [2.55, 0.3, 'l'], [3.3, 0.5, 'io']],
    'araba.aynadaki': [[0, 0], [1.98, 0, 'l'], [1.99, 1, 'l'], [2.42, 1, 'l'], [2.43, 0, 'l']], 'kamera.fov': [[0, 36], [0.7, 36, 'l'], [1.5, 21, 'io'], [2.55, 20, 'l'], [3.6, 33, 'io']], 'kamera.odak': [[0, 9], [0.9, 9, 'l'], [1.5, 0.62, 'io'], [2.5, 0.62, 'l'], [3.3, 0.72, 'io']], 'kamera.diyafram': [[0, 0.2], [1.5, 0.5, 'io']],
  });
  // 5. Radyo. Bagajdan bir ses. Eldivenli el sesi açar.
  {
    const s = CEKIM.radyo.sure, tk = y('radyo', I.tak1), dg = y('radyo', I.dugme1);
    f.cekim(C.radyo, { kamera: { cerceve: 'kabin', fov: 27, yakin: 0.02, sarsinti: 0.28, diyafram: 0.7, menzil: 1 }, el: { tur: 'adam' }, araba: { hiz: 15, icAydinlatma: 0.5 }, renk: { pozlama: 1.55, bloom: 0.75, vinyet: 0.95 } }, {
      'araba.yol': [[0, -330], [s, -195, 'l']], 'kamera.x': [[0, 0.035], [s, 0.022, 'l']], 'kamera.y': [[0, 0.868], [s, 0.858, 'l']], 'kamera.z': [[0, 0.13], [s, 0.195, 'l']], 'kamera.hx': [[0, 0.004], [s, 0.014, 'l']], 'kamera.hy': [[0, 0.79], [s, 0.79, 'l']], 'kamera.hz': [[0, 0.5], [s, 0.5, 'l']], 'kamera.odak': [[0, 0.375], [s, 0.312, 'l']],
      'kamera.sarsinti': [[0, 0.28], ...tk.flatMap((t) => [[t - 0.01, 0.28, 'l'], [t + 0.04, 2.4, 'l'], [t + 0.38, 0.28, 'o']])], 'el.yaklas': [[0, 0], [5.0, 0, 'l'], [6.2, 1, 'agir'], [8.3, 1, 'l'], [9, 0.72, 'i']],
      'el.cevir': [[0, 0], [dg[0], 0, 'l'], [dg[1], 1, 'io']], 'araba.dugme': [[0, 0], [dg[0], 0, 'l'], [dg[1], 1, 'io']], 'renk.karartma': [[0, 0]],
    });
  }
  // 6. Dışarıdan bagaj kapağı: içeriden vuruluyor
  f.cekim(C.kapak, { kamera: { cerceve: 'araba', fov: 29, sarsinti: 0.9, odak: 1.7, diyafram: 0.55 }, araba: { hiz: 15, stop: 0.62 }, hava: { sis: 0.024, ortam: 4.4 }, renk: { pozlama: 1.7, damla: 0.25 } }, {
    'araba.yol': [[0, -300], [4.5, -232, 'l']], 'kamera.x': [[0, -0.95], [4.5, -0.5, 'io']], 'kamera.y': [[0, 1.32], [4.5, 1.16, 'io']], 'kamera.z': [[0, -3.55], [4.5, -3.0, 'io']], 'kamera.hx': [[0, 0]], 'kamera.hy': [[0, 0.83]], 'kamera.hz': [[0, -1.85]],
    'araba.zipla': darbe(y('kapak', I.takKapak), [0.5, 0.7, 0.8, 1, 1.25]),
  });
  // 7. Farın ucunda yarı çıplak bir adam
  f.cekim(C.yolda, { kamera: { cerceve: 'kabin', x: 0.35, hz: 1.2, odak: 14, diyafram: 0.12 }, el: { direksiyon: 1 }, bertug: { acik: 1, mod: 'serbest', x: -1.3, z: -5.2, yon: 184, basX: 26, basZ: 13 }, araba: { icAydinlatma: 0.05 }, hava: { sis: 0.021, ortam: 4 }, renk: { pozlama: 1.75, vinyet: 0.95 } }, {
    'araba.yol': [[0, -63.5], [2.55, -22.4, 'l'], [3.6, -10.6, 'o']], 'araba.hiz': [[0, 16.2], [2.55, 16, 'l'], [3.6, 7, 'l']], 'araba.fren': [[0, 0], [2.5, 0, 'l'], [2.6, 1, 'l']], 'araba.dalis': [[0, 0], [2.55, 0, 'l'], [2.85, 0.032, 'o']], 'araba.direksiyon': [[0, 0], [2.6, 0, 'l'], [3.4, 0.22, 'io']],
    'kamera.fov': [[0, 35], [1.1, 35, 'l'], [3.6, 21, 'i']], 'kamera.y': [[0, 1.13], [2.5, 1.13, 'l'], [3.0, 1.2, 'o']], 'kamera.z': [[0, -0.12], [2.5, -0.12, 'l'], [2.95, -0.04, 'o']], 'kamera.hx': [[0, 0.24], [3.6, 0.245, 'l']], 'kamera.hy': [[0, 1.05], [2.5, 1.065, 'l'], [3.0, 1.14, 'o'], [3.6, 1.18, 'l']], 'kamera.sarsinti': [[0, 0.5], [2.5, 0.6, 'l'], [2.7, 2.6, 'l']], 'renk.kroma': [[0, 0.0024], [2.5, 0.0024, 'l'], [3.6, 0.014, 'i']], 'araba.far': [[0, 1], [1.4, 1, 'l'], [3.3, 0.24, 'io']],
  });
  // 8. Fren, savrulma, sessizlik
  f.cekim(C.savrulma, { kamera: { cerceve: 'dunya', fov: 33, odak: 8 }, araba: { fren: 1 }, hava: { sis: 0.026, ortam: 4.6 }, renk: { pozlama: 1.6, damla: 0.7, cizgi: 0.32 } }, {
    'araba.yol': [[0, -23], [2.7, 0.2, 'o']], 'araba.serit': [[0, 1.5], [2.7, 0.35, 'io']], 'araba.yon': [[0, 0.02], [0.5, -0.06, 'io'], [2.7, 0.98, 'o']], 'araba.hiz': [[0, 15], [2.6, 0, 'o']], 'araba.direksiyon': [[0, 0.8], [1.2, -1.6, 'io'], [2.7, -0.6, 'io']], 'araba.yatis': [[0, 0], [1.1, 0.05, 'io'], [2.6, 0.062, 'l'], [2.95, -0.022, 'io'], [3.35, 0, 'io']], 'araba.dalis': [[0, 0.03], [2.6, 0.03, 'l'], [3.0, -0.012, 'io'], [3.4, 0, 'io']],
    'araba.far': [[0, 0.42], [1.0, 0.5, 'l'], [2.0, 1, 'l'], [3.6, 1, 'l'], [4.3, 0.85, 'l']], 'hava.huzme': [[0, 0.42], [1.2, 0.5, 'l'], [2.2, 0.85, 'l']], 'araba.farTitreme': [[0, 0], [3.3, 0, 'l'], [3.4, 1, 'l'], [4.5, 0.9, 'l'], [4.6, 0, 'l']], 'araba.motor': [[0, 1], [3.6, 1, 'l'], [3.75, 0, 'l']], 'araba.radyo': [[0, 1], [3.6, 1, 'l'], [3.8, 0, 'l']], 'araba.silecekAcik': [[0, 1], [3.7, 1, 'l'], [3.71, 0, 'l']], 'araba.fren': [[0, 1], [4.4, 1, 'l'], [5, 0, 'l']], 'araba.stop': [[0, 0.8], [4.4, 0.8, 'l'], [5, 0.5, 'l']],
    'kamera.x': [[0, -2.9], [7, -3.2, 'o']], 'kamera.y': [[0, 0.42], [7, 0.66, 'io']], 'kamera.z': [[0, 9.2], [2.7, 8.6, 'l'], [7, 7.0, 'io']], 'kamera.hx': [[0, -1.5], [2.7, -0.3, 'io'], [7, 0.3, 'io']], 'kamera.hy': [[0, 0.75], [7, 0.95, 'io']], 'kamera.hz': [[0, -14], [2.7, 0, 'io']], 'kamera.sarsinti': [[0, 2.2], [2.7, 1.4, 'l'], [4.2, 0.35, 'o']],
  });
  // 9. Kapı açılır; siyah eldivenli adam iner, arkaya yürür
  f.cekim(C.inis, { kamera: { cerceve: 'dunya', fov: 31, sarsinti: 0.45, odak: 8.3, diyafram: 0.16 }, araba: PARK, adam: { mod: 'araba' }, hava: { sis: 0.028, ortam: 4.4 }, renk: { pozlama: 1.65 } }, {
    'araba.kapi': [[0, 0], [1.3, 0, 'l'], [2.3, 0.9, 'o'], [3.0, 0.9, 'l'], [3.45, 0, 'i']], 'araba.icAydinlatma': [[0, 0], [1.35, 0, 'l'], [1.4, 1.5, 'l'], [3.4, 1.5, 'l'], [3.45, 0, 'l']],
    'adam.acik': [[0, 0], [1.79, 0, 'l'], [1.8, 1, 'l']], 'adam.y': [[0, -0.46], [1.8, -0.46, 'l'], [2.9, 0, 'io']], 'adam.mesafe': [[0, 0], [1.8, 0, 'l'], [3.0, 0.86, 'io'], [7.6, 4.2, 'l'], [8.3, 4.52, 'o']], 'adam.yuru': [[0, 0], [2.4, 0.1, 'l'], [3.3, 1, 'io'], [7.3, 1, 'l'], [8.4, 0, 'io']], 'adam.yon': [[0, 0], [7.4, 0, 'l'], [8.9, 90, 'io']], 'adam.egil': [[0, 1], [1.8, 1, 'l'], [3.0, 0, 'io'], [11, 0, 'l'], [14, 0.14, 'io']], 'adam.basY': [[0, 0], [4.6, 0, 'l'], [5.6, 48, 'io'], [6.9, 40, 'l'], [7.8, 0, 'io']], 'adam.fener': [[0, 0], [5.8, 0, 'l'], [6.8, 1, 'io']],
    'fener.guc': [[0, 0], [6.6, 0, 'l'], [6.65, 0.4, 'l'], [6.75, 0.05, 'l'], [6.85, 0.34, 'l']], 'fener.mod': [[0, 'el']], 'fener.hx': [[0, 4], [6.6, -3, 'l'], [9.2, -9, 'io'], [11, -1.9, 'io'], [14, -1.7, 'l']], 'fener.hy': [[0, 1], [9.2, 0.6, 'l'], [11, 0.75, 'io']], 'fener.hz': [[0, -4], [6.6, -8, 'l'], [9.2, -6, 'io'], [11, -0.9, 'io']],
    'kamera.x': [[0, 2.7], [14, 1.0, 'io']], 'kamera.y': [[0, 1.05], [14, 1.2, 'io']], 'kamera.z': [[0, -8.6], [14, -7.9, 'io']], 'kamera.hx': [[0, 0.5], [14, -1.15, 'io']], 'kamera.hy': [[0, 0.98], [14, 1.0, 'l']], 'kamera.hz': [[0, 0], [14, -0.6, 'l']],
  });
  // 10. Bagajın içinden: kapak açılır
  f.cekim(C.bagajPov, { kamera: { cerceve: 'araba', x: 0.02, y: 0.5, z: -1.24, hx: 0, hz: -2.6, yakin: 0.03, sarsinti: 0.25, odak: 1.6, diyafram: 0.12 }, araba: { ...PARK, stop: 0.42 }, adam: { acik: 1, mod: 'araba', mesafe: 9, yon: 90, basX: 16 }, fener: { mod: 'el', cerceve: 'araba' }, hava: { sis: 0.022, ortam: 4.6 }, renk: { pozlama: 1.75 } }, {
    'araba.kapak': [[0, 0], [0.8, 0, 'l'], [1.0, 0.04, 'o'], [2.8, 1, 'agir']], 'adam.kapak': [[0, 0.05], [1.0, 0.05, 'l'], [2.8, 1, 'agir']], 'adam.fener': [[0, 1]], 'adam.egil': [[0, 0.35], [2.9, 0.12, 'io'], [5.2, 0.12, 'l'], [7.6, 0.55, 'io']], 'adam.basY': [[0, 0], [4, -6, 'io'], [6.4, 8, 'io'], [9, 0, 'io']],
    'fener.guc': [[0, 0.15], [9, 0.15, 'l']], 'fener.hx': [[0, 0.6], [3.2, 0.5, 'l'], [4.6, 0.02, 'io'], [5.6, -0.1, 'l'], [7.2, -0.5, 'io'], [9, 0.1, 'io']], 'fener.hy': [[0, 0.2], [3.2, 0.35, 'l'], [4.6, 0.52, 'io'], [6, 0.44, 'l'], [9, 0.3, 'io']], 'fener.hz': [[0, -1.6], [9, -1.45, 'l']],
    'kamera.fov': [[0, 47], [9, 42, 'io']], 'kamera.hy': [[0, 1.16], [9, 1.2, 'io']], 'renk.karartma': [[0, 0.6], [0.8, 0, 'l']],
  });
  // 11. Bagaj boş
  f.cekim(C.bagajIci, { kamera: { cerceve: 'araba', fov: 33, sarsinti: 0.7, odak: 1.75, diyafram: 0.5, menzil: 34 }, araba: { ...PARK, kapak: 1, stop: 0.25 }, fener: { mod: 'serbest', cerceve: 'araba', x: -0.5, y: 1.85, z: -2.5, guc: 0.042 }, hava: { sis: 0.02, ortam: 3.4 }, renk: { pozlama: 1.7, vinyet: 1 } }, {
    'kamera.x': [[0, 0.42], [5, 0.24, 'io']], 'kamera.y': [[0, 1.75], [5, 1.5, 'io']], 'kamera.z': [[0, -2.55], [5, -2.4, 'io']], 'kamera.hx': [[0, 0.06], [5, 0, 'io']], 'kamera.hy': [[0, 0.42]], 'kamera.hz': [[0, -1.62], [5, -1.56, 'io']],
    'fener.hx': [[0, 0.62], [1.4, 0.2, 'io'], [2.2, 0.16, 'l'], [3.2, 0.0, 'io'], [5, -0.1, 'io']], 'fener.hy': [[0, 0.42]], 'fener.hz': [[0, -1.75], [1.4, -1.68, 'io'], [3.2, -1.5, 'io'], [5, -1.52, 'l']],
  });
  // 12. Çıplak ayak izleri ormana gidiyor
  f.cekim(C.izler, { kamera: { cerceve: 'dunya', fov: 36, sarsinti: 1.3, odak: 3, diyafram: 0.3 }, araba: { ...PARK, kapak: 1, stop: 0.12 }, fener: { mod: 'kamera', x: 0.3, y: -0.35, z: 0.1, guc: 0.5 }, hava: { sis: 0.024, ortam: 3.6 }, renk: { pozlama: 1.7, vinyet: 0.95 } }, {
    'kamera.x': [[0, -2.7], [3.6, -4.3, 'io'], [6, -5.2, 'l']], 'kamera.y': [[0, 1.05], [3.6, 1.2, 'io'], [6, 1.6, 'io']], 'kamera.z': [[0, -1.75], [3.6, -2.75, 'io'], [6, -3.3, 'l']], 'kamera.hx': [[0, -4.0], [2.6, -6.6, 'io'], [4.8, -14, 'io']], 'kamera.hy': [[0, -0.1], [2.6, 0.15, 'io'], [4.8, 1.6, 'io']], 'kamera.hz': [[0, -3.0], [2.6, -4.2, 'io'], [4.8, -6.2, 'io']],
    'fener.hx': [[0, -3.9], [2.4, -6.4, 'io'], [4.5, -14, 'io']], 'fener.hy': [[0, -0.1], [2.4, 0.15, 'io'], [4.5, 1.5, 'io']], 'fener.hz': [[0, -2.95], [2.4, -4.1, 'io'], [4.5, -6.3, 'io']], 'fener.guc': [[0, 0.6], [2.4, 0.9, 'l'], [4.5, 2.6, 'l']], 'kamera.odak': [[0, 2.1], [2.6, 3.4, 'io'], [4.8, 9, 'io']],
  });
  // 13. Yanal takip: arkasında biri var
  {
    const s = y('yanal', I.simsekYanal);
    f.cekim(C.yanal, { kamera: { cerceve: 'dunya', fov: 23.5, y: 1.42, sarsinti: 0.5, odak: 10.4, diyafram: 0.3 }, araba: { ...PARK, kapak: 1 }, adam: { acik: 1, mod: 'orman', yuru: 1, fener: 1, basX: 6 }, bertug: { mod: 'takip', yuru: 1, basX: 24, basZ: 9 }, fener: { mod: 'el', guc: 1 }, hava: { sis: 0.036, sisTavan: 7, ortam: 5.4 }, renk: { pozlama: 1.85 } }, {
      'adam.mesafe': [[0, 7.4], [13, 19.4, 'l']], 'adam.basY': [[0, 0], [3, 16, 'io'], [5, -14, 'io'], [8, 10, 'io'], [11, -6, 'io']], 'bertug.acik': [[0, 0], [s[0], 0, 'l'], [s[0] + 0.02, 1, 'l']], 'bertug.mesafe': [[0, 1.9], [s[0], 7.0, 'l'], [13, 16.3, 'l']],
      'fener.hx': [[0, -19], [3, -20, 'io'], [6, -23, 'io'], [9, -27, 'io'], [13, -31, 'l']], 'fener.hy': [[0, 0.5], [3, 1.4, 'io'], [5, 0.4, 'io'], [8, 1.3, 'io'], [11, 0.3, 'io'], [13, 0.8, 'io']], 'fener.hz': [[0, -7], [3, -4.4, 'io'], [5.5, -7.6, 'io'], [8.5, -4.2, 'io'], [13, -7, 'io']],
      'kamera.x': [[0, -8.1], [13, -19.4, 'l']], 'kamera.z': [[0, -15.6], [13, -15.2, 'l']], 'kamera.hx': [[0, -9.2], [6, -14.0, 'l'], [13, -19.6, 'l']], 'kamera.hy': [[0, 1.12]], 'kamera.hz': [[0, -5.2]],
      'hava.simsek': simsek(s, [0.75, 1]), 'hava.yildirim': [[0, 0]],
    });
  }
  // 14. Fenerin gözünden: fısıltı, dönüş, yüz yüze
  {
    const [dn, yz] = y('fenerPov', [I.don, I.yuzyuze]), kx = (t) => (t < 8.6 ? -21.4 - (t / 8.6) * 5.2 : -26.6 - ((t - 8.6) / 4.4) * 0.9), kz = (t) => (t < 8.6 ? -5.3 - (t / 8.6) * 1.3 : -6.6 - ((t - 8.6) / 4.4) * 0.3);
    const yuzY = zeminY(-28.72, -7.16) + 1.66, adimlar = [0, 1.1, 2.2, 3.3, 4.4, 5.5, 6.6, 7.7, 8.6, 13];
    f.cekim(C.fenerPov, { kamera: { cerceve: 'dunya', sarsinti: 1.7, diyafram: 0.14 }, araba: { ...PARK, kapak: 1 }, fener: { mod: 'kamera', z: 0.05 }, bertug: { mod: 'serbest' }, hava: { sis: 0.032, sisTavan: 7, ortam: 3.6, huzme: 0.6 }, renk: { pozlama: 1.8, vinyet: 1 } }, {
      'kamera.x': adimlar.map((t, i) => [t, +kx(t).toFixed(3), i ? 'l' : null]), 'kamera.z': adimlar.map((t, i) => [t, +kz(t).toFixed(3), i ? 'l' : null]), 'kamera.y': adimlar.map((t, i) => [t, goz(kx(t), kz(t), 1.6 + (i % 2 ? 0.045 : 0)), i ? 'io' : null]),
      'kamera.hx': [[0, -31], [2.2, -28.5, 'io'], [3.4, -29.5, 'l'], [5.8, -33, 'io'], [7.4, -30.5, 'io'], [dn, -35, 'io'], [dn + 0.36, -26.6, 'i'], [dn + 0.75, -18, 'o'], [yz - 0.95, -18, 'l'], [yz - 0.42, -27, 'i'], [yz - 0.05, -28.72, 'o']],
      'kamera.hy': [[0, 1.4], [2.2, 1.6, 'io'], [5.8, 1.5, 'io'], [dn, 1.7, 'io'], [dn + 0.75, 1.5, 'io'], [yz - 0.95, 1.4, 'l'], [yz - 0.05, yuzY - 0.05, 'io'], [yz + 0.6, yuzY + 0.02, 'o']],
      'kamera.hz': [[0, -7.5], [2.2, -14.5, 'io'], [3.4, -13.6, 'l'], [5.8, -2.5, 'io'], [7.4, -13.2, 'io'], [dn, -8.5, 'io'], [dn + 0.36, 0.5, 'i'], [dn + 0.75, -4.2, 'o'], [yz - 0.95, -3.4, 'l'], [yz - 0.42, -14.5, 'i'], [yz - 0.05, -7.16, 'o']],
      'fener.x': [[0, 0.24], [yz - 0.9, 0.24, 'l'], [yz - 0.1, 0.1, 'l']], 'fener.y': [[0, -0.26], [yz - 0.9, -0.26, 'l'], [yz - 0.1, -0.62, 'l']],
      'fener.hx': [[0, -31], [2.0, -28, 'io'], [3.3, -29.8, 'l'], [5.6, -33, 'io'], [7.2, -30.2, 'io'], [dn, -35, 'io'], [dn + 0.34, -26.6, 'i'], [dn + 0.7, -18, 'o'], [yz - 0.95, -18, 'l'], [yz - 0.45, -27, 'i'], [yz - 0.08, -28.72, 'o']], 'fener.hy': [[0, 1.5], [2, 1.75, 'io'], [5.6, 1.7, 'io'], [dn, 1.7, 'io'], [yz - 0.08, yuzY - 0.1, 'io']], 'fener.hz': [[0, -7.4], [2.0, -14.8, 'io'], [3.3, -13.4, 'l'], [5.6, -2.3, 'io'], [7.2, -13.4, 'io'], [dn, -8.5, 'io'], [dn + 0.34, 0.5, 'i'], [dn + 0.7, -4.2, 'o'], [yz - 0.95, -3.4, 'l'], [yz - 0.45, -14.5, 'i'], [yz - 0.08, -7.16, 'o']],
      'fener.guc': [[0, 2.8], [yz - 0.5, 2.8, 'l'], [yz - 0.12, 0.034, 'l'], [yz + 0.52, 0.034, 'l'], [yz + 0.54, 0, 'l'], [yz + 0.64, 0, 'l'], [yz + 0.66, 0.04, 'l'], [yz + 0.78, 0, 'l']], 'fener.titreme': [[0, 0], [6.6, 0, 'l'], [6.7, 0.7, 'l'], [7.3, 0.7, 'l'], [7.35, 0, 'l']],
      'bertug.acik': [[0, 1], [6.8, 1, 'l'], [6.81, 0, 'l'], [yz - 0.7, 0, 'l'], [yz - 0.69, 1, 'l']], 'bertug.x': [[0, -29.6], [6.8, -29.6, 'l'], [6.9, -28.72, 'l']], 'bertug.z': [[0, -14.4], [6.8, -14.4, 'l'], [6.9, -7.16, 'l']], 'bertug.yon': [[0, 38], [6.8, 38, 'l'], [6.9, 78, 'l']], 'bertug.basX': [[0, 26], [6.8, 26, 'l'], [6.9, 12, 'l'], [yz, 12, 'l'], [yz + 0.5, -6, 'o']], 'bertug.basZ': [[0, 12], [6.9, 10, 'l'], [yz, 10, 'l'], [yz + 0.5, 25, 'o']], 'bertug.titreme': [[0, 0], [yz, 0, 'l'], [yz + 0.1, 1.6, 'l']],
      'kamera.fov': [[0, 40], [yz - 0.05, 37, 'l'], [yz + 0.6, 29, 'o']], 'renk.kroma': [[0, 0.0024], [yz - 0.06, 0.0024, 'l'], [yz + 0.04, 0.013, 'l'], [yz + 0.6, 0.005, 'o']], 'kamera.odak': [[0, 7], [yz - 0.8, 7, 'l'], [yz - 0.05, 1.3, 'io']], 'renk.karartma': [[0, 0], [yz + 0.78, 0, 'l'], [yz + 0.8, 1, 'l']],
    });
  }
  // 15. Kaçış: karanlıktan bağırarak fırlar, Bertuğ dört ayak üstünde arkasında
  f.cekim(C.kacis, { kamera: { cerceve: 'dunya', fov: 33, sarsinti: 1.9, odak: 4.6, diyafram: 0.16, hareket: 1.3 }, araba: { ...PARK, kapak: 1 }, adam: { acik: 1, mod: 'orman', fener: 1, kos: 1, yuru: 1 }, bertug: { mod: 'serbest', dort: 1, yuru: 1, yon: -92 }, fener: { mod: 'el' }, hava: { sis: 0.03, sisTavan: 6, ortam: 5.2 }, renk: { pozlama: 1.9, damla: 0.35 } }, {
    'renk.karartma': [[0, 1], [0.22, 1, 'l'], [0.34, 0, 'l']], 'adam.mesafe': [[0, 8.2], [2.9, 21.6, 'l']], 'adam.basY': [[0, 0], [0.7, 0, 'l'], [1.0, 82, 'io'], [1.35, 76, 'l'], [1.65, 0, 'io']], 'adam.basX': [[0, -6]],
    'bertug.acik': [[0, 0], [0.45, 0, 'l'], [0.46, 1, 'l']], 'bertug.mesafe': [[0, 0], [2.9, 16.4, 'l']], 'bertug.x': [[0, -4.8], [0.45, -7.4, 'l'], [1.0, -10.6, 'l'], [1.7, -14.8, 'l'], [2.9, -21.0, 'l']], 'bertug.z': [[0, -3.1], [1.0, -3.3, 'l'], [1.7, -3.4, 'l'], [2.9, -4.3, 'l']], 'bertug.basY': [[0, 0]],
    'fener.guc': [[0, 0.75]], 'fener.hx': [[0, -16], [0.35, -17, 'io'], [0.7, -17, 'io'], [1, -10.8, 'io'], [1.38, -12.9, 'io'], [1.68, -22, 'io'], [2, -24, 'io'], [2.4, -25.5, 'io'], [2.9, -28, 'io']], 'fener.hy': [[0, 0.5], [0.35, -0.2, 'io'], [0.7, 0.3, 'io'], [1, 0.5, 'io'], [1.38, 0.5, 'io'], [1.68, -0.3, 'io'], [2, 0.4, 'io'], [2.4, -0.4, 'io'], [2.9, 0.3, 'io']], 'fener.hz': [[0, -3], [0.35, -3.8, 'io'], [0.7, -3, 'io'], [1, -3.3, 'io'], [1.38, -3.35, 'io'], [1.68, -3.5, 'io'], [2, -3.2, 'io'], [2.4, -4.2, 'io'], [2.9, -4.4, 'io']],
    'kamera.x': [[0, -14.4], [2.9, -27.4, 'l']], 'kamera.y': [[0, 0.98], [2.9, 1.02, 'l']], 'kamera.z': [[0, -5.95], [1.5, -5.75, 'l'], [2.9, -7.2, 'l']], 'kamera.hx': [[0, -9.4], [2.9, -22.2, 'l']], 'kamera.hy': [[0, 1.12], [2.9, 1.1, 'l']], 'kamera.hz': [[0, -4.7], [2.9, -5.2, 'l']],
    'hava.simsek': simsek(y('kacis', [I.simsekKacis]), [1.5], 0.9), 'hava.yildirim': [[0, 0]],
  });
  // 15b. Kaçanın gözünden: fener savrulur, dönüp bakar, arkasındadır; ayağı boşa basar
  {
    const [dn, tk] = y('kacisPov', [I.donup, I.takildi]), ad = 8, kx = (s) => -21.5 - s * 4.35, kz = (s) => -5.35 - s * 0.72;
    f.cekim(C.kacisPov, { kamera: { cerceve: 'dunya', sarsinti: 3.2, diyafram: 0.12, fov: 46, odak: 5, hareket: 1.4 }, araba: { ...PARK, kapak: 1 }, fener: { mod: 'kamera', z: 0.05, guc: 2.6, x: 0.22, y: -0.24 }, bertug: { mod: 'serbest', dort: 1, yuru: 1, yon: -99 }, hava: { sis: 0.03, sisTavan: 7, ortam: 4.2, huzme: 0.6 }, renk: { pozlama: 1.85, vinyet: 1 } }, {
      'kamera.x': Array.from({ length: ad + 1 }, (_, i) => [+(2.2 * i / ad).toFixed(3), +kx(2.2 * i / ad).toFixed(3), i ? 'l' : null]), 'kamera.z': Array.from({ length: ad + 1 }, (_, i) => [+(2.2 * i / ad).toFixed(3), +kz(2.2 * i / ad).toFixed(3), i ? 'l' : null]),
      'kamera.y': [...Array.from({ length: 12 }, (_, i) => [+(tk * i / 12).toFixed(3), goz(kx(tk * i / 12), kz(tk * i / 12), 1.56 + (i % 2 ? 0.1 : -0.02)), i ? 'io' : null]), [tk, goz(kx(tk), kz(tk), 1.5), 'io'], [tk + 0.3, goz(kx(tk + 0.3), kz(tk + 0.3), 0.42), 'i'], [2.2, goz(kx(2.2), kz(2.2), 0.34), 'o']],
      'kamera.hx': [[0, -30], [dn - 0.22, -31.5, 'io'], [dn, -14, 'i'], [dn + 0.42, -15, 'l'], [dn + 0.68, -34, 'io'], [2.2, -37, 'l']], 'kamera.hy': [[0, 1.3], [dn - 0.22, 1.5, 'io'], [dn, 0.75, 'io'], [dn + 0.42, 0.7, 'l'], [dn + 0.68, 1.1, 'io'], [tk, 0.9, 'l'], [tk + 0.3, -0.9, 'i'], [2.2, -0.6, 'o']], 'kamera.hz': [[0, -7], [dn - 0.22, -9.8, 'io'], [dn, -4.4, 'i'], [dn + 0.42, -4.6, 'l'], [dn + 0.68, -8.4, 'io'], [2.2, -9.4, 'l']],
      'fener.hx': [[0, -30], [dn - 0.2, -31.5, 'io'], [dn + 0.04, -14, 'i'], [dn + 0.42, -15, 'l'], [dn + 0.72, -34, 'io'], [2.2, -36, 'l']], 'fener.hy': [[0, 0.4], [0.3, 1.6, 'io'], [dn + 0.04, 0.6, 'io'], [dn + 0.42, 0.6, 'l'], [dn + 0.8, 0.2, 'io'], [tk, 0.6, 'io'], [tk + 0.3, -1.6, 'i'], [2.2, -1.4, 'l']], 'fener.hz': [[0, -7.5], [dn - 0.2, -9.8, 'io'], [dn + 0.04, -4.4, 'i'], [dn + 0.42, -4.6, 'l'], [dn + 0.72, -8.4, 'io'], [2.2, -9.3, 'l']],
      'fener.guc': [[0, 2.6], [dn - 0.12, 2.6, 'l'], [dn, 0.42, 'l'], [dn + 0.42, 0.42, 'l'], [dn + 0.7, 2.6, 'l']], 'bertug.acik': [[0, 1], [dn + 0.6, 1, 'l'], [dn + 0.61, 0, 'l']], 'bertug.mesafe': [[0, 0], [2.2, 13, 'l']], 'bertug.x': [[0, -15.9], [dn, -20.9, 'l'], [dn + 0.6, -24.6, 'l']], 'bertug.z': [[0, -4.7], [dn + 0.6, -5.3, 'l']],
      'kamera.egim': [[0, 0], [0.3, 4, 'io'], [0.6, -5, 'io'], [1.0, 5, 'io'], [1.4, -3, 'io'], [tk, 0, 'io'], [tk + 0.3, 24, 'i'], [2.2, 17, 'o']], 'renk.karartma': [[0, 0], [2.1, 0, 'l'], [2.2, 1, 'l']],
    });
  }
  // 15c. Çukurun kıyısına kapaklanır; arkasına bakar, kimse yok
  f.cekim(C.cukurGenel, { kamera: { cerceve: 'dunya', fov: 38, sarsinti: 0.5, odak: 4.4, diyafram: 0.1 }, araba: { ...PARK, kapak: 1 }, adam: { acik: 1, mod: 'orman', fener: 1 }, fener: { mod: 'el' }, hava: { sis: 0.03, sisTavan: 6, ortam: 5.4 }, renk: { pozlama: 1.95 } }, {
    'renk.karartma': [[0, 1], [0.1, 0, 'l']], 'hava.simsek': simsek(y('cukurGenel', [I.simsekCukur]), [1.3]), 'adam.mesafe': [[0, 27.0], [0.55, 29.5, 'l'], [0.95, 30.3, 'o']], 'adam.kos': [[0, 1], [0.5, 1, 'l'], [0.7, 0, 'l']], 'adam.yuru': [[0, 1], [0.55, 1, 'l'], [0.7, 0, 'l']], 'adam.yere': [[0, 0], [0.4, 0, 'l'], [0.72, 1, 'i'], [3.0, 1, 'l'], [3.9, 0.62, 'io']], 'adam.basY': [[0, 0], [1.0, 0, 'l'], [1.35, 88, 'io'], [1.75, 84, 'l'], [2.1, -86, 'io'], [2.45, -80, 'l'], [2.9, 0, 'io']], 'adam.basX': [[0, 6], [2.5, 0, 'l'], [3.0, 26, 'io']],
    'fener.guc': [[0, 1.4], [0.6, 1.4, 'l'], [0.68, 0.2, 'l'], [0.8, 1.5, 'l'], [0.95, 0.3, 'l'], [1.05, 1.5, 'l']], 'fener.hx': [[0, -34], [0.7, -33.6, 'io'], [3.9, -34.2, 'l']], 'fener.hy': [[0, 0.8], [0.7, -0.3, 'io'], [3.9, -0.8, 'io']], 'fener.hz': [[0, -7], [0.7, -8.6, 'io'], [3.9, -9, 'io']],
    'kamera.x': [[0, -31.1], [3.9, -31.6, 'io']], 'kamera.y': [[0, 1.32], [3.9, 1.1, 'io']], 'kamera.z': [[0, -4.4], [3.9, -5.3, 'io']], 'kamera.hx': [[0, -32.6], [3.9, -32.9, 'io']], 'kamera.hy': [[0, 0.55], [3.9, 0.4, 'io']], 'kamera.hz': [[0, -8.9]],
  });
  // 16. Çukurun dibinden: üç şimşek, bir darbe
  {
    const s = y('cukurPov', I.simsek), [fo, dr] = y('cukurPov', [I.fenerOlur, I.darbe]);
    f.cekim(C.cukurPov, { kamera: { cerceve: 'dunya', x: -35.02, y: -0.82, z: -9.12, hx: -33, yakin: 0.03, menzil: 44, sarsinti: 0.3, odak: 2.6, diyafram: 0.1 }, araba: { ...PARK, kapak: 1 }, adam: { acik: 1, mod: 'serbest', x: -32.52, z: -9.2, yon: -93 }, bertug: { mod: 'serbest', x: -32.0, z: -8.28, yon: -112, y: 0.12, kol: 'kurek', basX: 20, basZ: 8 }, kurek: { yiginda: 0 }, fener: { mod: 'el' }, renk: { pozlama: 1.7, damla: 0.3 } }, {
      'adam.egil': [[0, 0.1], [3, 0.75, 'io'], [6, 0.62, 'io'], [11, 0.8, 'io']], 'adam.basY': [[0, 0], [0.5, 0, 'l'], [0.95, 78, 'io'], [1.5, 72, 'l'], [2.0, -74, 'io'], [2.6, -66, 'l'], [3.1, 0, 'io'], [6.4, 0, 'l'], [7.4, -38, 'io'], [8.4, 30, 'io'], [9.4, 0, 'io'], [10.4, 0, 'l'], [12.0, 62, 'io']], 'adam.basX': [[0, 10], [12, 6, 'l']], 'adam.dus': [[0, 0], [dr + 0.02, 0, 'l'], [dr + 0.4, 0.9, 'i']],
      'fener.guc': [[0, 0.085], [fo - 0.02, 0.085, 'l'], [fo + 0.28, 0, 'l']], 'adam.fener': [[0, 1], [fo + 0.6, 1, 'l'], [fo + 1.6, 0.25, 'io']], 'fener.titreme': [[0, 0.35], [fo - 0.9, 0.45, 'l'], [fo - 0.85, 0.8, 'l'], [fo + 0.3, 1.2, 'l']], 'fener.hx': [[0, -33.6], [2, -35.0, 'io'], [3.6, -34.2, 'io'], [fo, -35.1, 'io']], 'fener.hy': [[0, -0.5], [2, -0.75, 'io'], [3.6, -1.4, 'io'], [fo, -1.1, 'io']], 'fener.hz': [[0, -9.3], [2, -9.0, 'io'], [3.6, -9.3, 'io'], [fo, -9.1, 'io']],
      'bertug.acik': [[0, 0], [s[0] + 1.2, 0, 'l'], [s[0] + 1.21, 1, 'l']], 'bertug.kaldir': [[0, 0], [s[1] + 0.8, 0, 'l'], [s[2] - 0.4, 1, 'io'], [dr - 0.12, 1, 'l'], [dr + 0.03, 2, 'i']],
      'kamera.hy': [[0, 0.92], [16, 1.08, 'l']], 'kamera.hz': [[0, -8.98], [16, -8.9, 'l']], 'kamera.fov': [[0, 50], [12, 43, 'io']],
      'hava.ortam': [[0, 4.2], [fo - 0.5, 4.2, 'l'], [fo + 0.5, 1.5, 'l']], 'hava.sis': [[0, 0.024]], 'hava.simsek': simsek(s, [1.5, 2, 2.4, 2.8], 1.2), 'hava.yildirim': [[0, 0]],
      'renk.karartma': [[0, 0], [dr + 0.2, 0, 'l'], [dr + 0.24, 1, 'l']], 'renk.kan': [[0, 0], [dr, 0, 'l'], [dr + 0.05, 0.9, 'l']], 'kamera.egim': [[0, 0], [12, -3, 'io']],
    });
  }
  // 17. Bu kez kapağı o kapatıyor
  {
    const kv = y('kapanis', [I.kapakVur])[0];
    f.cekim(C.kapanis, { kamera: { cerceve: 'araba', x: 0.02, y: 0.47, z: -1.24, hx: 0, hz: -2.6, fov: 44, yakin: 0.03, sarsinti: 0.35, odak: 1.6, diyafram: 0.12 }, araba: { ...PARK, stop: 0.5 }, bertug: { acik: 1, mod: 'serbest', kol: 'kapak' }, hava: { sis: 0.022, ortam: 4.6 }, renk: { pozlama: 1.8, kan: 0.42, damla: 0.4 } }, {
      'renk.karartma': [[0, 1], [0.7, 1, 'l'], [2.0, 0, 'io'], [kv, 0, 'l'], [kv + 0.03, 1, 'l']], 'araba.kapak': [[0, 1], [kv - 0.62, 1, 'l'], [kv, 0, 'i']], 'bertug.kaldir': [[0, 0], [kv - 2.2, 0, 'l'], [kv - 0.8, 1, 'io'], [kv - 0.62, 1, 'l'], [kv - 0.03, 2, 'i']], 'bertug.x': [[0, -2.5]], 'bertug.z': [[0, -1.24]], 'bertug.yon': [[0, 56.1]], 'bertug.egil': [[0, 0.2], [kv - 3.4, 0.35, 'io'], [kv - 0.9, 1.0, 'agir'], [kv, 1.15, 'i']],
      'bertug.basX': [[0, 26], [kv - 3.4, 26, 'l'], [kv - 0.9, 12, 'io']], 'bertug.basZ': [[0, 4], [2.4, 4, 'l'], [4.4, 24, 'io']], 'kamera.hy': [[0, 1.2], [kv - 0.9, 1.25, 'io']], 'hava.simsek': simsek([2.9], [0.5]),
    });
  }
  // 18. Üç gün sonra, aynı yol, aynı saat
  f.cekim(C.kus2, { kamera: { cerceve: 'yol', fov: 35, menzil: 135, sarsinti: 0.25, hareket: 0.6 }, araba: { hiz: 13 }, hava: { sis: 0.0135, sisTavan: 10, ortam: 7.5 }, renk: { pozlama: 2.1, vinyet: 0.85 } }, {
    'araba.yol': [[0, -400], [9, -283, 'l']], 'kamera.x': [[0, 3.4], [9, -0.6, 'io']], 'kamera.y': [[0, 27], [9, 11.5, 'io']], 'kamera.z': [[0, -29], [9, -15, 'io']], 'kamera.hx': [[0, 1], [9, 0.9, 'l']], 'kamera.hy': [[0, 0.2], [9, 0.8, 'l']], 'kamera.hz': [[0, 7], [9, 8, 'l']], 'renk.karartma': [[0, 1], [0.5, 1, 'l'], [2.4, 0, 'io']],
  });
  // 19. Bagajdan bir ses. Bileğinde çivi deliği olan çamurlu bir el sesi açar.
  {
    const s = CEKIM.radyo2.sure, tk = y('radyo2', I.tak2), dg = y('radyo2', I.dugme2);
    f.cekim(C.radyo2, { kamera: { cerceve: 'kabin', fov: 27, yakin: 0.02, sarsinti: 0.28, diyafram: 0.7, menzil: 1 }, el: { tur: 'cin', titreme: 1 }, araba: { hiz: 13, icAydinlatma: 0.26 }, renk: { pozlama: 1.55, bloom: 0.75, vinyet: 0.95 } }, {
      'araba.yol': [[0, -330], [s, -207, 'l']], 'kamera.x': [[0, 0.035], [s, 0.022, 'l']], 'kamera.y': [[0, 0.868], [s, 0.858, 'l']], 'kamera.z': [[0, 0.13], [s, 0.21, 'l']], 'kamera.hx': [[0, 0.004], [s, 0.016, 'l']], 'kamera.hy': [[0, 0.79], [s, 0.79, 'l']], 'kamera.hz': [[0, 0.5], [s, 0.5, 'l']], 'kamera.odak': [[0, 0.375], [s, 0.30, 'l']],
      'kamera.sarsinti': [[0, 0.28], ...tk.flatMap((t) => [[t - 0.01, 0.28, 'l'], [t + 0.04, 2.4, 'l'], [t + 0.38, 0.28, 'o']])], 'el.yaklas': [[0, 0], [4.7, 0, 'l'], [6.3, 1, 'agir'], [s, 1, 'l']], 'el.cevir': [[0, 0], [dg[0], 0, 'l'], [dg[1], 1, 'io']], 'araba.dugme': [[0, 0], [dg[0], 0, 'l'], [dg[1], 1, 'io']],
    });
  }
  // 20. Araba sise karışır
  f.cekim(C.son, { kamera: { cerceve: 'araba', sarsinti: 0.5 }, araba: { stop: 0.62, icAydinlatma: 0.5 }, bertug: { acik: 1, mod: 'surucu', basX: 2, basZ: 13 }, fener: { mod: 'serbest', cerceve: 'araba', x: 0.02, y: 1.13, z: -0.84, hx: 0.36, hy: 1.2, hz: -0.17 }, hava: { sis: 0.023, ortam: 4.2 }, renk: { pozlama: 1.65 } }, {
    'araba.yol': [[0, -420], [13.4, -216, 'l']], 'araba.hiz': [[0, 13], [13.4, 17, 'l']], 'bertug.basY': [[0, 0], [0.7, 0, 'l'], [2.9, -172, 'agir']], 'hava.simsek': simsek(y('son', [I.simsekSon]), [0.8], 0.6), 'fener.guc': [[0, 0], [2.98, 0, 'l'], [3.03, 0.02, 'l'], [3.1, 0.005, 'l'], [3.16, 0.018, 'l'], [3.9, 0, 'io']],
    'kamera.fov': [[0, 21], [3.5, 20, 'l'], [5.8, 30, 'io']], 'kamera.x': [[0, -0.12], [3.3, -0.06, 'io'], [13.4, -0.02, 'l']], 'kamera.y': [[0, 1.03], [3.4, 1.03, 'l'], [5.6, 1.03, 'io'], [11, 1.3, 'i']], 'kamera.z': [[0, -2.75], [3.3, -2.9, 'l'], [5.7, -5.6, 'io'], [6.5, -6.4, 'l'], [11, -30, 'i']],
    'kamera.hx': [[0, 0.17], [3.4, 0.22, 'l'], [5.4, 0, 'io']], 'kamera.hy': [[0, 1.13], [3.4, 1.14, 'l'], [5.6, 0.92, 'io'], [11, 1.0, 'io']], 'kamera.hz': [[0, -0.2], [3.3, -0.2, 'l'], [5.4, -1, 'io']], 'kamera.odak': [[0, 2.6], [3.3, 2.75, 'l'], [5.6, 5.2, 'io'], [11, 26, 'i']], 'kamera.diyafram': [[0, 0.22]],
    'renk.karartma': [[0, 0], [9.2, 0, 'l'], [11.2, 1, 'io']],
  });

  // silecek: sekans boyunca kesintisiz dönen evre, 1.35 sn'de bir gidiş geliş
  f.serbest('araba', 'silecek', [[0, 0], [SURE, +(SURE / 1.35).toFixed(4), 'l']]);

  // --- yazılar ---
  const Y = { ust: [], ustOpak: [[0, 0]], alt: [], altOpak: [[0, 0]], baslik: [[0, 0]], jenerik: [[0, 0]] };
  const yazi = (k, t0, t1, m, gir = 0.35, cik = 0.35) => { Y[k].push([t0, m]); Y[k + 'Opak'].push([t0, 0, null], [t0 + gir, 1, 'io'], [t1 - cik, 1, 'l'], [t1, 0, 'io']); };
  Y.ust.push([0, '']); Y.alt.push([0, '']);
  yazi('ust', 4.4, 9.4, '3 Kasım 2024\nSaat 02.47', 0.9, 0.9); yazi('ust', C.kus2.bas + 2.2, C.kus2.bas + 7.2, '6 Kasım 2024\nSaat 02.47', 0.9, 0.9);
  return { f, Y, yazi };
}

/** Altyazılar: [başlangıç, bitiş, metin]. Ses betiği aynı listeyi okur. */
export const ALTYAZI = [
  ['radyo', 23.9, 28.2, 'Karaçam’da kaybolan Bertuğ’dan üç gündür haber alınamıyor.'],
  ['radyo', 28.6, 33.4, 'Jandarma, yoğun sis yüzünden aramalara sabaha kadar ara verdi.'],
  ['radyo', 34.0, 41.0, 'Görgü tanıkları, o gece bölgede eski model, açık renk bir otomobil gördüklerini…'],
  ['ic', CEKIM.bagajIci.bas + 1.5, CEKIM.bagajIci.bas + 4.4, 'Bagaj boştu.'],
  ['bertug', ISARET_FISILTI(), ISARET_FISILTI() + 2.2, 'Çok üşüdüm…'],
  ['ic', CEKIM.cukurGenel.bas + 1.9, CEKIM.cukurGenel.bas + 5.3, 'Bu çukuru dün gece ben kazmıştım.'],
  ['radyo', CEKIM.kus2.bas + 3.2, CEKIM.kus2.bas + 7.6, 'Karaçam yolunda kaybolan sürücüden üç gündür haber alınamıyor.'],
  ['radyo', CEKIM.kus2.bas + 8.0, CEKIM.radyo2.bas + 4.4, 'Görgü tanıkları, direksiyonda yarı çıplak, sakallı bir adam gördüklerini…'],
];
function ISARET_FISILTI() { return I.fisilti; }

/** Açılış ekranının arkasında dönen kısa sayfa */
export function acilisKurgusu() {
  const a = new Kurgu(VARSAYILAN);
  a.cekim({ bas: 0, sure: 24 }, { kamera: { cerceve: 'araba', fov: 32, sarsinti: 0.35, hy: 0.98, hz: 4, odak: 7, diyafram: 0.12 }, araba: { yol: -47, serit: 0, hiz: 0, stop: 0.62, silecekAcik: 0 }, hava: { sis: 0.021, ortam: 4 }, ad: { acik: 1, uzaklik: 14, yukseklik: 1.75, en: 11, isik: 0.42 }, renk: { pozlama: 1.6 } }, {
    'kamera.x': [[0, -0.42], [12, 0.42, 'io'], [24, -0.42, 'io']], 'kamera.y': [[0, 0.86], [12, 1.0, 'io'], [24, 0.86, 'io']], 'kamera.z': [[0, -8.2], [12, -7.7, 'io'], [24, -8.2, 'io']], 'hava.simsek': simsek([8.4, 19.2], [0.22, 0.3]),
  });
  return a;
}

// Theatre Studio'da görünen nesne adları
const AD = { kamera: 'Kamera', araba: 'Araba', hava: 'Hava', adam: 'Adam', bertug: 'Bertuğ', el: 'Eller', kurek: 'Kürek', fener: 'El feneri', renk: 'Renk ve film', ad: 'Film adı', yazi: 'Yazılar' };
const adlandir = (k) => { const iz = {}, v = {}; for (const o in k.iz) iz[AD[o]] = k.iz[o]; for (const o in k.v) v[AD[o]] = k.v[o]; k.iz = iz; k.v = v; return k; };

export function projeyiKur() {
  const { f, Y, yazi } = filmKurgusu();
  for (const [kim, t0, t1, m] of ALTYAZI) yazi('alt', t0, t1, (kim === 'radyo' ? 'r|' : kim === 'bertug' ? 'f|' : 'i|') + m, 0.18, 0.25);
  const b = CEKIM.arka.bas, s = CEKIM.son.bas;
  Y.baslik.push([b + 3.4, 0, null], [b + 5.2, 1, 'io'], [b + 8.4, 1, 'l'], [b + 10.4, 0, 'io'], [s + 5.4, 0, null], [s + 7.4, 1, 'io'], [SURE - 0.6, 1, 'l'], [SURE - 0.05, 0.999, 'l']);
  Y.jenerik.push([s + 9.6, 0, null], [s + 10.8, 1, 'io']);
  const sira = (l) => l.sort((p, q) => p[0] - q[0]); for (const k in Y) f.serbest('yazi', k, sira(Y[k]));
  return projeDurumu({ Film: adlandir(f), 'Açılış': adlandir(acilisKurgusu()) });
}
