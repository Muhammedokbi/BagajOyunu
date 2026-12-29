// Beşinci bölüm: O, bedeni çukura geri sürükler. Yol, yerdeki iz ve O'nun sürükleyen duruşu.
import { Mesh, BufferGeometry, BufferAttribute, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, RepeatWrapping } from 'three';
import { zeminY } from './harita.js';
import { clamp, rastgele } from '../yardimci/matematik.js';

/** Atölyeden taş ağza inen patika (yük gelirken yürünen yolun tersi) */
const PATIKA_GERI = [[-241.6, -24.8], [-222, -13], [-198, 2], [-184, 10.6]], ARA = 0.4, EN = 0.31, COK = 260;
const yerY = (x, z) => zeminY(x, z) + 0.03, yumusat = (p) => { const s = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; s.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); } s.push(p[p.length - 1]); return s; };

function izDokusu() { // ezilmiş yaprak ve çamurda iki topuk oluğu
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'), r = rastgele(77); g.filter = 'blur(3px)';
  for (let y = -20; y < 532; y += 7) { g.fillStyle = `rgba(16,11,7,${0.26 + r() * 0.16})`; g.beginPath(); g.ellipse(64 + (r() - 0.5) * 10, y, 34 + r() * 11, 10, 0, 0, 7); g.fill(); }
  for (const x of [46, 82]) for (let y = -10; y < 522; y += 5) { g.fillStyle = `rgba(5,4,3,${0.5 + r() * 0.35})`; g.beginPath(); g.ellipse(x + (r() - 0.5) * 5, y, 5.5 + r() * 3, 6, 0, 0, 7); g.fill(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapT = RepeatWrapping; t.anisotropy = 8; return t;
}

export class SurukYolu {
  constructor(sahne) {
    this.g = new BufferGeometry(); this.konum = new Float32Array((COK + 1) * 6); const uv = new Float32Array((COK + 1) * 4), nor = new Float32Array((COK + 1) * 6), idx = [];
    for (let i = 0; i <= COK; i++) { uv.set([0, i * ARA / 1.7, 1, i * ARA / 1.7], i * 4); nor.set([0, 1, 0, 0, 1, 0], i * 6); if (i < COK) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    this.g.setAttribute('position', new BufferAttribute(this.konum, 3)); this.g.setAttribute('normal', new BufferAttribute(nor, 3)); this.g.setAttribute('uv', new BufferAttribute(uv, 2)); this.g.setIndex(idx);
    this.iz = new Mesh(this.g, new MeshStandardMaterial({ map: izDokusu(), transparent: true, roughness: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, envMapIntensity: 1.2 })); this.iz.frustumCulled = false; this.iz.receiveShadow = true; this.iz.visible = false; sahne.add(this.iz); this.n = [[0, 0]]; this.boy = 0;
  }
  /** Bedenin bırakıldığı yerden başlayan yolu ve izi kurar */
  kur(x, z) {
    let p = [[x, z], ...PATIKA_GERI]; for (let i = 0; i < 3; i++) p = yumusat(p); const n = [p[0]]; let kal = ARA; for (let i = 1; i < p.length; i++) { let [ax, az] = p[i - 1]; const [bx, bz] = p[i]; let l = Math.hypot(bx - ax, bz - az); while (l >= kal && n.length <= COK) { const t = kal / l; ax += (bx - ax) * t; az += (bz - az) * t; n.push([ax, az]); l -= kal; kal = ARA; } kal -= l; }
    this.n = n; this.boy = (n.length - 1) * ARA; n.forEach(([a, b], i) => { const [cx, cz] = n[Math.min(n.length - 1, i + 1)], [dx, dz] = n[Math.max(0, i - 1)], l = Math.hypot(cx - dx, cz - dz) || 1, sx = (cz - dz) / l * EN, sz = -(cx - dx) / l * EN; this.konum.set([a + sx, yerY(a + sx, b + sz), b + sz, a - sx, yerY(a - sx, b - sz), b - sz], i * 6); }); this.g.attributes.position.needsUpdate = true; this.ayar(0);
  }
  /** Yolun s. metresi: [x, z, yön] */
  yer(s) { const n = this.n, u = clamp(s / ARA, 0, n.length - 1.001), i = Math.floor(u), t = u - i, [ax, az] = n[i], [bx, bz] = n[i + 1] || n[i], [cx, cz] = n[Math.min(n.length - 1, i + 6)], [dx, dz] = n[Math.max(0, i - 5)]; return [ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(cx - dx, cz - dz)]; }
  /** İzin kaç metresi görünsün */
  ayar(s) { const k = Math.max(0, Math.min(this.n.length - 1, Math.floor(s / ARA))); this.g.setDrawRange(0, k * 6); this.iz.visible = k > 0; }
}

/** Bedene bakarak geri geri yürüyen duruş. `k.bak` 0-1: ışıkta başını kaldırışı */
export const surukDurus = (k) => (f, t) => {
  f.sifirla(); f.yuru(-k.evre, k.hiz > 0.05 ? 0.55 : 0, { adim: 0.3, sendele: 1.1 }); const b = k.bak || 0, s = Math.sin(k.evre) * 0.05; f.don('kalca', 0.16, s, 0); f.don('bel', 0.42 - b * 0.12, s, 0); f.don('gogus', 0.52 - b * 0.22, 0, s); f.don('boyun', 0.22 - b * 0.55, 0, 0.12); f.don('bas', 0.3 - b * 0.85 + Math.sin(t * 27) * 0.05 * b, Math.sin(t * 19) * 0.08 * b, 0.22 + b * 0.3);
  f.uzan('S', 0.17, 0.66 + s, 0.66, [1, -0.3, -0.5], 1); f.uzan('R', -0.17, 0.66 - s, 0.66, [-1, -0.3, -0.5], 1);
};
