// Havada duranları bulur.
//
// Bir yapının bütün parçaları hız için birkaç büyük ağda birleşiktir. Burada ağlar yeniden "ada"lara ayrılır
// (birbirine değen üçgenler), adaların birbirine değip değmediğine bakılır. Yere kadar inen bir zincire
// bağlı olmayan her küme havada demektir.
//
// Kullanım:  const y = new Yapi(grup, zemin);  y.kur();  y.havada()  y.sec(ag, ucgen)  y.kaydir(kume, d)
import { Vector3, Quaternion, Raycaster } from 'three';

const KARE = 0.035; // iki parça bundan yakınsa birbirine değiyor sayılır (metre)
const KUCUK = 1.4; // bundan uzun ada (duvar, döşeme) tek başına seçilir, komşusunu sürüklemez

class Birlik { // birleştir-bul
  constructor(n) { this.u = new Int32Array(n); for (let i = 0; i < n; i++) this.u[i] = i; }
  bul(i) { const u = this.u; while (u[i] !== i) { u[i] = u[u[i]]; i = u[i]; } return i; }
  bagla(a, b) { a = this.bul(a); b = this.bul(b); if (a !== b) this.u[Math.max(a, b)] = Math.min(a, b); }
}

/** Boşluğu küçük karelere böler; her kare içindeki ilk adayı tutar */
class Izgara {
  constructor(boy) { this.n = 1 << Math.ceil(Math.log2(boy * 2)); this.x = new Int32Array(this.n); this.y = new Int32Array(this.n); this.z = new Int32Array(this.n); this.d = new Int32Array(this.n).fill(-1); this.dolu = 0; }
  #yer(x, y, z) { const m = this.n - 1; let i = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & m; while (this.d[i] >= 0 && (this.x[i] !== x || this.y[i] !== y || this.z[i] !== z)) i = (i + 1) & m; return i; }
  bak(x, y, z) { return this.d[this.#yer(x, y, z)]; }
  /** Boşsa koyar, doluysa oradakini döndürür */
  koy(x, y, z, d) { if (this.dolu * 1.6 > this.n) this.#buyut(); const i = this.#yer(x, y, z); if (this.d[i] >= 0) return this.d[i]; this.x[i] = x; this.y[i] = y; this.z[i] = z; this.d[i] = d; this.dolu++; return d; }
  #buyut() { const { x, y, z, d, n } = this; Object.assign(this, new Izgara(n)); for (let i = 0; i < n; i++) if (d[i] >= 0) this.koy(x[i], y[i], z[i], d[i]); }
}

/** Ağın köşelerini adalara ayırır. Dönen: köşe başına ada numarası ve ada sayısı */
function adalar(P, ix) {
  const n = P.length / 3, b = new Birlik(n), g = new Izgara(n), q = (v) => Math.round(v * 1250);
  for (let i = 0; i < n; i++) { const j = g.koy(q(P[i * 3]), q(P[i * 3 + 1]), q(P[i * 3 + 2]), i); if (j !== i) b.bagla(i, j); }
  for (let t = 0; t < ix.length; t += 3) { b.bagla(ix[t], ix[t + 1]); b.bagla(ix[t], ix[t + 2]); }
  const no = new Int32Array(n), ad = new Map(); for (let i = 0; i < n; i++) { const k = b.bul(i); let a = ad.get(k); if (a === undefined) ad.set(k, (a = ad.size)); no[i] = a; } return { no, sayi: ad.size };
}

export class Yapi {
  /** grup: yapının üst grubu; zemin(x, z): o noktada yerin yüksekliği; ad: 'kamp' gibi */
  constructor(ad, grup, zemin) { this.ad = ad; this.grup = grup; this.zemin = zemin; this.hazir = false; }

  kur() {
    if (this.hazir) return this; this.grup.updateMatrixWorld(true); this.ag = []; let top = 0;
    this.grup.traverse((m) => {
      if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.geometry.attributes.position) return; const mt = [].concat(m.material)[0]; if (mt.transparent && mt.opacity < 0.5) return; if (this.#gizli(m)) return;
      const p = m.geometry.attributes.position, e = m.matrixWorld.elements, W = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); W[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      const ix = m.geometry.index ? m.geometry.index.array : Uint32Array.from({ length: p.count }, (_, i) => i), a = adalar(W, ix); this.ag.push({ m, W, ix, no: a.no, ilk: top, model: !!m.userData.model }); top += a.sayi;
    });
    this.sayi = top; this.kutu = new Float32Array(top * 6); for (let i = 0; i < top; i++) this.kutu.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], i * 6);
    for (const a of this.ag) for (let i = 0; i < a.no.length; i++) { const k = (a.ilk + a.no[i]) * 6; for (let e = 0; e < 3; e++) { const v = a.W[i * 3 + e]; if (v < this.kutu[k + e]) this.kutu[k + e] = v; if (v > this.kutu[k + 3 + e]) this.kutu[k + 3 + e] = v; } }
    this.#degenler(); this.hazir = true; return this;
  }
  #gizli(m) { for (let q = m; q && q !== this.grup; q = q.parent) if (!q.visible && !q.userData.uzak) return q.type === 'Mesh'; return false; }

  /** Yüzeyleri noktalayıp aynı kareye düşen adaları komşu sayar. İki ızgara yarım kare kaydırılır: sınıra denk gelen de yakalanır */
  #degenler() {
    const G = (this.izgara = [new Izgara(1 << 18), new Izgara(1 << 18)]), kom = (this.komsu = new Map()), yer = (this.yerde = new Uint8Array(this.sayi)), ekle = (a, b) => { if (a === b) return; (kom.get(a) ?? kom.set(a, new Set()).get(a)).add(b); (kom.get(b) ?? kom.set(b, new Set()).get(b)).add(a); };
    const ADIM = KARE * 0.9, K = 1 / KARE; let ya = -1, yb = -1; // aynı ikiliyi üst üste yazmamak için
    for (const a of this.ag) { const W = a.W, ix = a.ix; for (let t = 0; t < ix.length; t += 3) {
      let i = ix[t] * 3, j = ix[t + 1] * 3, k = ix[t + 2] * 3; const uz = (p, q) => (W[p] - W[q]) ** 2 + (W[p + 1] - W[q + 1]) ** 2 + (W[p + 2] - W[q + 2]) ** 2, ij = uz(i, j), jk = uz(j, k), ki = uz(k, i); if (ij > jk && ij > ki) [i, k] = [k, i]; else if (ki > jk) [i, j] = [j, i]; // en uzun kenarın karşısındaki köşeden başla: ince uzun üçgende boşuna nokta atılmaz
      const ada = a.ilk + a.no[ix[t]], ux = W[j] - W[i], uy = W[j + 1] - W[i + 1], uZ = W[j + 2] - W[i + 2], vx = W[k] - W[i], vy = W[k + 1] - W[i + 1], vz = W[k + 2] - W[i + 2], nu = Math.max(1, Math.ceil(Math.hypot(ux, uy, uZ) / ADIM)), nv = Math.max(1, Math.ceil(Math.hypot(vx, vy, vz) / ADIM));
      for (let p = 0; p <= nu; p++) { const f = p / nu, son = Math.ceil(nv * (1 - f)); for (let q = 0; q <= son; q++) { const r = Math.min(q / nv, 1 - f), x = W[i] + ux * f + vx * r, y = W[i + 1] + uy * f + vy * r, z = W[i + 2] + uZ * f + vz * r; if (!yer[ada] && y < this.zemin(x, z) + 0.05) yer[ada] = 1;
        let e = G[0].koy(Math.floor(x * K), Math.floor(y * K), Math.floor(z * K), ada); if (e !== ada && (e !== ya || ada !== yb)) { ekle((ya = e), (yb = ada)); } e = G[1].koy(Math.floor(x * K + 0.5), Math.floor(y * K + 0.5), Math.floor(z * K + 0.5), ada); if (e !== ada && (e !== ya || ada !== yb)) { ekle((ya = e), (yb = ada)); } } }
    } }
  }

  /** Yere bağlı olmayan kümeler, büyükten küçüğe: { adalar, kutu, orta, boy, bosluk } */
  havada({ enKucuk = 0.04 } = {}) {
    this.kur(); const bagli = new Uint8Array(this.sayi), sira = []; for (let i = 0; i < this.sayi; i++) if (this.yerde[i]) { bagli[i] = 1; sira.push(i); }
    while (sira.length) for (const k of this.komsu.get(sira.pop()) || []) if (!bagli[k]) { bagli[k] = 1; sira.push(k); }
    const l = []; for (let i = 0; i < this.sayi; i++) { if (bagli[i]) continue; const kume = [i]; bagli[i] = 1; for (let q = 0; q < kume.length; q++) for (const k of this.komsu.get(kume[q]) || []) if (!bagli[k]) { bagli[k] = 1; kume.push(k); } const c = this.#kume(kume); if (Math.max(...c.boy) >= enKucuk) l.push(c); }
    for (const c of l) c.yakin = this.#yakinda(c); const hac = (c) => c.boy[0] * c.boy[1] * c.boy[2]; return l.sort((a, b) => a.yakin - b.yakin || hac(b) - hac(a)); // önce hiçbir şeye yakın olmayanlar
  }
  #kume(ad) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of ad) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], this.kutu[i * 6 + e]); hi[e] = Math.max(hi[e], this.kutu[i * 6 + 3 + e]); }
    const c = { yapi: this, adalar: new Set(ad), lo, hi, boy: lo.map((v, e) => hi[e] - v), orta: lo.map((v, e) => (v + hi[e]) / 2) }; return c;
  }
  /** Kümenin 7 cm çevresinde başka parça var mı: varsa küçük bir aralıktır, yoksa parça gerçekten havadadır */
  #yakinda(c) { const G = this.izgara[0]; for (const a of this.ag) for (let i = 0; i < a.no.length; i++) { if (!c.adalar.has(a.ilk + a.no[i])) continue; const X = Math.floor(a.W[i * 3] / KARE), Y = Math.floor(a.W[i * 3 + 1] / KARE), Z = Math.floor(a.W[i * 3 + 2] / KARE); for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) for (let z = -2; z < 3; z++) { const k = G.bak(X + x, Y + y, Z + z); if (k >= 0 && !c.adalar.has(k)) return true; } } return false; }
  /** Kümenin altındaki ilk şeye (ya da yere) kadar olan boşluk, metre. En alttaki köşelerden aşağı ışın atılır */
  bosluk(c) {
    const alt = new Map(), ray = new Raycaster(), as = new Vector3(0, -1, 0), o = new Vector3(); for (const a of this.ag) for (let i = 0; i < a.no.length; i++) { if (!c.adalar.has(a.ilk + a.no[i])) continue; const x = a.W[i * 3], y = a.W[i * 3 + 1], z = a.W[i * 3 + 2]; if (y > c.lo[1] + 0.05 + c.boy[1] * 0.15) continue; const k = Math.round(x / 0.06) + ':' + Math.round(z / 0.06), e = alt.get(k); if (!e || y < e[1]) alt.set(k, [x, y, z]); }
    let l = [...alt.values()].sort((a, b) => a[1] - b[1]); if (l.length > 24) l = l.filter((_, i) => i % Math.ceil(l.length / 24) === 0); const m = this.ag.filter(({ m: q }) => { q.geometry.boundingBox || q.geometry.computeBoundingBox(); return true; }).map((a) => a.m), kim = new Map(this.ag.map((a) => [a.m, a])); let en = 1e9; ray.far = 6; ray.layers.enableAll();
    for (const [x, y, z] of l) { ray.set(o.set(x, y + 0.004, z), as); ray.far = Math.min(6, en + 0.01); en = Math.min(en, Math.max(0, y - this.zemin(x, z))); for (const h of ray.intersectObjects(m, false)) { const a = kim.get(h.object); if (c.adalar.has(a.ilk + a.no[h.face.a])) continue; en = Math.min(en, Math.max(0, h.distance - 0.004)); break; } } return en > 1e8 ? 0 : en;
  }

  /** Işının değdiği parçadan nesneyi çıkarır: birbirine değen küçük parçalar birlikte seçilir */
  sec(ag, kose) {
    this.kur(); const a = this.ag.find((q) => q.m === ag); if (!a) return null; const ilk = a.ilk + a.no[kose], boy = (i) => Math.max(this.kutu[i * 6 + 3] - this.kutu[i * 6], this.kutu[i * 6 + 4] - this.kutu[i * 6 + 1], this.kutu[i * 6 + 5] - this.kutu[i * 6 + 2]); if (boy(ilk) > KUCUK) return this.#kume([ilk]);
    const l = [ilk], g = new Set(l); for (let q = 0; q < l.length && l.length < 600; q++) for (const k of this.komsu.get(l[q]) || []) if (!g.has(k) && boy(k) <= KUCUK) { g.add(k); l.push(k); } return this.#kume(l);
  }
  /** Kümeyi d kadar kaydırır (dünya metresi) ve kaydedilecek kaydı döndürür: hangi ağın hangi köşeleri */
  kaydir(c, d) {
    const kayit = []; for (const [no, a] of this.ag.entries()) { const ar = []; for (let i = 0; i < a.no.length; i++) if (c.adalar.has(a.ilk + a.no[i])) { const s = ar.at(-1); if (s && s[0] + s[1] === i) s[1]++; else ar.push([i, 1]); } if (!ar.length) continue; tasi(a.m, ar, d); for (const [b, n] of ar) for (let i = b; i < b + n; i++) for (let e = 0; e < 3; e++) a.W[i * 3 + e] += d[e]; kayit.push({ ag: no, kose: a.no.length, ar }); }
    for (const i of c.adalar) for (let e = 0; e < 3; e++) { this.kutu[i * 6 + e] += d[e]; this.kutu[i * 6 + 3 + e] += d[e]; } for (let e = 0; e < 3; e++) { c.lo[e] += d[e]; c.hi[e] += d[e]; c.orta[e] += d[e]; } return { yer: this.ad, d: d.map((v) => +v.toFixed(4)), parca: kayit };
  }
  /** Daha önce kaydedilmiş bir düzeltmeyi uygular. Model değiştiyse (köşe sayısı tutmuyorsa) atlar */
  uygula(k) { const l = []; this.grup.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && m.geometry.attributes.position) { const mt = [].concat(m.material)[0]; if (!(mt.transparent && mt.opacity < 0.5) && !this.#gizli(m)) l.push(m); } }); if (!k.parca.every((q) => l[q.ag]?.geometry.attributes.position.count === q.kose)) return false; this.grup.updateMatrixWorld(true); for (const q of k.parca) tasi(l[q.ag], q.ar, k.d); this.hazir = false; return true; }
}

const _q = new Quaternion(), _v = new Vector3();
/** Ağın verilen köşe aralıklarını dünya yönünde kaydırır */
function tasi(m, ar, d) { _v.set(...d).applyQuaternion(m.getWorldQuaternion(_q).invert()); const p = m.geometry.attributes.position; for (const [b, n] of ar) for (let i = b; i < b + n; i++) p.setXYZ(i, p.getX(i) + _v.x, p.getY(i) + _v.y, p.getZ(i) + _v.z); p.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
