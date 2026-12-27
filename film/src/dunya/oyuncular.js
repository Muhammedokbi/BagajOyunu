// Adam, Bertuğ, kürek, fener ve eller: Theatre değerlerinden poza.
import { Vector3, Group, Matrix4, Quaternion } from 'three';
import { Figur, kurekYap, fenerYap, dugmeEli, direksiyonEli } from './insan.js';
import { SAHNE, zeminY } from './yol.js';
import { cukurDunya, CUKUR_Y, yiginY } from './cukur.js';
import { DIREKSIYON } from './araba.js';
import { clamp, lerp, smoothstep, gurultu3, DEG } from '../yardimci/matematik.js';

// Rota: dünya noktalarından uzunluğa göre okunan yumuşak yol
class Rota {
  constructor(nokta) {
    this.n = []; const N = 40, k = nokta;
    for (let i = 0; i < k.length - 1; i++) { const a = k[Math.max(0, i - 1)], b = k[i], c = k[i + 1], d = k[Math.min(k.length - 1, i + 2)]; for (let j = 0; j < N; j++) { const t = j / N, t2 = t * t, t3 = t2 * t, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); this.n.push([f(0), f(1)]); } }
    this.n.push(k.at(-1)); this.u = [0]; for (let i = 1; i < this.n.length; i++) this.u.push(this.u[i - 1] + Math.hypot(this.n[i][0] - this.n[i - 1][0], this.n[i][1] - this.n[i - 1][1])); this.boy = this.u.at(-1);
  }
  al(m) { m = clamp(m, 0, this.boy - 1e-4); let a = 0, b = this.u.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (this.u[c] <= m) a = c; else b = c; } const t = (m - this.u[a]) / (this.u[b] - this.u[a] || 1), p = this.n[a], q = this.n[b]; return { x: lerp(p[0], q[0], t), z: lerp(p[1], q[1], t), a: Math.atan2(q[0] - p[0], q[1] - p[1]) }; }
}
const D = SAHNE.duris, fx = Math.sin(D.yon), fz = Math.cos(D.yon);
/** Durmuş arabanın yerelinden dünyaya */
export const arabadan = (x, z) => [D.x + Math.cos(D.yon) * x + fx * z, D.z - Math.sin(D.yon) * x + fz * z];
export const ROTALAR = {
  orman: new Rota(SAHNE.rota),
  araba: new Rota([[0.46, 0.04], [0.98, 0.2], [1.36, -0.08], [1.42, -1.2], [1.22, -2.2], [0.62, -2.68], [0.0, -2.68]].map(([x, z]) => arabadan(x, z))),
};

export class Oyuncular {
  constructor(sahne, araba) {
    this.araba = araba; this.adam = new Figur('adam', 'surucu'); this.bertug = new Figur('cin'); this.kurek = kurekYap(); this.fenerNesne = fenerYap();
    this.kokler = new Group(); this.kokler.add(this.adam.kok, this.bertug.kok, this.kurek, this.fenerNesne); sahne.add(this.kokler);
    // radyoya uzanan eller: radyonun yerel uzayında, sol düğmede
    this.eller = {}; for (const t of ['adam', 'cin']) { const e = dugmeEli(t), g = new Group(); g.add(e); g.position.set(-0.083, 0.001, 0.0105); araba.radyo.add(g); g.visible = false; this.eller[t] = { g, e }; }
    // direksiyondaki eller
    this.dEller = new Group(); this.dEller.add(direksiyonEli(0.5, 1), direksiyonEli(Math.PI - 0.36, -1)); araba.direksiyon.add(this.dEller);
    this.v = new Vector3(); this.w = new Vector3(); this.m = new Matrix4(); this.q = new Quaternion();
  }

  #tasi(f, ust) { if (f.kok.parent !== ust) ust.add(f.kok); }
  #oturt(f, t) { // sürücü koltuğu
    this.#tasi(f, this.araba.sasi); f.kok.position.set(0.352, -0.455, -0.17); f.kok.rotation.set(0, 0, 0); f.sifirla(); f.don('kalca', -0.1, 0, 0); f.don('bel', -0.04, 0, 0); f.don('gogus', 0.02, 0, 0);
    for (const y of ['S', 'R']) { f.don('bacak' + y, -1.36, y === 'S' ? 0.12 : -0.12, 0); f.don('diz' + y, 1.02, 0, 0); } void t;
    f.uzan('S', 0.15, DIREKSIYON.y + 0.505, DIREKSIYON.z + 0.1, [1, -0.8, -0.2]); f.uzan('R', -0.13, DIREKSIYON.y + 0.495, DIREKSIYON.z + 0.1, [-1, -0.8, -0.2]);
  }

  /** Dört ayak üstünde koşu (oyundaki duruşun aynısı): gövde yere yakın, dirsek ve dizler dışa açık */
  #dortAyak(f, K, t) {
    const e = K.dort, v = K.mesafe * 3.41, g = K.yuru, dal = Math.sin(v * 2), kal = Math.sin(v), B = f.kemik, tik = Math.floor(t * 7), se = (k) => gurultu3(tik * 0.91 + k * 7.7, k, 3); f.sifirla(); B.kalca.position.y = lerp(B.kalca.position.y, 0.55 + dal * 0.06 * g, e); f.don('kalca', (1.34 + dal * 0.1 * g) * e, kal * 0.2 * g * e, kal * 0.1 * g * e); f.don('bel', -0.1 * dal * g * e, 0, 0); f.don('gogus', (0.06 - dal * 0.12 * g) * e, -kal * 0.14 * g * e, 0); f.don('boyun', -0.86 * e, se(5) * 0.12 * e + K.basY * 0.4 * DEG, 0.1 * e); f.don('bas', -0.66 * e + dal * 0.07 * g, se(4) * 0.34 * e + K.basY * 0.6 * DEG, (0.42 + se(6) * 0.16) * e);
    for (const [y, q] of [['S', 1], ['R', -1]]) { const k = Math.sin(v + (q > 0 ? 0 : 2.5)) * g, a = Math.sin(v + 3.5 + (q > 0 ? 0 : 2.5)) * g; f.don('bacak' + y, (-1.52 + k * 0.62) * e, 0, q * 0.4 * e); f.don('diz' + y, (1.62 - k * 0.5) * e, 0, 0); f.don('ayak' + y, 0.3 * e, 0, 0); f.don('kol' + y, (-1.34 - a * 0.74) * e, 0, q * 0.44 * e); f.don('on' + y, (-0.42 - Math.max(0, a) * 0.75) * e, 0, -q * 0.18 * e); }
  }
  guncelle(d, t, fener) {
    const { adam, bertug, v, w } = this, A = d.adam, K = d.bertug;
    // ---------- adam ----------
    adam.kok.visible = A.acik > 0.5; this.fenerElde = false;
    if (adam.kok.visible) {
      if (A.mod === 'surucu') { this.#oturt(adam, t); adam.don('bas', A.basX * DEG, A.basY * DEG, 0); }
      else {
        this.#tasi(adam, this.kokler); const k = adam.kok; let yon, evre;
        if (A.mod === 'serbest') { k.position.set(A.x, zeminY(A.x, A.z) + A.y, A.z); yon = A.yon * DEG; evre = A.mesafe * 4.4; }
        else { const p = (ROTALAR[A.mod] ?? ROTALAR.orman).al(A.mesafe); k.position.set(p.x, zeminY(p.x, p.z) + A.y, p.z); yon = p.a + A.yon * DEG; evre = A.mesafe * 4.4; }
        k.rotation.set(0, yon, 0, 'YXZ'); adam.sifirla(); adam.yuru(evre, A.yuru, { adim: 0.46 });
        if (A.kos > 0.001) { // panikle koşu: gövde öne atılır, adım açılır, boştaki kol savrulur
          const c = A.kos, ev = A.mesafe * 2.5, s1 = Math.sin(ev), n2 = (a) => gurultu3(t * 7, a, 2); adam.sifirla(); adam.yuru(ev, 1, { adim: lerp(0.46, 0.92, c) }); adam.kemik.kalca.position.y += Math.abs(Math.cos(ev)) * 0.05 * c - 0.05 * c; adam.don('kalca', 0.16 * c, 0, 0); adam.don('gogus', 0.2 * c + n2(1) * 0.05, s1 * 0.2 * c, n2(2) * 0.05); adam.don('kolS', -0.35 * c + s1 * 0.95 * c, 0, 0.22 * c); adam.don('onS', -1.25 * c, 0, 0); for (const [y, i] of [['S', 1], ['R', -1]]) adam.don('diz' + y, 0.35 * c + Math.max(0, -s1 * i) * 0.75 * c, 0, 0);
        }
        const e = A.egil, n = gurultu3(t * 0.9, 2, 5) * 0.02;
        if (e > 0.001) { adam.don('kalca', 0.34 * e, 0, 0); adam.kemik.kalca.position.y -= 0.1 * e; adam.kemik.kalca.position.z -= 0.1 * e; adam.don('bel', 0.24 * e, 0, 0); adam.don('gogus', 0.26 * e + n, 0, 0); adam.don('boyun', 0.12 * e, 0, 0); for (const y of ['S', 'R']) { adam.don('bacak' + y, -0.62 * e, 0, y === 'S' ? 0.05 : -0.05); adam.don('diz' + y, 0.52 * e, 0, 0); adam.don('ayak' + y, -0.22 * e, 0, 0); } }
        adam.don('bas', A.basX * DEG + 0.1 * e, A.basY * DEG, 0);
        if (A.kapak > 0.01) { adam.uzan('S', 0.17, lerp(1.02, 1.62, A.kapak), lerp(0.5, 0.42, A.kapak), [1, -0.6, -0.3]); } // bagaj kapağını kaldıran el
        if (A.fener > 0.01) {
          const b = Math.sin(evre * 2) * 0.012 * A.yuru; adam.uzan('R', -0.23, lerp(0.95, 1.13, A.fener) - 0.30 * e + b, 0.40 + 0.26 * e, [-0.7, -1, -0.1], smoothstep(0, 0.4, A.fener));
          adam.elNokta('R', v, 0, -0.085, 0.045); this.fenerElde = true; this.fenerKok = this.fenerKok || new Vector3(); this.fenerKok.copy(v);
        }
        if (A.yere > 0.001) { // kapaklanma: dizlerinin ve ellerinin üstüne
          const u = A.yere, K2 = adam.kemik; K2.kalca.position.y = lerp(K2.kalca.position.y, 0.46, u); adam.don('kalca', 1.02 * u, 0, 0.05 * u); adam.don('bel', 0.12 * u, 0, 0); adam.don('gogus', 0.05 * u + gurultu3(t * 2.4, 3, 1) * 0.05 * u, 0, 0); adam.don('boyun', -0.55 * u, A.basY * 0.35 * DEG, 0); adam.don('bas', -0.35 * u + A.basX * DEG, A.basY * 0.65 * DEG, 0); for (const [y, i] of [['S', 1], ['R', -1]]) { adam.don('bacak' + y, -1.02 * u, 0, i * 0.1 * u); adam.don('diz' + y, 1.55 * u, 0, 0); adam.don('ayak' + y, 0.7 * u, 0, 0); }
          adam.uzan('S', 0.26, 0.09, 0.58, [1, 0.3, -0.5], u); adam.uzan('R', -0.24, 0.17, 0.66, [-1, 0.3, -0.5], u); adam.kok.updateMatrixWorld(true); adam.elNokta('R', v, 0, -0.085, 0.045); this.fenerElde = A.fener > 0.01; (this.fenerKok ??= new Vector3()).copy(v);
        }
        if (A.dus > 0.001) { // çukura devrilme
          const u = A.dus, ax = Math.cos(yon), az = -Math.sin(yon); this.q.setFromAxisAngle(w.set(ax, 0, az), u * 1.75); k.quaternion.premultiply(this.q); k.position.y -= u * u * 1.15; k.position.x += Math.sin(yon) * u * 0.55; k.position.z += Math.cos(yon) * u * 0.55; adam.don('bas', 0.5 * u, 0.4 * u, 0.3 * u); adam.don('kolS', -1.2 * u, 0, 0.5 * u); adam.don('kolR', -1.5 * u, 0, -0.4 * u);
        }
      }
    }
    // ---------- Bertuğ ----------
    bertug.kok.visible = K.acik > 0.5; let kurekElde = false;
    if (bertug.kok.visible) {
      if (K.mod === 'surucu') { this.#oturt(bertug, t); bertug.don('bas', K.basX * DEG, K.basY * 0.6 * DEG, K.basZ * DEG); bertug.don('boyun', K.basX * 0.3 * DEG, K.basY * 0.4 * DEG, 0); }
      else {
        this.#tasi(bertug, this.kokler); const k = bertug.kok; let yon, evre;
        if (K.mod === 'takip') { const p = ROTALAR.orman.al(K.mesafe); k.position.set(p.x, zeminY(p.x, p.z) + K.y, p.z); yon = p.a + K.yon * DEG; evre = K.mesafe * 4.9; }
        else { k.position.set(K.x, zeminY(K.x, K.z) + K.y, K.z); yon = K.yon * DEG; evre = K.mesafe * 4.9; }
        k.rotation.set(0, yon, 0); bertug.sifirla(); bertug.yuru(evre, K.yuru, { adim: 0.3, sendele: 1 });
        const tr = K.titreme, n = (a) => gurultu3(t * 13, a, 3) * tr; if (K.dort > 0.02) { this.#dortAyak(bertug, K, t); } else if (K.yuru < 0.5) { bertug.don('kolS', 0.03, 0, 0.05); bertug.don('kolR', 0.03, 0, -0.05); bertug.don('onS', -0.16, 0, 0); bertug.don('onR', -0.12, 0, 0); }
        if (K.dort <= 0.02) { const e = K.egil; bertug.don('gogus', 0.05 + 0.32 * e + n(1) * 0.05, 0, n(2) * 0.05); bertug.don('bel', 0.22 * e, 0, 0); bertug.don('boyun', K.basX * 0.35 * DEG, 0, K.basZ * 0.4 * DEG); bertug.don('bas', K.basX * 0.65 * DEG + n(3) * 0.12, K.basY * DEG, K.basZ * 0.6 * DEG + n(4) * 0.14); }
        if (K.kol === 'kurek') { // iki elle kaldırılan kürek: 0 aşağıda, 1 tepede, 2 indi
          const u = clamp(K.kaldir, 0, 1), s = clamp(K.kaldir - 1, 0, 1), gy = lerp(lerp(0.98, 1.80, u), 1.16, s), gz = lerp(lerp(0.3, 0.12, u), 0.62, s);
          const yn = new Vector3(0, -0.9, 0.45).lerp(w.set(0.5, 0.92, -0.05), u).lerp(w.set(-0.3, -0.3, 0.95), s * s).normalize(); // sapın baktığı yön
          bertug.don('gogus', lerp(lerp(0.05, -0.16, u), 0.42, s), 0, 0); bertug.don('bel', lerp(0, 0.26, s), 0, 0);
          const gx = lerp(0, -0.17, u) * (1 - s); bertug.uzan('R', gx - 0.02, gy - 0.05, gz, [-1, -0.2, 0.3]); bertug.uzan('S', gx + yn.x * 0.36 + 0.02, gy + yn.y * 0.36 - 0.05, gz + yn.z * 0.36, [1, -0.2, 0.3]);
          this.#tasi({ kok: this.kurek }, bertug.kok); this.kurek.position.set(gx, gy, gz).addScaledVector(yn, 0.18); this.kurek.quaternion.setFromUnitVectors(w.set(0, -1, 0), yn); kurekElde = true;
        } else if (K.kol === 'kapak') { // 0: kol yanda, 1: kapağın kenarında, 2: kapatıyor
          const u = clamp(K.kaldir, 0, 1), s = clamp(K.kaldir - 1, 0, 1); bertug.uzan('R', lerp(-0.2, -0.44, u), lerp(lerp(0.86, 1.66, u), 1.0, s), lerp(lerp(0.12, 0.36, u), 0.5, s), [-1, -0.5, -0.2], smoothstep(0, 0.5, u)); }
      }
    }
    // ---------- kürek ----------
    if (!kurekElde) { this.#tasi({ kok: this.kurek }, this.kokler); const [x, z] = cukurDunya(0.32, 1.66); this.kurek.position.set(x, yiginY(0.32, 1.66) + 0.3, z); this.kurek.rotation.set(0.2, 0.5, -0.16); this.kurek.visible = d.kurek.yiginda > 0.5; } else this.kurek.visible = true;
    // ---------- eller ----------
    const E = d.el; for (const ad of ['adam', 'cin']) {
      const { g } = this.eller[ad]; g.visible = E.tur === ad && E.yaklas > 0.002; if (!g.visible) continue; const y = E.yaklas, u = 1 - y;
      g.position.set(-0.083 - u * 0.17, 0.001 - u * 0.075 + Math.sin(y * Math.PI) * 0.008, 0.0105 + u * 0.13); g.rotation.set(u * 0.25 + gurultu3(t * 2.2, 5, 1) * 0.012, -u * 0.3, 0.30 - E.cevir * 0.95 + gurultu3(t * 1.7, 6, 1) * 0.012);
      if (ad === 'cin') g.rotation.z += gurultu3(t * 9, 2, 1) * 0.02 * E.titreme;
    }
    this.dEller.visible = E.direksiyon > 0.5;
    // ---------- fener nesnesi ----------
    const f = this.fenerNesne; f.visible = this.fenerElde || fener.mod === 'serbest' && fener.guc > 0.001 && fener.nesne > 0.5; f.userData.cam.emissiveIntensity = Math.min(9, fener.guc * 40);
  }
}
export { CUKUR_Y };
