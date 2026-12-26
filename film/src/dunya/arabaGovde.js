// Arabanın yontulmuş parçaları. Koordinatlar: x sol(+), y yukarı, z ileri. Birim metre.
// Dış kabuk önce dolu bir kütle olarak tanımlanır; kabin, bagaj, camlar ve kapı içinden oyulur.
import { agUret, birlestir, cokgen, kutu, smin, smax, kapsul } from '../yardimci/sdf.js';

const kare = (a) => a * a;
const yumusakAdim = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const OLCU = {
  onAks: 1.27, arkaAks: -1.17, tekerR: 0.305, tekerX: 0.665,
  farX: 0.535, farY: 0.635, farZ: 2.1, stopX: 0.585, stopY: 0.672, stopZ: -2.112,
  mentese: { y: 0.925, z: -1.165 }, kapi: { x: 0.77, z: 0.66 },
  // ön cam düzlemi: taban noktası, yukarı yön ve dış normal (z,y)
  cam: { z: 0.8, y: 0.915, uz: -0.7757, uy: 0.6312, nz: 0.6312, ny: 0.7757 },
};

const altProfil = cokgen([
  -2.05, 0.31, -2.1, 0.44, -2.115, 0.62, -2.105, 0.845, -1.1, 0.925, 0.84, 0.905,
  1.55, 0.868, 2.06, 0.805, 2.105, 0.745, 2.095, 0.45, 2.04, 0.32, 1.7, 0.245, -1.7, 0.245,
]);
const ustProfil = cokgen([
  0.86, 0.86, 0.27, 1.342, 0.1, 1.372, -0.35, 1.384, -0.66, 1.364, -0.76, 1.332, -1.16, 0.9, -1.16, 0.8, 0.86, 0.8,
]);

export function altYariEn(y, z) {
  let w = 0.8 - 0.035 * kare((y - 0.58) / 0.34) - 0.014 * yumusakAdim(0.7, 0.725, y);
  if (z > 1.2) w -= 0.075 * kare((z - 1.2) / 0.9);
  if (z < -1.2) w -= 0.05 * kare((-1.2 - z) / 0.9);
  return w;
}
export const ustYariEn = (y, z) => 0.735 - (y - 0.9) * 0.333 - (z > 0.3 ? 0.05 * kare((z - 0.3) / 0.55) : 0);

const alt = (x, y, z) => smax(altProfil(z, y), Math.abs(x) - altYariEn(y, z), 0.075);
const ust = (x, y, z) => smax(ustProfil(z, y), (Math.abs(x) - ustYariEn(y, z)) * 0.95, 0.085);

/** Dolu kütle: çamurluk kemerleri dahil, cam ve boşluklar hariç */
function kutle(x, y, z) {
  return smin(alt(x, y, z), ust(x, y, z), 0.025);
}
function kemer(x, y, z) {
  const ax = Math.abs(x);
  const on = Math.hypot(z - OLCU.onAks, y - 0.305), arka = Math.hypot(z - OLCU.arkaAks, y - 0.305);
  return Math.max(Math.min(on, arka) - 0.362, 0.5 - ax);
}
function kemerDudak(x, y, z) {
  const ax = Math.abs(x), w = altYariEn(y, z);
  const r = Math.min(Math.hypot(z - OLCU.onAks, y - 0.305), Math.hypot(z - OLCU.arkaAks, y - 0.305));
  return Math.max(Math.abs(r - 0.378) - 0.016, ax - w - 0.012, w - 0.05 - ax, 0.3 - y);
}

// --- pencereler ---
function onCam(x, y, z) {
  const c = OLCU.cam, dz = z - c.z, dy = y - c.y;
  const v = dz * c.uz + dy * c.uy, t = dz * c.nz + dy * c.ny;
  const d = smax(Math.abs(v - 0.325) - 0.278, Math.abs(x) - (0.668 - v * 0.2), 0.05);
  return Math.max(d, Math.abs(t) - 0.16);
}
function arkaCam(x, y, z) {
  const dz = z + 1.13, dy = y - 0.915;
  const v = dz * 0.67 + dy * 0.743, t = -dz * 0.743 + dy * 0.67;
  const d = smax(Math.abs(v - 0.268) - 0.215, Math.abs(x) - (0.63 - v * 0.22), 0.05);
  return Math.max(d, Math.abs(t) - 0.16);
}
export const YAN_ON = [0.53, 0.965, 0.178, 1.268, -0.09, 1.298, -0.09, 0.965];
export const YAN_ARKA = [-0.18, 0.965, -0.18, 1.306, -0.58, 1.29, -0.875, 0.975];
const yanOn = cokgen(YAN_ON), yanArka = cokgen(YAN_ARKA);
const yanCam = (x, y, z) => Math.max(Math.min(yanOn(z, y), yanArka(z, y)) - 0.012, 0.42 - Math.abs(x));

export const KAPI_CIZGI = [0.64, 0.3, 0.64, 0.92, 0.6, 0.945, 0.196, 1.312, -0.135, 1.342, -0.135, 0.3];
const kapiCizgi = cokgen(KAPI_CIZGI);
const bagajCizgi = (x, z) => smax(Math.abs(x) - 0.625, Math.abs(z + 1.612) - 0.44, 0.06);

const davlumbaz = (x, y, z) => 0.035 - kemer(x, y, z); // tekerlek yuvasının duvarı içeride kalsın
const kabin = (x, y, z, d) => smax(smax(smax(d + 0.052, Math.abs(z + 0.14) - 0.94, 0.03), 0.33 - y, 0.03), davlumbaz(x, y, z), 0.02);
const bagajBosluk = (x, y, z) => smax(smax(smax(alt(x, y, z) + 0.035, Math.abs(z + 1.6) - 0.43, 0.03), Math.max(0.37 - y, Math.abs(x) - 0.67), 0.03), davlumbaz(x, y, z), 0.02);
const izgara = (x, y, z) => smax(kutu(x, y - 0.635, z - 2.13, 0.7, 0.098, 0.085, 0.03), -9, 0.01);

function govde(x, y, z) {
  let d = kutle(x, y, z);
  const dis = d;
  d = smin(d, kemerDudak(x, y, z), 0.012);
  d = smax(d, -kemer(x, y, z), 0.012);
  d = smax(d, -izgara(x, y, z), 0.012);
  d = Math.max(d, -kabin(x, y, z, dis));
  d = Math.max(d, -bagajBosluk(x, y, z));
  d = smax(d, -Math.min(onCam(x, y, z), arkaCam(x, y, z), yanCam(x, y, z)), 0.012);
  if (x > 0) d = Math.max(d, -Math.max(kapiCizgi(z, y), 0.4 - x));
  if (y > 0.7 && z < -1.1) d = Math.max(d, -Math.max(bagajCizgi(x, z), 0.8 - y));
  return d;
}
function kapak(x, y, z) {
  const d = alt(x, y, z);
  let k = Math.max(d, -(d + 0.03), bagajCizgi(x, z) + 0.006, 0.79 - y);
  // alt yüzdeki güçlendirme kaburgaları
  const kab = Math.max(d + 0.02, -(d + 0.052), Math.min(Math.abs(Math.abs(x) - 0.3) - 0.03, Math.abs(z + 1.62) - 0.03), bagajCizgi(x, z) + 0.06);
  return smin(k, kab, 0.01);
}
function kapi(x, y, z) {
  if (x < 0.3) return 0.3 - x + 0.05;
  const d = kutle(x, y, z);
  return smax(Math.max(d, -(d + 0.065), kapiCizgi(z, y) + 0.005), -(yanOn(z, y) - 0.012), 0.012);
}

// --- krom tamponlar ---
function tampon(x, y, z) {
  const ax = Math.abs(x);
  const on = smin(kutu(x, y - 0.415, z - (2.175 - 0.05 * x * x), 0.79, 0.052, 0.035, 0.03), kutu(ax - 0.785, y - 0.415, z - 1.98, 0.028, 0.05, 0.19, 0.026), 0.05);
  const arka = smin(kutu(x, y - 0.415, z + (2.185 - 0.05 * x * x), 0.79, 0.052, 0.035, 0.03), kutu(ax - 0.785, y - 0.415, z + 1.98, 0.028, 0.05, 0.2, 0.026), 0.05);
  const boynuz = Math.min(kutu(ax - 0.36, y - 0.405, z - 2.205, 0.028, 0.085, 0.03, 0.025), kutu(ax - 0.36, y - 0.405, z + 2.215, 0.028, 0.085, 0.03, 0.025));
  return Math.min(on, arka, boynuz);
}

// --- iç mekân ---
function torpido(x, y, z) {
  const ust = kutu(x, y - 0.835 - 0.02 * Math.cos(x * 2.2), z - 0.68, 0.665, 0.085, 0.17, 0.045);
  const gosterge = kutu(x - 0.36, y - 0.925, z - 0.6, 0.205, 0.052, 0.12, 0.035);
  const orta = kutu(x, y - 0.66, z - 0.64, 0.175, 0.2, 0.125, 0.025);
  let d = smin(ust, gosterge, 0.05);
  d = smin(d, orta, 0.03);
  d = smax(d, -kutu(x - 0.36, y - 0.915, z - 0.47, 0.18, 0.042, 0.035, 0.02), 0.01); // gösterge oyuğu
  d = smax(d, -kutu(x, y - 0.79, z - 0.515, 0.105, 0.036, 0.025, 0.006), 0.004); // radyo yuvası
  return d;
}
function koltuklar(x, y, z) {
  const ax = Math.abs(x);
  const on = (() => {
    const o = kutu(ax - 0.35, y - 0.5, z + 0.12, 0.225, 0.075, 0.24, 0.06);
    const a = 0.2, dy = y - 0.52, dz = z + 0.36, c = Math.cos(a), s = Math.sin(a);
    const yy = dy * c - dz * s, zz = dy * s + dz * c;
    const sirt = kutu(ax - 0.35, yy - 0.29, zz, 0.22, 0.31, 0.065, 0.055);
    return smin(o, sirt, 0.05); // eski arabada koltuk başlığı yok
  })();
  const arka = smin(kutu(x, y - 0.48, z + 0.78, 0.62, 0.09, 0.2, 0.06), kutu(x, y - 0.7, z + 0.99, 0.63, 0.2, 0.07, 0.055), 0.05);
  const raf = kutu(x, y - 0.895, z + 1.06, 0.66, 0.012, 0.13, 0.01);
  return Math.min(on, arka, raf);
}

/** Direksiyon simidi + kollar + mil (yerel koordinatta, simit XY düzleminde) */
function direksiyon(x, y, z) {
  const r = Math.hypot(x, y);
  const simit = Math.hypot(r - 0.188, z) - 0.0125;
  const kol = Math.max(Math.min(kapsul(x, y, z, -0.18, -0.02, 0, 0.18, -0.02, 0, 0.014), kapsul(x, y, z, 0, 0, 0, 0, -0.18, 0, 0.016)));
  const gobek = smax(r - 0.05, Math.abs(z - 0.004) - 0.02, 0.015);
  const mil = kapsul(x, y, z, 0, 0, 0.02, 0, 0, 0.32, 0.026);
  return smin(Math.min(simit, mil), smin(kol, gobek, 0.03), 0.015);
}

// Tepe rengi olarak "iç yüzey" bayrağı: boya mı, döşeme mi olduğunu gölgelendirici buradan anlıyor.
const icBayrak = (kaynak) => (x, y, z) => [kaynak(x, y, z) < -0.014 ? 1 : 0, 0, 0];

export function govdeUret(h = 0.02) {
  return {
    kaba: agUret(govde, [-0.9, 0.18, -2.24], [0.9, 1.48, 2.24], 0.046, { renk: icBayrak(kutle) }), // ıslak yoldaki yansıma için
    govde: agUret(govde, [-0.88, 0.2, -2.2], [0.88, 1.46, 2.2], h, { renk: icBayrak(kutle) }),
    kapak: agUret(kapak, [-0.7, 0.74, -2.16], [0.7, 1.0, -1.12], h * 0.75, { renk: icBayrak(alt) }),
    kapi: agUret(kapi, [0.45, 0.26, -0.2], [0.88, 1.4, 0.72], h, { renk: icBayrak(kutle) }),
    tampon: agUret(tampon, [-0.86, 0.3, -2.28], [0.86, 0.52, 2.28], h * 0.8),
    torpido: agUret(torpido, [-0.72, 0.42, 0.42], [0.72, 1.0, 0.9], h * 0.85),
    koltuk: agUret(koltuklar, [-0.72, 0.34, -1.22], [0.72, 1.3, 0.18], h * 1.25),
    direksiyon: agUret(direksiyon, [-0.22, -0.22, -0.04], [0.22, 0.22, 0.38], 0.0095),
  };
}
export { birlestir };
