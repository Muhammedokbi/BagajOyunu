// Sürüş yolu: 48 metrelik parçalar tohumdan sıralanır. On kalıbın arazisi ve ormanı bir kez üretilir, yol boyunca yeniden kullanılır.
// (s: yol boyunca metre, d: orta çizgiden sağa metre). Yön +z iken sağ taraf -x'tir.
import { BufferGeometry, BufferAttribute, InstancedMesh, Mesh, Group, Matrix4, Quaternion, Euler, Vector3, Color, BoxGeometry, PlaneGeometry, MeshStandardMaterial } from 'three';
import { clamp, lerp, smoothstep, fbm2, rastgele, TAU } from '../yardimci/matematik.js';
import { agacCesitleri, bitkiCesitleri } from '../dunya/orman.js';
import { KATMAN } from '../efekt/ortak.js';

export const BOY = 48, SON = 3044, SUSMA = 1800; // m: arabanın durduğu yer, motorun sustuğu yer
const AD = 0.5, N = BOY / AD, GORUS = [-1, 3];
const KALIP = [{}, {}, { k: 0.0095 }, { k: -0.0095 }, { k: 0.0155 }, { k: -0.0155 }, { s: 0.012 }, { s: -0.012 }, { k: 0.0055 }, { k: -0.0055 }];
const viraj = (q, u) => (q.k || 0) * Math.sin(Math.PI * u) ** 2 + (q.s || 0) * Math.sin(TAU * u);

export class Yol {
  constructor(tohum = 61) {
    this.kalip = KALIP.map((q, i) => { const X = new Float64Array(N + 1), Z = new Float64Array(N + 1), A = new Float64Array(N + 1); for (let j = 1; j <= N; j++) { const e = viraj(q, (j - 0.5) / N) * AD, m = A[j - 1] + e / 2; X[j] = X[j - 1] + Math.sin(m) * AD; Z[j] = Z[j - 1] + Math.cos(m) * AD; A[j] = A[j - 1] + e; } return { ...q, i, X, Z, A, ofs: i * 17.3 + 4 }; });
    const r = rastgele(tohum); this.dizi = []; let x = 0, z = 0, a = 0, son = -1;
    for (let i = 0; i * BOY < SON + 6 * BOY; i++) {
      const s = i * BOY, duz = i < 2 || s > SON - 300 || (s > SUSMA - 70 && s < SUSMA + 140); let t = i % 2;
      if (!duz) for (let d = 0; d < 40; d++) { t = Math.floor(r() * KALIP.length); const k = KALIP[t].k || 0; if (t !== son && !(a > 0.8 && k > 0) && !(a < -0.8 && k < 0) && !(t < 2 && r() < 0.65)) break; }
      const k = this.kalip[t]; this.dizi.push({ t, x, z, a }); const c = Math.cos(a), q = Math.sin(a); x += k.X[N] * c + k.Z[N] * q; z += -k.X[N] * q + k.Z[N] * c; a += k.A[N]; son = t;
    }
  }
  /** Yerel (kalıp içi) nokta */
  yerel(k, s, d, h = {}) { const f = clamp(s / AD, 0, N - 1e-6), i = Math.floor(f), t = f - i, a = lerp(k.A[i], k.A[i + 1], t); h.x = lerp(k.X[i], k.X[i + 1], t) - Math.cos(a) * d; h.z = lerp(k.Z[i], k.Z[i + 1], t) + Math.sin(a) * d; h.a = a; return h; }
  /** (s,d) -> dünya {x,z,a} */
  nokta(s, d = 0, h = {}) { const i = clamp(Math.floor(s / BOY), 0, this.dizi.length - 1), p = this.dizi[i]; this.yerel(this.kalip[p.t], s - i * BOY, d, h); const c = Math.cos(p.a), q = Math.sin(p.a), { x, z } = h; h.x = p.x + x * c + z * q; h.z = p.z - x * q + z * c; h.a += p.a; return h; }
  viraj(s) { const i = clamp(Math.floor(s / BOY), 0, this.dizi.length - 1); return viraj(this.kalip[this.dizi[i].t], (s - i * BOY) / BOY); }
}
/** Arazi: yol düz, hendek, solda yamaç, sağda hafif eğim. Parça uçlarında gürültü söner ki parçalar birleşsin */
export function yukseklik(k, s, d, x, z) {
  const a = Math.abs(d); if (a < 3.3) return 0; const u = s / BOY, w = smoothstep(0, 0.16, u) * smoothstep(1, 0.84, u);
  const y = -0.07 * smoothstep(3.3, 4.1, a) - 0.4 * smoothstep(4, 5, a) * smoothstep(6.3, 5.2, a) + smoothstep(5.6, 9.5, a) * 0.34, p = (fbm2(x * 0.06 + k.ofs, z * 0.06 - 7, 3) * 1.9 + fbm2(x * 0.45 + k.ofs, z * 0.45, 2) * 0.2) * w;
  return y + smoothstep(7, 15, a) * p + (d < 0 ? Math.max(0, a - 9) * 0.085 : Math.max(0, a - 12) * 0.012);
}

export class YolAgi {
  /** m: {asfalt, zemin, govde, yaprak:{m,d}, ot:{m,d}} */
  constructor(yol, m, yogunluk = 1) { this.yol = yol; this.m = m; this.kok = new Group(); this.acik = new Map(); this.havuz = yol.kalip.map(() => []); this.cesit = agacCesitleri().slice(0, 7); this.bitki = bitkiCesitleri(); this.direkM = [new MeshStandardMaterial({ color: 0x6d6b65, roughness: 0.6 }), new MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.6 }), new MeshStandardMaterial({ color: 0xff5a30, roughness: 0.2, metalness: 0.2 })]; const band = new BoxGeometry(0.114, 0.2, 0.054), goz = new PlaneGeometry(0.055, 0.13); band.translate(0, 0.33, 0); goz.rotateY(Math.PI); goz.translate(0, 0.33, -0.029); this.direkG = [new BoxGeometry(0.11, 1.05, 0.05), band, goz]; this.veri = yol.kalip.map((k) => this.#kur(k, yogunluk)); }
  #serit(k, adim, dler) {
    const ns = Math.round(BOY / adim) + 1, nd = dler.length, P = new Float32Array(ns * nd * 3), U = new Float32Array(ns * nd * 2), I = [], g = {};
    for (let i = 0; i < ns; i++) for (let j = 0; j < nd; j++) { const s = Math.min(BOY, i * adim), q = i * nd + j; this.yol.yerel(k, s, dler[j], g); P.set([g.x, yukseklik(k, s, dler[j], g.x, g.z), g.z], q * 3); U.set([dler[j], s * 45 / BOY], q * 2); if (i < ns - 1 && j < nd - 1) I.push(q, q + 1, q + nd, q + 1, q + nd + 1, q + nd); }
    const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(P, 3)); b.setAttribute('uv', new BufferAttribute(U, 2)); b.setIndex(I); b.computeVertexNormals(); b.computeBoundingSphere(); return b;
  }
  #kur(k, yog) {
    const r = rastgele(900 + k.i * 31), g = {}, e = new Euler(), q = new Quaternion(), S = new Vector3(), T = new Vector3(), renk = new Color(), ag = this.cesit.map(() => []), ot = this.bitki.map(() => []), H = 3.3 / Math.sqrt(yog);
    const yolD = []; for (let d = -3.35; d <= 3.36; d += 0.67) yolD.push(d); const yan = [3.3, 3.7, 4.1, 4.55, 5, 5.45, 5.9, 6.5, 7.3, 8.4, 10, 12, 14.5, 17.5, 21, 25, 30, 36, 43, 52, 62];
    for (const y of [1, -1]) for (let s = 0; s < BOY; s += H) for (let a = 6.2; a < 46; a += H) {
      const ss = s + r() * H * 0.95, u = a + r() * H * 0.95, d = y * u; if (ss >= BOY) continue; this.yol.yerel(k, ss, d, g); if (r() > (0.60 + fbm2(g.x * 0.045 + k.ofs, g.z * 0.045, 2) * 0.55) * lerp(1, 0.6, smoothstep(22, 46, u))) continue;
      const z = r(), ken = smoothstep(16, 6, u); let c = z < 0.72 - ken * 0.2 ? Math.floor(r() * 3) : z < 0.94 ? 3 + Math.floor(r() * 2) : 5 + Math.floor(r() * 2); if (u > 32 && c >= 3) c = Math.floor(r() * 3); const o = c < 3 ? 0.82 + r() * 0.42 : 0.6 + r() * 0.75, v = 0.72 + r() * 0.5;
      e.set((r() - 0.5) * 0.07, r() * TAU, (r() - 0.5) * 0.07); T.set(g.x, yukseklik(k, ss, d, g.x, g.z) - 0.06, g.z); S.set(o * (0.9 + r() * 0.25), o, o * (0.9 + r() * 0.25)); ag[c].push([new Matrix4().compose(T, q.setFromEuler(e), S), renk.setRGB(v, v * (0.96 + r() * 0.08), v * (0.92 + r() * 0.1)).clone()]);
    }
    for (let i = 0; i < Math.round(420 * yog); i++) { const s = r() * BOY, u = 3.95 + r() * r() * 17, d = u * (r() < 0.5 ? 1 : -1); this.yol.yerel(k, s, d, g); const m = fbm2(g.x * 0.16 + k.ofs, g.z * 0.16, 2); if (r() > 0.62 + m) continue; const c = u < 6 ? 1 : m > 0.06 ? 0 : r() < 0.72 ? 1 : 2, o = (0.4 + r() * r() * 0.85) * (c === 1 ? 1.15 : 1), v = 0.5 + r() * 0.65; e.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); T.set(g.x, yukseklik(k, s, d, g.x, g.z) - 0.05, g.z); ot[c].push([new Matrix4().compose(T, q.setFromEuler(e), S.setScalar(o)), renk.setRGB(v, v, v * 0.92).clone()]); }
    const dik = []; for (const s of [12, 36]) for (const y of [1, -1]) { if (r() < 0.14) continue; this.yol.yerel(k, s, y * 3.92, g); dik.push([new Matrix4().compose(T.set(g.x, yukseklik(k, s, y * 3.92, g.x, g.z) + 0.47, g.z), q.setFromEuler(e.set((r() - 0.5) * 0.12, g.a, (r() - 0.5) * 0.16)), S.setScalar(1))]); }
    return { yol: this.#serit(k, 1, yolD), sag: this.#serit(k, 2, yan), sol: this.#serit(k, 2, yan.map((d) => -d).reverse()), ag, ot, dik, im: {} };
  }
  /** Aynı kalıbın kopyaları örnek dizilerini paylaşır */
  #ornek(v, ad, geo, mat, l, renkli) { const im = new InstancedMesh(geo, mat, l.length), o = v.im[ad]; if (o) { im.instanceMatrix = o.instanceMatrix; im.instanceColor = o.instanceColor; im.boundingSphere = o.boundingSphere; } else { l.forEach(([m, c], i) => { im.setMatrixAt(i, m); if (renkli) im.setColorAt(i, c); }); im.computeBoundingSphere(); v.im[ad] = im; } im.receiveShadow = true; return im; }
  #yap(t) {
    const v = this.veri[t], m = this.m, k = new Group(), a = new Mesh(v.yol, m.asfalt); a.receiveShadow = true; k.add(a); for (const y of ['sag', 'sol']) { const z = new Mesh(v[y], m.zemin); z.receiveShadow = true; k.add(z); } const yakin = [], uzak = [];
    v.ag.forEach((l, i) => { if (!l.length) return; const c = this.cesit[i], g = this.#ornek(v, 'g' + i, c.govde, m.govde, l), y = this.#ornek(v, 'y' + i, c.yaprak, m.yaprak.m, l, true); g.castShadow = true; y.customDepthMaterial = m.yaprak.d; y.castShadow = i >= 3; k.add(g, y); yakin.push(g); if (c.uzak) { const u = this.#ornek(v, 'g' + i, c.uzak, m.govde, l); k.add(u); uzak.push(u); } });
    const bit = []; v.ot.forEach((l, i) => { if (!l.length) return; const o = this.#ornek(v, 'o' + i, this.bitki[i], m.ot.m, l, true); o.customDepthMaterial = m.ot.d; k.add(o); bit.push(o); }); this.direkG.forEach((g, i) => { const o = this.#ornek(v, 'd' + i, g, this.direkM[i], v.dik); o.castShadow = i === 0; o.layers.enable(KATMAN.YANSIMA); k.add(o); });
    k.traverse((o) => { if (o !== k) { o.matrixAutoUpdate = false; } }); k.userData = { t, yakin, uzak, bit }; return k;
  }
  /** Arabanın çevresindeki parçaları yerleştir */
  guncelle(s) {
    const i0 = Math.floor(s / BOY), dilim = Math.floor(s / 6); if (dilim === this.dilim) return; this.dilim = dilim; for (const [i, k] of this.acik) if (i < i0 + GORUS[0] || i > i0 + GORUS[1]) { this.kok.remove(k); this.havuz[k.userData.t].push(k); this.acik.delete(i); }
    for (let i = Math.max(0, i0 + GORUS[0]); i <= i0 + GORUS[1]; i++) { const p = this.yol.dizi[i]; if (!p) continue; let k = this.acik.get(i); if (!k) { k = this.havuz[p.t].pop() || this.#yap(p.t); k.position.set(p.x, 0, p.z); k.rotation.y = p.a; k.updateMatrixWorld(true); this.kok.add(k); this.acik.set(i, k); } const y = i === i0 || (i === i0 + 1 && s - i0 * BOY > 26) || (i === i0 - 1 && s - i0 * BOY < 12), d = k.userData; for (const o of d.yakin) { o.visible = y || !d.uzak.length; if (y) o.layers.enable(KATMAN.YANSIMA); else o.layers.disable(KATMAN.YANSIMA); } for (const o of d.uzak) o.visible = !y; for (const o of d.bit) o.visible = i - i0 <= 1; }
  }
}
