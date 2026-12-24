// Yiğit'in sürdüğü arabanın ölçüleri ve hazır modelinin okunması. Koordinatlar: x sol(+), y yukarı, z ileri. Birim metre.
// Model, gönderilen Blender dosyasından araclar/araba/ betikleriyle üretilir: camlar açılmış, kabin ile bagaj
// oyulmuştur.
import { BufferGeometry, BufferAttribute } from 'three';

export const KABIN = 0.085; // kabin çerçevesinin yüksekliği: koltuklar, direksiyon, göz ve eller buna göre durur
export const OLCU = {
  onAks: 1.254, arkaAks: -1.795, tekerR: 0.35, tekerX: 0.899,
  farX: 0.78, farY: 0.655, farZ: 2.2, stopX: 0.72, stopY: 0.865, stopZ: -2.76,
  mentese: { y: 1.035, z: -2.12 }, kapi: { x: 0.93, z: 0.6 },
  // ön cam: taban noktası, yukarı yön ve dış normal (z,y); egri: ortadan yana doğru bükülme
  cam: { z: 0.8, y: 1.069, uz: -0.9071, uy: 0.4211, nz: 0.4211, ny: 0.9071, egri: [-0.1575, -0.1503, 0.0676] },
};
/** Ön camın üstünde bir nokta: x yana, v camın dibinden yukarı, t dışarı */
export const camNokta = (x, v, t = 0) => { const c = OLCU.cam, q = x * x, e = t + q * (c.egri[0] + c.egri[1] * q + c.egri[2] * v); return [x, c.y + v * c.uy + e * c.ny, c.z + v * c.uz + e * c.nz]; };

let soz = null;
/** Modeli bir kez okur. az: telefonlar için sadeleştirilmiş sürüm. Dönen: { ad: BufferGeometry } */
export const devriyeYukle = (az = false) => (soz ??= oku(az ? 'devriye-az' : 'devriye').catch((e) => { soz = null; throw e; }));
async function oku(ad) {
  const y = await fetch(new URL(`../../model/${ad}.bin`, import.meta.url)); if (!y.ok) throw new Error(`araba modeli okunamadı (${y.status})`);
  const b = await y.arrayBuffer(), n = new DataView(b).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), O = 8 + n, cikti = {};
  const DIS = /^(govde|kapak|kapi|teker|kaba)$/, kod = (v) => Math.round(Math.sqrt(Math.min(1, v)) * 255); // renk karekökle saklanır: koyu tonlar basamak yapmasın
  const pal = J.mal.map(([, r, g, m, puruz, metal, boya]) => [kod(r), kod(g), kod(m), boya * 255, Math.round(puruz * 255), Math.round(metal * 255)]);
  for (const [k, g] of Object.entries(J.grup)) {
    const q = new Int16Array(b, O + g.p, g.v * 4), s = new Int8Array(b, O + g.n, g.v * 4), P = new Float32Array(g.v * 3), N = new Float32Array(g.v * 3), R = new Uint8Array(g.v * 4), M = new Uint8Array(g.v * 4), dis = DIS.test(k) ? 255 : 0;
    for (let i = 0; i < g.v; i++) { for (let e = 0; e < 3; e++) { P[i * 3 + e] = (q[i * 4 + e] + 32767) * g.ol[e] + g.lo[e]; N[i * 3 + e] = s[i * 4 + e] / 127; } const c = pal[s[i * 4 + 3]]; for (let e = 0; e < 4; e++) R[i * 4 + e] = c[e]; M[i * 4] = c[4]; M[i * 4 + 1] = c[5]; M[i * 4 + 2] = dis; }
    const G = (cikti[k] = new BufferGeometry()); G.setAttribute('position', new BufferAttribute(P, 3)); G.setAttribute('normal', new BufferAttribute(N, 3)); G.setAttribute('aRenk', new BufferAttribute(R, 4, true)); G.setAttribute('aYuzey', new BufferAttribute(M, 4, true)); G.setIndex(new BufferAttribute(g.b === 4 ? new Uint32Array(b, O + g.i, g.t) : new Uint16Array(b, O + g.i, g.t), 1));
  }
  return cikti;
}
