// Açıklıktaki çukur, toprak yığını, ayak izleri ve bagajdan geriye kalanlar.
import { BufferGeometry, BufferAttribute, Mesh, Group, MeshStandardMaterial, TubeGeometry, CatmullRomCurve3, Vector3, PlaneGeometry, CanvasTexture, SRGBColorSpace, DoubleSide, IcosahedronGeometry } from 'three';
import { SAHNE, zeminY } from '../oyun/harita.js';
import { zeminMalzemesi } from './zemin.js';
import { agUret, smin, smax, elips, kapsul } from '../yardimci/sdf.js';
import { rastgele, fbm2, gurultu3, lerp, smoothstep, TAU, clamp } from '../yardimci/matematik.js';

const C = SAHNE.cukur, ex = Math.sin(C.yon), ez = Math.cos(C.yon); // uzun eksen
/** Çukur yerel (u: uzun eksen, v: kısa eksen) -> dünya */
export const cukurDunya = (u, v) => [C.x + ex * u + ez * v, C.z + ez * u - ex * v];
export const CUKUR_Y = zeminY(C.x, C.z);

const yigin = (u, v) => { // kazılan toprak, uzun kenarın yanında
  const a = Math.hypot((u + 0.05) / 1.35, (v - 1.72) / 0.66); return Math.max(0, 0.62 * Math.exp(-a * a * 1.5) + (a < 1.6 ? 0.09 * fbm2(u * 4, v * 4, 3) * smoothstep(1.6, 0.6, a) : 0));
};
const agiz = (t) => { // köşeleri yuvarlak dikdörtgen kenar
  const a = t * TAU, c = Math.cos(a), s = Math.sin(a), n = 5.5, k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n), g = 1 + 0.045 * gurultu3(c * 3, s * 3, 1);
  return [(C.boy / 2) * c * k * g, (C.en / 2) * s * k * g];
};

export function cukurKur(zeminDoku) {
  const kok = new Group(), N = 168, halka = [];
  // dıştan içe: arazi > ağız > duvar > taban
  for (let i = 0; i <= 22; i++) halka.push(['ust', 1 - i / 22]);
  for (let i = 1; i <= 26; i++) halka.push(['duvar', i / 26]);
  for (let i = 1; i <= 6; i++) halka.push(['taban', 1 - i / 6]);
  const P = [], I = [];
  halka.forEach(([tur, k], j) => {
    for (let i = 0; i <= N; i++) {
      const t = i / N, [au, av] = agiz(t), a = t * TAU; let u, v, y;
      if (tur === 'ust') { const e = k * k * 0.75 + k * 0.25; u = lerp(au, Math.cos(a) * 3.8, e); v = lerp(av, Math.sin(a) * 3.8, e); const [x, z] = cukurDunya(u, v); y = zeminY(x, z) + yigin(u, v) - 0.05 * smoothstep(3.25, 3.7, Math.hypot(u, v)) - 0.035 * smoothstep(0.12, 0, e) + 0.03 * smoothstep(0.35, 0.1, e) * fbm2(u * 5, v * 5, 2); }
      else if (tur === 'duvar') { const n = gurultu3(Math.cos(a) * 5, k * 5, Math.sin(a) * 5) * 0.05 + gurultu3(Math.cos(a) * 15, k * 13, Math.sin(a) * 15) * 0.024, d = 1 - 0.07 * k + n * smoothstep(0, 0.15, k); u = au * d; v = av * (d + n * 0.7); y = CUKUR_Y - 0.035 - k * C.derin; }
      else { u = au * 0.93 * k; v = av * 0.93 * k; y = CUKUR_Y - 0.035 - C.derin + 0.04 * gurultu3(u * 6, 1, v * 6); }
      const [x, z] = cukurDunya(u, v); P.push(x, y, z);
      if (j && i) { const b = (j - 1) * (N + 1) + i - 1, e = j * (N + 1) + i - 1; I.push(b, b + 1, e, b + 1, e + 1, e); }
    }
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals();
  if (g.attributes.normal.getY(5) < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); }
  const m = new Mesh(g, zeminMalzemesi(zeminDoku, { camurlu: [C.x, C.z] })); m.receiveShadow = true; m.castShadow = true; m.material.side = DoubleSide; kok.add(m);

  // duvardan sarkan kökler
  const r = rastgele(6), kokM = new MeshStandardMaterial({ color: 0x3b2c1f, roughness: 0.8 });
  for (let i = 0; i < 26; i++) {
    const t = r(), [au, av] = agiz(t), k = 0.06 + r() * 0.55, y0 = CUKUR_Y - k * C.derin, p = []; let u = au * 1.02, v = av * 1.02, y = y0; const l = 0.12 + r() * 0.34;
    for (let j = 0; j < 6; j++) { const [x, z] = cukurDunya(u, v); p.push(new Vector3(x, y, z)); u -= au * 0.05 * (0.5 + r()); v -= av * 0.11 * (0.5 + r()) ; u += (r() - 0.5) * 0.07; y -= l / 6 * (0.3 + r() * 1.3) * (j ? 1 : 0.2); }
    const e = new Mesh(new TubeGeometry(new CatmullRomCurve3(p), 14, 0.0028 + r() * 0.006, 5), kokM); e.castShadow = true; kok.add(e);
  }
  // yığındaki taşlar
  const tas = new MeshStandardMaterial({ color: 0x57524b, roughness: 0.7 });
  for (let i = 0; i < 26; i++) { const u = (r() - 0.5) * 2.6, v = 0.95 + r() * 1.6, [x, z] = cukurDunya(u, v), s = 0.02 + r() * r() * 0.075, e = new Mesh(new IcosahedronGeometry(s, 1), tas); e.scale.set(1, 0.6 + r() * 0.4, 0.8 + r() * 0.5); e.rotation.set(r() * 6, r() * 6, r() * 6); e.position.set(x, zeminY(x, z) + yigin(u, v) + s * 0.25, z); e.castShadow = e.receiveShadow = true; kok.add(e); }
  return kok;
}
export const yiginY = (u, v) => { const [x, z] = cukurDunya(u, v); return zeminY(x, z) + yigin(u, v); };

/** Çıplak ayak izleri: bagajın arkasından ormana */
export function izleriKur() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.translate(64, 128); g.filter = 'blur(2.2px)';
  const lek = (renk, s) => { g.fillStyle = renk; g.beginPath(); g.moveTo(-15 * s, -58 * s); g.bezierCurveTo(-38 * s, -50 * s, -34 * s, 0, -20 * s, 32 * s); g.bezierCurveTo(-30 * s, 70 * s, -22 * s, 96 * s, 2 * s, 96 * s); g.bezierCurveTo(26 * s, 96 * s, 27 * s, 66 * s, 19 * s, 34 * s); g.bezierCurveTo(16 * s, 6, 38 * s, -20 * s, 32 * s, -48 * s); g.bezierCurveTo(24 * s, -66 * s, 0, -66 * s, -15 * s, -58 * s); g.fill();
    for (const [x, y, q] of [[-25, -82, 12.5], [-7, -92, 9], [7, -90, 8], [19, -83, 7.4], [29, -73, 6.4]]) { g.beginPath(); g.ellipse(x * s, y * s, q * s, q * 1.18 * s, 0, 0, TAU); g.fill(); } };
  lek('rgba(120,92,66,.55)', 1.1); lek('rgba(12,8,6,.96)', 0.96);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  const m = new MeshStandardMaterial({ map: t, transparent: true, roughness: 0.16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, envMapIntensity: 1.6 });
  const kok = new Group(), geo = new PlaneGeometry(0.155, 0.31), R = [[-2.6, -2.0], [-4.6, -3.4], [-8.5, -4.9], [-14, -5.6], [-20, -5.1], [-26, -6.3], [-30.0, -7.8], [-32.3, -8.72]]; let top = 0; const nokta = [];
  for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], l = Math.hypot(bx - ax, bz - az); for (let u = top; u < l; u += 0.57) nokta.push([lerp(ax, bx, u / l), lerp(az, bz, u / l), Math.atan2(bx - ax, bz - az)]); top = (top + Math.ceil((l - top) / 0.57) * 0.57) - l; }
  nokta.slice(0, 26).forEach(([x, z, a], i) => {
    const s = i % 2 ? 1 : -1, px = x + Math.cos(a) * 0.105 * s, pz = z - Math.sin(a) * 0.105 * s, e = new Mesh(geo, m), d = 0.12;
    const n = new Vector3(zeminY(px - d, pz) - zeminY(px + d, pz), 2 * d, zeminY(px, pz - d) - zeminY(px, pz + d)).normalize(), ile = new Vector3(Math.sin(a), 0, Math.cos(a)), sag = new Vector3().crossVectors(n, ile).normalize(); ile.crossVectors(sag, n);
    e.matrix.makeBasis(sag.multiplyScalar(s), ile, n); e.matrix.setPosition(px, zeminY(px, pz) + 0.012, pz); e.matrixAutoUpdate = false; e.receiveShadow = true; kok.add(e);
    if (s < 0) e.matrix.scale(new Vector3(1, 1, 1));
  });
  m.side = DoubleSide; return kok;
}

/** Bagajda kalanlar: kesilmiş ip, battaniye, tek kundura. Araba koordinatında. */
export function bagajEsyasi() {
  const g = new Group(), r = rastgele(12);
  const bg = new PlaneGeometry(1.02, 0.66, 56, 38); bg.rotateX(-Math.PI / 2); const p = bg.attributes.position, renk = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), k = 0.085 * Math.max(0, gurultu3(x * 3.2 + 2, 4, z * 4.5)) + 0.04 * Math.abs(gurultu3(x * 8 + z * 5, 2, z * 9)) + 0.013 * gurultu3(x * 24, 1, z * 24);
    p.setXYZ(i, x * (0.94 + 0.05 * gurultu3(z * 4, 3, 1)), k, z * (0.95 + 0.07 * gurultu3(x * 3, 8, 1)));
    const ek = Math.abs(((x * 5.2 + 50) % 1) - 0.5) < 0.09 || Math.abs(((z * 5.2 + 50) % 1) - 0.5) < 0.09, ka = ((x * 5.2 + 50) % 1 < 0.5) !== ((z * 5.2 + 50) % 1 < 0.5), l = smoothstep(0.2, 0.06, Math.hypot(x + 0.16, z * 1.2 - 0.03) + gurultu3(x * 12, 1, z * 12) * 0.05), q = ek ? [0.18, 0.15, 0.10] : ka ? [0.075, 0.030, 0.024] : [0.045, 0.038, 0.032];
    renk.set([lerp(q[0], 0.036, l), lerp(q[1], 0.003, l), lerp(q[2], 0.003, l)], i * 3);
  }
  bg.setAttribute('color', new BufferAttribute(renk, 3)); bg.computeVertexNormals();
  const b = new Mesh(bg, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide })); b.position.set(-0.04, 0.385, -1.58); b.rotation.y = 0.12; g.add(b);
  const ipM = new MeshStandardMaterial({ color: 0x9c8458, roughness: 0.9 });
  const halat = (basla, tur, R, x0, z0, uz) => { const n = []; for (let i = 0; i <= tur * 14; i++) { const a = basla + (i / 14) * TAU, q = R * (1 + 0.16 * Math.sin(a * 1.7)) * (1 - 0.1 * (i / (tur * 14))); n.push(new Vector3(x0 + Math.cos(a) * q * 1.3, 0.455 + i * 0.0006 + 0.02 * gurultu3(a, 1, 2), z0 + Math.sin(a) * q)); } const s = n.at(-1); for (let i = 1; i < 6; i++) n.push(new Vector3(s.x + uz * i * 0.045, 0.452 + 0.012 * Math.sin(i), s.z - 0.03 * i + 0.012 * Math.sin(i * 2))); return new Mesh(new TubeGeometry(new CatmullRomCurve3(n), n.length * 5, 0.0082, 7), ipM); };
  g.add(halat(0.4, 2.4, 0.105, 0.2, -1.68, 1), halat(2, 1.3, 0.075, -0.27, -1.74, -1));
  for (let i = 0; i < 9; i++) { const s = new Vector3(0.2 + 0.32 + r() * 0.06, 0.45, -1.8 - r() * 0.04); const t = new Mesh(new TubeGeometry(new CatmullRomCurve3([s, s.clone().add(new Vector3(0.02 + r() * 0.03, r() * 0.014, (r() - 0.5) * 0.045))]), 3, 0.0013, 4), ipM); g.add(t); }
  // tek erkek kundurası: çamurlu, bağcığı çözük
  const taban = (x, z) => { const h = clamp((z + 0.1) / 0.2); return Math.hypot(x, z + 0.1 - 0.2 * h) - lerp(0.0385, 0.0425, h) + 0.007 * smoothstep(0.02, -0.05, Math.abs(z + 0.02)); };
  const ay = agUret((x, y, z) => { let d = smin(kapsul(x, y, z, 0, 0.046, -0.098, 0, 0.042, 0.02, 0.0365, 0.039), kapsul(x, y, z, 0, 0.036, 0.02, 0, 0.0315, 0.1, 0.0405, 0.0345), 0.02); d = smin(d, elips(x, y - 0.082, z + 0.074, 0.035, 0.04, 0.056), 0.022); d = smax(d, y - 0.112 - z * 0.05, 0.006); d = smax(d, -elips(x, y - 0.118, z + 0.076, 0.0265, 0.066, 0.045), 0.005);
    for (let i = 0; i < 4; i++) d = smin(d, kapsul(x, y, z, -0.019, 0.1 - i * 0.011, -0.022 + i * 0.017, 0.019, 0.1 - i * 0.011 - 0.002, -0.017 + i * 0.017, 0.0026), 0.002); d = smin(d, kapsul(x, y, z, 0.012, 0.1, -0.02, 0.046, 0.052, 0.006, 0.0022), 0.002); return Math.min(smax(d, -y + 0.004, 0.004), smax(taban(x, z) - 0.004, Math.abs(y - 0.008) - 0.0085, 0.004), smax(Math.max(taban(x, z) - 0.002, z + 0.052), Math.abs(y - 0.004) - 0.0125, 0.003)); }, [-0.062, -0.012, -0.155], [0.062, 0.128, 0.155], 0.0042, { renk: (x, y, z) => { const n = clamp(gurultu3(x * 38, y * 38, z * 38) * 0.75 + smoothstep(0.05, 0.0, y) * 0.55), alt = y < 0.017 ? 0.45 : 1, bag = Math.abs(x) < 0.02 && z > -0.03 && z < 0.036 && y > 0.05 ? 1 : 0; return [lerp(0.058 * alt, 0.078, n) + bag * 0.05, lerp(0.031 * alt, 0.054, n) + bag * 0.042, lerp(0.017 * alt, 0.034, n) + bag * 0.03]; } });
  const a = new Mesh(ay, new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })); a.position.set(0.02, 0.455, -1.49); a.rotation.set(0.05, 2.2, 0.26); g.add(a);
  g.children.forEach((o) => { o.castShadow = true; o.receiveShadow = true; }); return g;
}
