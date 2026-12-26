// Yolun omurgası. Her şey (s: yol boyunca metre, d: orta çizgiden sağa metre) ile yerleşir.
// Hikâyenin geçtiği yer s = 0; orada yol dümdüz ve dünya eksenleriyle hizalı: x = -d, z = s.
import { clamp, lerp, smoothstep, fbm2, gurultu2 } from '../yardimci/matematik.js';

export const YOL = { bas: -640, son: 170, yari: 3.3, adim: 0.5 };
export const SAHNE = {
  duris: { x: -0.35, z: 0.2, yon: 0.98 },     // arabanın savrulup durduğu yer
  cukur: { x: -34, z: -9, yon: 1.45, en: 1.46, boy: 2.5, derin: 1.36 }, // yon: uzun eksenin yönü
  // adamın ormandaki rotası (dünya x,z)
  rota: [[-2.6, -2.0], [-4.6, -3.4], [-8.5, -4.9], [-14, -5.6], [-20, -5.1], [-26, -6.3], [-30.0, -7.8], [-32.3, -8.72]],
};

const n = Math.round((YOL.son - YOL.bas) / YOL.adim) + 1;
const X = new Float32Array(n), Z = new Float32Array(n), A = new Float32Array(n);
const kivrim = (s) => {
  const g = smoothstep(-100, -165, s), i = smoothstep(62, 105, s);
  return g * (0.0088 * Math.sin((s * Math.PI * 2) / 247 + 0.6) + 0.0036 * Math.sin((s * Math.PI * 2) / 118 + 2.1)) + i * 0.0085;
};
{
  const sifir = Math.round(-YOL.bas / YOL.adim);
  for (const yon of [1, -1]) {
    let x = 0, z = 0, a = 0;
    for (let i = sifir; i >= 0 && i < n; i += yon) {
      X[i] = x; Z[i] = z; A[i] = a;
      const s = YOL.bas + i * YOL.adim, k = kivrim(s + (yon * YOL.adim) / 2) * YOL.adim * yon;
      const m = a + k / 2; x += Math.sin(m) * YOL.adim * yon; z += Math.cos(m) * YOL.adim * yon; a += k;
    }
  }
}

/** s noktasındaki merkez ve yön */
export function yolNokta(s, hedef = {}) {
  const f = clamp((s - YOL.bas) / YOL.adim, 0, n - 1.001), i = Math.floor(f), t = f - i;
  hedef.x = lerp(X[i], X[i + 1], t); hedef.z = lerp(Z[i], Z[i + 1], t); hedef.a = lerp(A[i], A[i + 1], t);
  return hedef;
}
const _p = {};
/** (s,d) -> dünya {x,z,a} */
export function dunyaya(s, d, hedef = {}) {
  yolNokta(s, _p);
  hedef.x = _p.x - Math.cos(_p.a) * d; hedef.z = _p.z + Math.sin(_p.a) * d; hedef.a = _p.a;
  return hedef;
}

const cukurUzak = (x, z) => Math.hypot(x - SAHNE.cukur.x, z - SAHNE.cukur.z);
/** Rotaya en yakın mesafe */
export function rotaUzak(x, z) {
  let en = 1e9; const r = SAHNE.rota;
  for (let i = 1; i < r.length; i++) {
    const ax = r[i - 1][0], az = r[i - 1][1], bx = r[i][0] - ax, bz = r[i][1] - az;
    const t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz));
    en = Math.min(en, Math.hypot(x - ax - bx * t, z - az - bz * t));
  }
  return en;
}

const _d = {};
/** Arazi yüksekliği */
export function yukseklik(s, d) {
  const a = Math.abs(d);
  if (a < 3.3) return 0;
  dunyaya(s, d, _d);
  const { x, z } = _d;
  let y = -0.07 * smoothstep(3.3, 4.1, a);
  y -= 0.4 * smoothstep(4.0, 5.0, a) * smoothstep(6.3, 5.2, a);
  const orman = smoothstep(5.6, 9.5, a);
  y += orman * 0.34;
  let p = fbm2(x * 0.06 + 3, z * 0.06 - 7, 3) * 1.9 + fbm2(x * 0.45, z * 0.45, 2) * 0.2;
  let egim = d < 0 ? Math.max(0, a - 9) * 0.085 : Math.max(0, a - 12) * 0.012;
  if (s > -45 && s < 35 && d > 0) { // hikâye alanını sakinleştir
    const c = smoothstep(9, 4, cukurUzak(x, z)), r = smoothstep(4, 1.2, rotaUzak(x, z)) * 0.65;
    p *= 1 - Math.max(c * 0.97, r);
  }
  return y + smoothstep(7, 15, a) * p + egim;
}
/** Hikâye alanında dünya koordinatından zemin yüksekliği (yolun düz kısmı) */
export const zeminY = (x, z) => yukseklik(z, -x);

export { gurultu2 };
