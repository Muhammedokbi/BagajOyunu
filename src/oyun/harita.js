// Oyunun haritası: mekânlar, patikalar, dere ve arazi yüksekliği. Üç boyuttan bağımsız, saf veri ve matematik.
import { clamp, lerp, smoothstep, fbm2 } from '../yardimci/matematik.js';

export const SINIR = { x0: -304, x1: 12, z0: -150, z1: 150 };
export const YER = {
  araba: { x: 0, z: 0, r: 9, ad: 'Araba' }, cukur: { x: -34, z: -9, r: 6, ad: 'Mezar' }, kulube: { x: -92, z: 56, r: 12, ad: 'Muhafız kulübesi' }, kamp: { x: -80, z: -74, r: 11, ad: 'Defineci kampı' },
  degirmen: { x: -161, z: -88, r: 11, ad: 'Su değirmeni' }, hizar: { x: -258, z: -30, r: 17, ad: 'Hızar' }, kule: { x: -206, z: 86, r: 9, ad: 'Yangın kulesi' }, mezarlik: { x: -268, z: 72, r: 17, ad: 'Eski mezarlık' }, cikis: { x: -178, z: 12, r: 6, ad: 'Taş ağız' }, trafo: { x: -127, z: 13, r: 8.5, ad: 'Trafo' },
};
/** cukur.js bu adı bekliyor */
export const SAHNE = { cukur: { x: YER.cukur.x, z: YER.cukur.z, yon: 1.45, en: 1.46, boy: 2.5, derin: 1.36 }, duris: { x: -0.35, z: 0.2, yon: 0.98 } };

export const PATIKA = [
  [[-4.5, 9], [-18, 21], [-40, 30], [-62, 43], [-84, 53]],
  [[-2.6, -2], [-8.5, -4.9], [-14, -5.6], [-20, -5.1], [-26, -6.3], [-32.3, -8.7]],
  [[-37, -13], [-48, -34], [-60, -56], [-73, -68]],
  [[-36.5, -6], [-46, 6], [-58, 22], [-70, 38], [-82, 50]],
  [[-90, -76], [-108, -82], [-130, -75], [-148.5, -72], [-157, -78]],
  [[-170, -84], [-192, -72], [-214, -52], [-242, -36]],
  [[-262, -12], [-270, 14], [-262, 40], [-266, 56]],
  [[-252, 78], [-236, 90], [-214, 88]],
  [[-198, 82], [-176, 72], [-160, 65], [-144.5, 64], [-126, 60], [-102, 57]],
  [[-92, 45], [-86, 10], [-84, -26], [-80, -62]],
  [[-182, 12], [-198, 2], [-222, -13], [-242, -25]],
  [[-170, 9], [-160, 1], [-149.5, -4], [-120, 3], [-88, 8]],
  [[-124, 2.2], [-125.4, 4.8]],
];
export const DERE = [[-124, 170], [-131, 118], [-144.5, 70], [-139, 32], [-150, -8], [-143, -46], [-150, -84], [-146, -120], [-160, -170]];
export const KOPRU = [{ x: -144.6, z: 64, yon: Math.PI / 2, boy: 7.6 }, { x: -148.6, z: -72, yon: Math.PI / 2, boy: 7.6 }];

/** Ağaç bitmeyen ek alanlar: [[noktalar], yarıçap] */
export const BOSLUK = [[[[-156.5, -88], [-156.5, -62]], 2.6], [[[-156.5, -64.4], [-156.5, -62]], 4], [[[-34, -9], [-34, -8]], 6.5]];

/** Bir noktanın kırık çizgiye uzaklığı */
export function cizgiUzak(n, x, z) {
  let en = 1e9;
  for (let i = 1; i < n.length; i++) { const ax = n[i - 1][0], az = n[i - 1][1], bx = n[i][0] - ax, bz = n[i][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)); en = Math.min(en, Math.hypot(x - ax - bx * t, z - az - bz * t)); }
  return en;
}
export const patikaUzak = (x, z) => { let en = 1e9; for (const p of PATIKA) en = Math.min(en, cizgiUzak(p, x, z)); return en; };
export const dereUzak = (x, z) => cizgiUzak(DERE, x, z);
/** Derenin o hizadaki x'i: hangi yakada olunduğunu söyler */
export const dereX = (z) => { for (let i = 1; i < DERE.length; i++) { const [ax, az] = DERE[i - 1], [bx, bz] = DERE[i]; if (z >= bz || i === DERE.length - 1) return ax + (bx - ax) * Math.max(0, Math.min(1, (az - z) / (az - bz))); } };
/** Su yüzeyi kuzeyden güneye hafifçe iner */
export const suY = (z) => 0.55 + z * 0.0065;

const tepe = (x, z) => { const u = smoothstep(8, 46, -x); return 0.34 * smoothstep(5.6, 9.5, Math.abs(x)) + u * (fbm2(x * 0.021 + 3, z * 0.021 - 7, 3) * 5.4 + 1.3 + fbm2(x * 0.085, z * 0.085, 2) * 0.9) + 6.8 * Math.exp(-(((x - YER.kule.x) ** 2 + (z - YER.kule.z) ** 2) / 1500)); };
for (const k in YER) YER[k].y = k === 'araba' ? 0 : tepe(YER[k].x, YER[k].z);
YER.degirmen.y = suY(YER.degirmen.z) + 0.95; YER.cukur.y = 0.5; YER.trafo.y = suY(YER.trafo.z) + 0.85;

function ham(x, z) {
  const a = Math.abs(x); if (a < 3.3 && x > -3.3) return 0;
  let y = tepe(x, z) - 0.07 * smoothstep(3.3, 4.1, a) - 0.4 * smoothstep(4, 5, a) * smoothstep(6.3, 5.2, a);
  if (x > 0) y += Math.max(0, x - 7) * 0.75;
  y += (1 - smoothstep(0.7, 2, patikaUzak(x, z))) * -0.07;
  for (const k in YER) { if (k === 'araba') continue; const m = YER[k], d = Math.hypot(x - m.x, z - m.z); if (d < m.r + 11) y = lerp(y, m.y, smoothstep(m.r + 11, m.r - 1, d)); }
  const ds = dereUzak(x, z); if (ds < 26) { const s = suY(z); y = lerp(y, s + 0.85, smoothstep(26, 6, ds) * (1 - 0)); y = lerp(y, s - 0.62, smoothstep(4.6, 2.2, ds)); }
  const k = Math.max(SINIR.x0 + 6 - x, Math.abs(z) - 144, 0); return y + k * k * 0.16;
}
// Hem ağ hem fizik aynı ızgarayı okur
export const IZ = 1.25, NX = Math.round((SINIR.x1 + 14 - SINIR.x0 + 8) / IZ) + 1, NZ = Math.round((SINIR.z1 - SINIR.z0 + 24) / IZ) + 1, X0 = SINIR.x0 - 8, Z0 = SINIR.z0 - 12;
const Y = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) Y[i + j * NX] = ham(X0 + i * IZ, Z0 + j * IZ);
export const izgaraY = (i, j) => Y[clamp(i, 0, NX - 1) + clamp(j, 0, NZ - 1) * NX];
export function zeminY(x, z) {
  if (Math.abs(x) < 3.2) return 0;
  const u = clamp((x - X0) / IZ, 0, NX - 1.001), v = clamp((z - Z0) / IZ, 0, NZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j;
  return lerp(lerp(Y[i + j * NX], Y[i + 1 + j * NX], a), lerp(Y[i + (j + 1) * NX], Y[i + 1 + (j + 1) * NX], a), b);
}
/** En yakın mekânın adı */
export const mekan = (x, z, ek = 6) => { for (const k in YER) if (Math.hypot(x - YER[k].x, z - YER[k].z) < YER[k].r + ek) return k; return null; };
