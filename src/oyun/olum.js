// Ölümler: Bertuğ oyuncuyu bulamayınca yanındaki kişiyi alır. Herkesin ölümü bulunduğu yere özgüdür:
// Devrim yatağın önünde boğulur, Alperen ateşe bastırılır, Ömer çarka bağlanır, Berk toprağa çekilir, Ahmet trafoda çarpılır, Okbi testereye sürülür.
// Ozan ile Mehdi'ninki gorev.js'tedir (kulenin kapağı, hızarın eşiği).
// Oyuncu saklanmıyorsa ölüm kısa bir çekimle gösterilir: kamera en iyi açıya geçer, sonra oyuncuya döner (cekimler, kamera).
// adim(dt) çizimden bağımsızdır (bot ekransız koşar); kurban()/ceset() yalnız görüntüdür.
import { Mesh, Group, BufferGeometry, BufferAttribute, PlaneGeometry, MeshStandardMaterial, CanvasTexture, Vector3, DoubleSide } from 'three';
import { clamp, lerp, smoothstep, gurultu3, rastgele } from '../yardimci/matematik.js';
import { zeminY } from './harita.js';

const B2 = Math.PI / 2;

// ---------- kan ----------
/** Yükseklik haritası: eşik alçaldıkça lekenin sınırı dışa yürür, birikinti büyür */
function leke(tur, tohum) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rastgele(tohum), I = g.createImageData(n, n), D = I.data;
  const yan = r() * 6.283, damla = tur === 'sicrama' ? Array.from({ length: 150 }, (_, i) => { /* bir yana doğru savrulur: ortada iri, uçta toz gibi */ const a = yan + (r() + r() - 1) * (i < 100 ? 1.1 : 3.1), u = i < 9 ? r() * 0.2 : 0.08 + 0.86 * r() ** 0.8; return [Math.cos(a) * u, Math.sin(a) * u, i < 9 ? 0.07 + 0.07 * r() : (0.009 + 0.034 * r() ** 3.2) * (1.25 - u * 0.5), a, 1 + 2.6 * u * r()]; }) : null;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, y = (j / (n - 1)) * 2 - 1; let h = 0;
    if (tur === 'sicrama') { for (const [a, b, q, w, z] of damla) { const dx = x - a, dy = y - b; if (dx * dx + dy * dy > q * q * z * z) continue; const u = dx * Math.cos(w) + dy * Math.sin(w), v = -dx * Math.sin(w) + dy * Math.cos(w), k = u / (q * z); h = Math.max(h, 1 - Math.hypot(k, v / (q * (1 - 0.45 * k)))); } }
    else if (tur === 'iz') { const s = gurultu3(x * 1.4, y * 13, tohum) * 0.5 + gurultu3(x * 3, y * 34, tohum + 4) * 0.5; h = clamp(1 - Math.abs(y) * 1.12) * clamp(0.62 + s) * clamp((1 - Math.abs(x)) * 5); }
    else { const a = Math.atan2(y, x), R = 0.74 + 0.24 * gurultu3(Math.cos(a) * 0.9, Math.sin(a) * 0.9, tohum) + 0.07 * gurultu3(Math.cos(a) * 2.3, Math.sin(a) * 2.3, tohum + 9); h = 1 - Math.hypot(x + 0.05 * gurultu3(x * 5, y * 5, tohum + 3), y + 0.05 * gurultu3(x * 5, y * 5, tohum + 7)) / R; }
    const k = (j * n + i) * 4, v = Math.round(clamp(h) * 255); D[k] = D[k + 1] = D[k + 2] = v; D[k + 3] = 255;
  } g.putImageData(I, 0, 0); return new CanvasTexture(c);
}
export class Kan {
  constructor(sahne) { this.s = sahne; this.l = []; }
  #doku(tur, t) { const k = tur + (t % 3); return ((this.d ??= {})[k] ??= leke(tur, 11 + (t % 3) * 17)); }
  temizle() { for (const q of this.l) { this.s.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); } this.l = []; }
  /** y verilirse düz zemin, verilmezse araziye yatar. eşik: alfa eşiği [başta, sonda] */
  #koy(tur, x, z, rx, rz, don, y, esik, sure, son) {
    const N = tur === 'sicrama' ? 5 : 8, P = [], U = [], I = [], c = Math.cos(don), s = Math.sin(don); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, a = (u * 2 - 1) * rx, b = (v * 2 - 1) * rz, X = a * c + b * s, Z = -a * s + b * c; P.push(X, (y ?? zeminY(x + X, z + Z)) + 0.014, Z); U.push(u, v); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i + j * (N + 1); I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals();
    const dk = this.#doku(tur, this.l.length), mt = new MeshStandardMaterial({ color: tur === 'iz' ? 0x2c0303 : 0x270203, roughness: tur === 'iz' ? 0.4 : 0.09, metalness: 0, envMapIntensity: 2.2, bumpMap: dk, bumpScale: tur === 'birikinti' ? 1.2 : 2.5, alphaMap: dk, alphaTest: sure ? esik[0] : esik[1], polygonOffset: true, polygonOffsetFactor: -3 - (this.l.length % 4), polygonOffsetUnits: -4 }), m = new Mesh(g, mt); m.position.set(x, 0, z); m.receiveShadow = true; this.s.add(m); const q = { m, t: 0, sure, esik, son }; this.l.push(q); if (this.l.length > 46) { const e = this.l.shift(); this.s.remove(e.m); e.m.geometry.dispose(); e.m.material.dispose(); } return q;
  }
  birikinti(x, z, y, r = 0.95, sure = 16) { return this.#koy('birikinti', x, z, r * 1.25, r * 1.25, (x * 7 + z * 3) % 6.28, y, [0.93, 0.05], sure); }
  sicrama(x, z, y, r = 0.9) { return this.#koy('sicrama', x, z, r, r, (x * 5 + z * 11 + this.l.length) % 6.28, y, [0.5, 0.12], 0); }
  iz(x0, z0, x1, z1, y, en = 0.34) { const L = Math.hypot(x1 - x0, z1 - z0); return this.#koy('iz', (x0 + x1) / 2, (z0 + z1) / 2, L / 2, en, Math.atan2(-(z1 - z0), x1 - x0), y, [0.7, 0.24], 0); }
  /** Hareketli bir parçaya (çark) yapışan leke */
  yapistir(ust, x, y, z, ry, r) { const m = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshStandardMaterial({ color: 0x2e0304, roughness: 0.25, side: DoubleSide, alphaMap: this.#doku('sicrama', Math.round(x * 7 + y * 3 + 50)), alphaTest: 0.1, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.set(x, y, z); m.rotation.y = ry; ust.add(m); return m; }
  /** Havada savrulan kan: her karede yön ve biçim değiştirir */
  fiskir(p, g, yon = 0) { if (!this.h) { this.h = [0, 1, 2].map((i) => { const m = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ color: 0x3a0404, roughness: 0.2, side: DoubleSide, alphaMap: this.#doku('sicrama', i), alphaTest: 0.12 })); m.visible = false; this.s.add(m); return m; }); } for (const m of this.h) { m.visible = g > 0.02; if (!m.visible) continue; const s = g * (0.9 + Math.random() * 1.1); m.scale.set(s, s, 1); m.position.set(p.x + (Math.random() - 0.5) * 0.3 * g + Math.sin(yon) * s * 0.35, p.y + Math.random() * 0.5 * g, p.z + (Math.random() - 0.5) * 0.3 * g + Math.cos(yon) * s * 0.35); m.rotation.set(Math.random() * 0.8 - 0.4, Math.random() * 6, Math.random() * 6); } }
  adim(dt) { for (const q of this.l) if (q.sure && q.t < q.sure) { q.t = Math.min(q.sure, q.t + dt); const u = q.t / q.sure; q.m.material.alphaTest = lerp(q.esik[0], q.esik[1], 1 - (1 - u) ** 2.6); } }
}

// ---------- ölüm ----------
const KALK = 0.42, TUR = { devrim: 'bogma', alperen: 'ates', surucu: 'cark', berk: 'mezar', ahmet: 'elektrik', okbi: 'testere' }, SOZU = { alperen: 'alp_ol', surucu: 'sur_ol', berk: 'be_ol', ozan: 'oz_ol' }, iki = (p) => { p('S', 1); p('R', -1); };
export class Olumler {
  constructor(oyun) { this.o = oyun; this.kan = new Kan(oyun.dunya.sahne); this.av = null; this.uz = {}; this.bek = {}; }
  olu(ad) { return this.o.d.bayrak['olu_' + ad] || null; }
  get Y() { return this.o.dunya.yer; }
  /** Çarka bağlı mı: yeri çarkın yeridir */
  carkta(ad) { return (this.av?.ad === ad ? this.av : this.olu(ad))?.tur === 'cark' ? this.Y.degirmen.nok.cark : null; }
  /** Kayıt yüklenince: cesetler, kanlar ve bozulan yerler yerine konur */
  kur() { this.av = null; this.uz = {}; this.bek = {}; this.bk = false; this.kan.temizle(); this.kan.fiskir({ x: 0, y: -99, z: 0 }, 0); if (this.ark) this.ark.guc = 0; if (this.kiv) this.kiv.guc = 0; const B = this.o.d.bayrak, K = this.Y.kamp; K.alev.guc = 0.45; K.alev.boy = 0.2; K.kor.guc = 0.55; for (const k in B) if (k.startsWith('olu_') && B[k]) { if (B[k].bagaj) this.bagajKani(); else this.#kanlar(B[k], true); } }
  /** Ahmet arabanın bagajında bulunur: altına kan sızmıştır */
  bagajKani() { if (this.bk) return; this.bk = true; this.kan.birikinti(1.5, -2.75, 0, 0.75, 0); this.kan.sicrama(1.9, -3.1, 0, 0.7); this.kan.iz(1.5, -2.9, -2.4, -4.6, 0, 0.3); }
  /** Ölümün yerde bıraktığı: türüne göre kan, sönen ateş, kabaran toprak */
  #kanlar(c, hemen) {
    const y = c.duz ? c.y : null, K = this.kan, s = hemen ? 0 : 18, hx = c.x - Math.sin(c.a) * 1.25, hz = c.z - Math.cos(c.a) * 1.25;
    if (c.tur === 'ates') { K.birikinti(c.x - Math.sin(c.a) * 0.5, c.z - Math.cos(c.a) * 0.5, null, 0.6, s); const q = this.Y.kamp; if (hemen) { q.alev.guc = 0.1; q.alev.boy = 0.09; q.kor.guc = 0.24; } }
    else if (c.tur === 'cark') { const I = this.Y.degirmen.ins, p = I.v(6.1, 0, 1.5); K.birikinti(p.x, p.z, null, 0.85, s); K.sicrama(p.x + 0.6, p.z - 0.9, null, 1.0); }
    else if (c.tur === 'mezar') { this.o.toprakKabart('olu_berk', c, 1); K.birikinti(c.x + 0.15, c.z + 0.1, null, 0.85, s); }
    else if (c.tur === 'elektrik') { K.birikinti(c.x + 0.2, c.z - 0.35, c.y, 0.55, s); }
    else if (c.tur === 'testere') { K.birikinti(c.x + 1.3, c.z + 0.2, c.yer, 1.25, s); K.sicrama(c.x + 1.9, c.z + 0.9, c.yer, 1.3); K.sicrama(c.x + 2.3, c.z - 0.5, c.yer, 1.0); }
    else { K.birikinti(hx, hz, y, 1.0, s); K.sicrama(hx + 0.25, hz - 0.2, y, 1.15); }
  }

  /** v: { ad, p: ayak noktası, a: baktığı yön, soz, duz: düz taban, cek: {x,z,sure}: önce oraya sürüklenir, sessiz, son } */
  basla(v) {
    const o = this.o, c = o.canavar; if (this.av || this.olu(v.ad)) return false; const tur = v.tur || TUR[v.ad] || 'bogma', y = v.p.y, w = (this.av = { ...v, tur, y, a: v.a ?? Math.atan2(c.p.x - v.p.x, c.p.z - v.p.z), i: 0, x: v.p.x, z: v.p.z, x0: v.p.x, z0: v.p.z, xs: v.p.x, zs: v.p.z }); this.#hazirla(w); w.t = w.cek ? -w.cek.sure : 0; if (w.cek) { w.xs = w.cek.x; w.zs = w.cek.z; }
    c.sahnede = true; c.gorunur = true; c.durum = 'bekle'; c.hiz = 0; c.emekler = undefined; c.sahne = { poz: 'sahne', goz: 0.3, uygula: (f, t) => this.#katil(f, t) }; this.#yerler(); o.kon = null; this.#cekimAc(w); if (v.soz) o.soyle(v.soz, new Vector3(v.p.x, y + 1.5, v.p.z)); o.yonetmen.zorla = 0.9; if (w.cek) o.sesler.o('kumas', c.p, 1); return true;
  }
  /** Baş kendiliğinden olayın olduğu yana döner; fare oynadıkça bırakır. guc 0..1 */
  cekBak(p, dt, guc = 1) { const o = this.o, O = o.oyuncu; if (o.oto || guc <= 0 || O.sak || O.kilit || o.durum !== 'oyun' || !o.carp.gorus(O.kafa.x, O.kafa.y, O.kafa.z, p.x, p.y, p.z)) return; const dx = p.x - O.kafa.x, dz = p.z - O.kafa.z, m = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz) - O.yaw, k = Math.min(1, dt * 5 * guc * Math.exp(-(o.fareHiz || 0) * 60)); if (m < 0.6) return; O.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k; O.pitch += (Math.atan2(p.y - O.kafa.y, m) - O.pitch) * k; }
  // ---------- ölüm çekimi ----------
  /** Kamera şu an oyuncuda değil, ölümde mi */
  get sinema() { return !!this.av?.cekim; }
  /** Çekimler: { t, p: [baş, son] konum, h: [baş, son] | işlev bakılan yer, f: [görüş açıları], g: ışık gücü, y: ışığın kameraya göre yeri } */
  #cekimler(v) {
    const Y = this.Y, s = Math.sin(v.a), c = Math.cos(v.a), W = (r, y, f) => { const x = v.xs + c * r + s * f, z = v.zs - s * r + c * f; return new Vector3(x, Math.max(v.y + y, (v.duz ? v.y : zeminY(x, z)) + 0.2), z); }, bos = (p, h) => this.o.carp.gorus(p.x, p.y, p.z, h.x, h.y, h.z);
    /* r: sağ, y: yukarı, f: ileri. Araya ağaç, taş girerse aynalanır, sonra yaklaşılır */
    const S = (t, a, b, h, h2, f, g, y) => { for (const [m, k] of [[1, 1], [-1, 1], [1, 0.72], [-1, 0.72], [1, 0.5]]) { const p = W(a[0] * m * k, a[1], a[2] * k), q = W(b[0] * m * k, b[1], b[2] * k), n = W(h[0] * m, h[1], h[2]); if (bos(p, n) && bos(q, n)) return { t, p: [p, q], h: [n, W(h2[0] * m, h2[1], h2[2])], f, g, y }; } return { t, p: [W(a[0] * 0.5, a[1], a[2] * 0.5), W(b[0] * 0.5, b[1], b[2] * 0.5)], h: [W(...h), W(...h2)], f, g, y }; };
    switch (v.tur) {
      case 'ates': return [S(-9, [2.9, 1.25, 1.7], [2.5, 1.15, 1.35], [0, 0.95, -0.1], [0, 0.85, 0.1], [52, 47], 0.75), S(0.3, [-0.8, 0.5, 2.2], [-0.62, 0.52, 1.95], [0, 0.72, 0.1], [0, 0.78, 0], [50, 43], 0.22), S(2.5, [-2.2, 1.45, -1.7], [-1.75, 1.3, -1.35], [0.1, 0.62, 0.3], [0, 0.6, 0.3], [50, 45], 0.45), S(4.1, [1.15, 0.7, 1.5], [1.0, 0.78, 1.25], [0, 1.05, -0.7], [0, 1.25, -0.95], [48, 40], 0.8)];
      case 'mezar': return [S(-9, [0.6, 0.42, 2.5], [0.45, 0.36, 2.05], [0, 0.98, 0], [0, 0.72, 0], [62, 54], 0.9), S(1.15, [-1.4, 1.15, 2.3], [-1.15, 1.0, 1.95], [0, 0.62, 0.1], [0, 0.42, 0.15], [50, 44], 1), S(3.65, [0.75, 0.42, 1.55], [0.5, 0.34, 1.15], [0, 0.3, 0.05], [0, 0.2, 0.05], [46, 38], 0.85)];
      case 'cark': { const I = Y.degirmen.ins, C = Y.degirmen.nok.cark, V = (x, y, z) => I.v(x, y, z), b = (k) => () => { const q = this.#carkBas(v); return q.lerp(C, 1 - k); }, B = V(8.6, 0, -5.4); B.y = zeminY(B.x, B.z); const u = new Vector3().subVectors(C, B).setY(0).normalize(), om = (g, r, y) => new Vector3(B.x - u.x * g - u.z * r, B.y + y, B.z - u.z * g + u.x * r); return [{ t: -9, p: [V(9.2, 2.5, 3.3), V(8.3, 2.4, 2.7)], h: [C, C], f: [56, 49], g: 1.25, y: [1.4, 0.9] }, { t: 1.75, p: [V(7.5, 2.75, 1.5), V(7.1, 2.6, 1.0)], h: b(0.62), f: [62, 54], g: 1.1, y: [1.1, 0.8] }, { t: 4.3, p: [om(1.7, 0.62, 1.74), om(1.45, 0.58, 1.72)], h: [C, C], f: [47, 42], g: 1.3, y: [1.6, 0.9] }]; }
      case 'elektrik': { const T = Y.trafo, V = (x, y, z) => T.ins.v(x, T.F + y, z); return [{ t: -9, p: [V(0.2, 1.5, 0.75), V(0.55, 1.45, 0.6)], h: [V(2.6, 1.2, -0.5), V(2.8, 1.25, -0.6)], f: [62, 56], g: 0.45 }, { t: 0.42, p: [V(1.15, 0.95, 0.1), V(1.3, 0.9, 0)], h: [V(2.95, 1.6, -0.8), V(2.95, 1.62, -0.85)], f: [56, 47], g: 0.1 }, { t: 1.95, p: [V(3.75, 0.45, 0.75), V(3.7, 0.5, 0.65)], h: [V(2.9, 1.7, -0.75), V(2.95, 1.72, -0.8)], f: [58, 62], g: 0.1 }, { t: 3.3, p: [V(1.45, 1.35, 3.0), V(1.55, 1.3, 2.6)], h: [V(2.75, 0.75, -0.6), V(2.8, 0.7, -0.6)], f: [50, 44], g: 0.45 }]; }
      case 'testere': { const V = (x, y, z) => Y.hizar.ins.v(x, y + 0.03, z); return [{ t: -9, p: [V(4.9, 1.5, -0.1), V(4.6, 1.4, -0.4)], h: [V(1.6, 1.2, -2.2), V(1.8, 1.1, -2.2)], f: [56, 50], g: 0.5 }, { t: 0.4, p: [V(4.15, 1.3, -0.75), V(4.0, 1.25, -0.8)], h: [V(2.6, 0.98, -2.0), V(2.7, 1.0, -2.0)], f: [58, 52], g: 0.4 }, { t: 1.45, p: [V(1.9, 1.7, 0.9), V(2.1, 1.6, 0.6)], h: [V(2.7, 1.1, -2.0), V(2.9, 1.1, -2.0)], f: [54, 46], g: 0.35 }, { t: 3.7, p: [V(4.3, 1.15, 0.35), V(4.0, 1.25, 0.15)], h: [V(2.5, 1.1, -2.2), V(2.4, 1.45, -2.5)], f: [50, 40], g: 0.5 }]; }
    } return null;
  }
  #cekimAc(v) { const o = this.o, O = o.oyuncu; if (O.sak || v.sessiz === 'goz') return; const l = this.#cekimler(v); if (!l) return; v.cekim = l; O.kilit = true; O.hiz.set(0, 0, 0); { const h = v.tur === 'cark' ? this.Y.degirmen.nok.cark : { x: v.xs, z: v.zs }; O.yaw = Math.atan2(-(h.x - O.p.x), -(h.z - O.p.z)); O.pitch = 0; O.fener.y = O.yaw; O.fener.p = 0; } o.secili = null; o.arayuz.sahne(true, true); }
  /** Boşluk: çekim geçilir, sonuç yerleşir */
  gec() { const v = this.av; if (!v || v.t < (v.cek ? -v.cek.sure : 0) + 0.45) return; if (!this.olu(v.ad)) this.#oldu(v, true); this.#son(v); }
  /** Görüntü: çekimin kamerası ve ışığı (oyun.gorunum çağırır) */
  kamera() {
    const v = this.av, o = this.o, D = o.dunya, L = v.cekim, bas = v.cek ? -v.cek.sure : 0; let i = 0; while (i + 1 < L.length && v.t >= L[i + 1].t) i++; const q = L[i], t0 = Math.max(q.t, bas), t1 = i + 1 < L.length ? L[i + 1].t : v.sure, u = clamp((v.t - t0) / (t1 - t0)), k = u * u * (3 - 2 * u), sr = Math.min(1.2, o.oyuncu.sars) * (o.ayar.sarsinti === false ? 0.2 : 1), n = (a) => gurultu3(o.t * 1.3, a, 2) * 0.02 + gurultu3(o.t * 23, a, 5) * 0.035 * sr;
    const p = new Vector3().lerpVectors(q.p[0], q.p[1], k), h = typeof q.h === 'function' ? q.h() : new Vector3().lerpVectors(q.h[0], q.h[1], k); p.x += n(1); p.y += n(2); p.z += n(3); const dx = h.x - p.x, dy = h.y - p.y, dz = h.z - p.z, m = Math.hypot(dx, dz), r = Math.hypot(m, dy); D.bak(p, Math.atan2(-dx, -dz), Math.atan2(dy, m), gurultu3(o.t * 0.7, 9, 1) * 0.03 + gurultu3(o.t * 19, 7, 1) * 0.05 * sr, lerp(q.f[0], q.f[1], k)); this.kamP = p;
    const f = D.fener, [yx, yy] = q.y || [0.7, 0.55]; f.poz.set(p.x + (-dz / m) * yx, p.y + yy, p.z + (dx / m) * yx); f.yon.set(h.x - f.poz.x, h.y - f.poz.y, h.z - f.poz.z).normalize(); f.guc = q.g * (o.oyuncu.fener.titre > 0.6 && Math.sin(o.t * 47) > 0.3 ? 0.55 : 1); f.uyum = clamp(0.215 * Math.pow(Math.max(0.3, r * 0.92), 1.2), 0.05, 1);
    D.karart = Math.max(1 - (v.t - bas) / 0.16, (v.t - v.sure + 0.16) / 0.16, 0); D.odak = r; D.kan = 0; D.gerilim = 0.55;
  }
  /** Türe göre nereye götürüleceği */
  #hazirla(w) {
    const Y = this.Y; if (w.tur === 'ates') { const I = Y.kamp.ins, b = Math.atan2(I.x - w.x, I.z - w.z); w.a = b; w.y = zeminY(I.x, I.z); w.cek = { x: I.x - Math.sin(b) * 0.6, z: I.z - Math.cos(b) * 0.6, sure: 1.5 }; w.sure = 5.6; }
    else if (w.tur === 'elektrik') { const T = Y.trafo, p = T.ins.v(2.95, T.F, -1.02); w.a = T.ins.yon; w.y = p.y; w.cek = { x: p.x, z: p.z, sure: 1.0 }; w.sure = 5.2; }
    else if (w.tur === 'testere') { const H = Y.hizar, p = H.ins.v(1.75, 0.03, -2.12); w.a = -Math.PI / 2; w.y = p.y; w.cek = { x: p.x, z: p.z, sure: 1.7 }; w.sure = 6.4; w.tz = H.testere.rotation.z; w.hz = 0; }
    else if (w.tur === 'mezar') w.sure = 6.4; else if (w.tur === 'cark') { const Q = Y.degirmen; w.sure = 7.4; w.phi = Math.PI * 1.04 - Q.cark.rotation.x; Q.akis = 1; this.o.d.bayrak.carkDon = 1; } else w.sure = 5.4;
  }
  /** Sahne araya girerse sonuç hemen yerleşir */
  bitir() { const v = this.av; if (!v) return; if (!this.olu(v.ad)) this.#oldu(v, true); this.#kapat(); }
  #kapat() { const c = this.o.canavar, v = this.av; if (v?.cekim) { this.o.oyuncu.kilit = false; this.kamP = null; this.o.arayuz.sahne(false); } if (v?.tur === 'ates') { const q = this.Y.kamp; q.alev.guc = 0.1; q.alev.boy = 0.09; q.kor.guc = 0.24; } this.av = null; c.sahnede = false; c.sahne = null; this.o.yonetmen.zorla = 0; this.kan.fiskir({ x: 0, y: -99, z: 0 }, 0); if (this.ark) this.ark.guc = 0; if (this.kiv) this.kiv.guc = 0; }
  #kayit(v) { const r = (n) => +n.toFixed(2), k = { x: r(v.xs), y: r(v.y), z: r(v.zs), a: r(v.a), tur: v.tur, ...(v.duz ? { duz: 1 } : {}) }; if (v.tur === 'cark') k.phi = r(v.phi); if (v.tur === 'testere') { k.yer = r(v.y); k.y = r(v.y + 0.93); } return k; }
  #oldu(v, hemen) { const o = this.o; o.d.bayrak['olu_' + v.ad] = this.#kayit(v); this.#kanlar(o.d.bayrak['olu_' + v.ad], hemen); o.yolbul.temizle(); }

  /** Kurbanın ve Bertuğ'un yeri */
  #yerler() {
    const v = this.av, c = this.o.canavar, t = v.t, O = (v.cekim && this.kamP) || this.o.oyuncu.kafa, sn = Math.sin(v.a), cs = Math.cos(v.a); if (t < 0 && v.cek) { const u = 1 + t / v.cek.sure, k = u * u * (3 - 2 * u); v.x = lerp(v.x0, v.xs, k); v.z = lerp(v.z0, v.zs, k); } else { v.x = v.xs; v.z = v.zs; }
    let m = 0.64, yon = v.a + Math.PI, y = v.y; const bak = (t0) => { const h = Math.atan2(O.x - c.p.x, O.z - c.p.z), d = Math.atan2(Math.sin(h - yon), Math.cos(h - yon)); yon += d * smoothstep(t0, t0 + 0.7, t); };
    if (v.tur === 'bogma') { m = lerp(0.64, -0.34, smoothstep(2.75, 3.15, t)); c.p.set(v.x + sn * m, y, v.z + cs * m); bak(4.3); }
    else if (v.tur === 'ates') { m = -0.6 - 0.7 * smoothstep(4.0, 4.6, t); yon = v.a; c.p.set(v.x + sn * m, zeminY(v.x + sn * m, v.z + cs * m), v.z + cs * m); bak(4.2); }
    else if (v.tur === 'elektrik') { m = t < 0 ? 0.62 : 0.72 + 0.9 * smoothstep(3.3, 3.8, t); c.p.set(v.x + sn * m, y, v.z + cs * m); bak(3.9); }
    else if (v.tur === 'testere') { const it = smoothstep(1.3, 3.1, t) * 0.95; if (t < 0) c.p.set(v.x + sn * 0.62, y, v.z + cs * 0.62); else { c.p.set(v.x - 0.35 + it, y, v.z - 0.72); yon = lerp(Math.PI / 2 - 1.2, 0.55, 0.5); } v.it = it; bak(4.6); }
    else if (v.tur === 'mezar') { c.p.set(v.x, y - 1.3 - 0.75 * smoothstep(3.6, 4.6, t), v.z); yon = v.a; }
    else if (v.tur === 'cark') { const I = this.Y.degirmen.ins, p = I.v(8.6, 0, -5.4); c.p.set(p.x, zeminY(p.x, p.z), p.z); yon = Math.atan2(I.x + 4.75 - p.x, I.z - p.z); { const h = Math.atan2(O.x - p.x, O.z - p.z), e = Math.atan2(Math.sin(h - yon), Math.cos(h - yon)); yon += e * 0.45 * smoothstep(4.5, 4.9, t); } c.gorunur = t < 5.2; }
    c.yon = yon;
  }
  adim(dt) {
    this.kan.adim(dt); this.#bekleyenler(dt); const v = this.av; if (!v) return; const o = this.o, S = o.sesler, O = o.oyuncu; v.t += dt; const t = v.t; this.#yerler(); this.#cevre(v, dt); { v.bakT = (v.bakT ?? 0) + dt; const h = v.tur === 'cark' ? this.Y.degirmen.nok.cark : new Vector3(v.x, v.y + (v.tur === 'mezar' ? 0.7 : 1.15), v.z); if (Math.hypot(h.x - O.p.x, h.z - O.p.z) < (v.tur === 'ates' ? 34 : 24)) if (!v.cekim) this.cekBak(h, dt, 1 - v.bakT / (v.tur === 'cark' ? 3.2 : 1.5)); } const p = { x: v.x, y: v.y, z: v.z }, d = v.cekim ? 3 : Math.hypot(O.p.x - v.x, O.p.z - v.z) + Math.abs(O.p.y - v.y), sars = (g) => { if (d < 11) O.sars += g * (O.sak ? 0.5 : 1); }, L = this.#olaylar(v, p, sars, S, d); while (v.i < L.length && t >= L[v.i][0]) L[v.i++][1](); if (t < v.sure) return; this.#son(v);
  }
  #son(v) {
    const o = this.o, S = o.sesler, O = o.oyuncu, p = { x: v.xs, y: v.y, z: v.zs }; this.#kapat(); const c = o.canavar; c.sinir = Math.min(c.sinir, 0.3); S.o('kan_damla', p, 0.7); if (v.son) v.son(); else if (['mezar', 'cark'].includes(v.tur)) { c.sil(); o.yonetmen.dinlen(14); } else { c.koy(c.p.x, c.p.z, c.p.y, 'dolas'); if (!O.sak && o.carp.gorus(c.p.x, c.p.y + 1.5, c.p.z, O.p.x, O.kafa.y, O.p.z) && c.uzak() < 17) { c.sonGor.copy(O.p); c.sonGorT = 0; c.gec('kovala'); } else { c.hedef.set(c.p.x + (c.p.x - O.p.x) * 3, 0, c.p.z + (c.p.z - O.p.z) * 3); o.yonetmen.cik = 6; } } if (!v.sessiz) o.sonra(2.4, () => { if (!o.kon && o.durum === 'oyun') o.soyle(['ic_olu1', 'ic_olu2', 'ic_olu3'][Math.floor(Math.random() * 3)]); }); o.kaydet();
  }
  /** Ses, kan ve sarsıntı: [saniye, iş] */
  #olaylar(v, p, sars, S, d) {
    const o = this.o, K = this.kan, y = v.duz ? v.y : null, sn = Math.sin(v.a), cs = Math.cos(v.a), ol = () => this.#oldu(v), lens = (g) => { if (d < 3.6 && !o.oyuncu.sak && !v.cekim) o.silah.kan = g; };
    switch (v.tur) {
      case 'ates': return [[-1.45, () => { S.o('sivi', p, 1); S.o('hirilti', p, 1); }], [0.3, () => { S.o('alev_patla', p, 1.1); S.o('kizarma', p, 1.2); sars(0.6); }], [0.7, () => S.o('bogma', p, 1)], [1.7, () => S.o('bogma', p, 0.8)], [2.6, () => S.o('kizarma', p, 1)], [3.5, () => { S.o('kemik', p, 1); ol(); }], [4.4, () => S.o('hirilti', p, 1)]];
      case 'elektrik': return [[-0.9, () => S.o('hirilti', p, 1)], [0.5, () => { S.o('kivilcim', p, 1.3); S.o('trafo_ark', p, 1.2); sars(0.7); }], [0.9, () => S.o('bogma', p, 1)], [1.5, () => { S.o('kivilcim', p, 1.2); sars(0.3); }], [2.1, () => S.o('kivilcim', p, 1.3)], [2.7, () => { S.o('kivilcim', p, 1.3); S.o('kizarma', p, 0.8); }], [3.3, () => { S.o('pano_patla', p, 0.9); o.silah.beyaz = Math.max(o.silah.beyaz, d < 14 ? 0.4 : 0); sars(1); ol(); }], [3.7, () => S.o('ceset_birak', p, 1.1)], [4.4, () => S.o('hirilti', p, 1)]];
      case 'testere': return [[-1.5, () => S.o('surme', p, 1)], [0.35, () => { S.o('ceset_birak', p, 1.1); sars(0.4); }], [0.45, () => S.o('testere', p, 1.2)], [1.55, () => { S.o('kan_fiskir', p, 1.1); sars(0.7); lens(0.4); K.sicrama(v.xs + 1.9, v.zs + 0.8, v.y, 1.2); }], [2.1, () => { S.o('kemik', p, 1.2); S.o('kan_fiskir', p, 1); }], [2.7, () => { S.o('kan_fiskir', p, 1); K.sicrama(v.xs + 1.2, v.zs + 1.1, v.y, 1); ol(); }], [4.8, () => S.o('hirilti', p, 1.1)]];
      case 'mezar': return [[0.02, () => { S.o('tas_surt', p, 0.9); sars(0.4); }], [0.3, () => { S.cal('sicrama', d < 12 ? 0.75 : 0.3); S.o('kaz', p, 1); sars(0.8); o.toprakKabart('olu_berk', v, 0.45); }], [1.3, () => S.o('kaz', p, 1)], [2.2, () => { S.o('kemik', p, 1); S.o('kaz', p, 1); sars(0.4); o.toprakKabart('olu_berk', v, 0.8); }], [3.1, () => S.o('bogma', p, 1)], [3.9, () => { S.o('kaz', p, 1.1); S.o('kan_fiskir', p, 0.9); ol(); }], [4.7, () => S.o('kemik', p, 0.9)], [5.4, () => S.o('fisilti', p, 0.8)]];
      case 'cark': return [[0.02, () => { S.o('dal', p, 1); o.simsekCak(1); }], [0.7, () => S.o('sivi', p, 1.2)], [1.5, () => { S.cal('sicrama', d < 16 ? 0.7 : 0.25); sars(0.7); o.soyle('sur_ol', this.#carkBas(v)); }], [3.4, () => { S.o('kemik', p, 1.2); S.o('kan_fiskir', p, 1); }], [4.35, () => o.simsekCak(0.8)], [5.15, () => { o.simsekCak(1); S.o('fisilti', p, 1); }], [5.6, () => { S.o('kemik', p, 1); ol(); }]];
      default: return [[0.02, () => S.o('hirilti', p, 1)], [0.34, () => { S.o('bogma', p, 1); sars(0.3); }], [1.3, () => S.o('bogma', p, 0.8)], [2.05, () => { S.o('kemik', p, 1.2); sars(0.35); }], [2.62, () => { S.o('ceset_birak', p, 1.2); S.o('kan_fiskir', p, 1); sars(0.8); ol(); lens(0.45); }], [3.2, () => { S.o('kan_fiskir', p, 1); sars(0.3); K.sicrama(v.x - sn * 1.0 + 0.3, v.z - cs * 1.0 + 0.2, y, 0.8); }], [3.62, () => { S.o('kemik', p, 1); S.o('kan_fiskir', p, 0.9); }], [4.05, () => { S.o('kan_fiskir', p, 0.8); K.sicrama(v.x - sn * 1.4 - 0.3, v.z - cs * 1.4 - 0.1, y, 0.65); }], [4.5, () => S.o('hirilti', p, 1)]];
    }
  }
  #carkBas(v) { const Q = this.Y.degirmen, a = Q.cark.rotation.x + v.phi, p = Q.nok.cark; return new Vector3(p.x + 0.5, p.y + Math.cos(a) * 1.5, p.z + Math.sin(a) * 1.5); }
  /** Çevrenin tepkisi: ateş söner, sonra onunla tutuşur; trafo kıvılcım saçar; testere döner */
  #cevre(v, dt) {
    const Y = this.Y, t = v.t; if (v.tur === 'ates') { const q = Y.kamp, y = t < 0.3 ? 0.04 : t < 3.6 ? 1.9 : lerp(1.9, 0.12, clamp((t - 3.6) / 1.8)), k = 1 - Math.exp(-dt * (t < 0.3 ? 5 : 12)); q.alev.guc = lerp(q.alev.guc, y, k); q.alev.boy = lerp(q.alev.boy, t < 0.3 ? 0.05 : t < 3.6 ? 0.62 : 0.1, k); q.kor.guc = lerp(q.kor.guc, t < 0.3 ? 0.08 : t < 3.6 ? 2.6 : 0.26, k); }
    else if (v.tur === 'elektrik') { const a = (this.ark ??= this.o.dunya.lamba({ poz: new Vector3(0, -99, 0), renk: 0xa8c8ff, guc: 0, menzil: 16, hale: 0.22, titrek: 0, oncelik: 3 })), on = t > 0.5 && t < 3.35; { /* kıvılcım bir omuzdan öbürüne atlar */ const yn = Math.sin(this.o.t * 31) > 0 ? 1 : -1; a.poz.set(v.x + Math.sin(v.a) * 0.42 + Math.cos(v.a) * 0.5 * yn, v.y + 1.95, v.z + Math.cos(v.a) * 0.42 - Math.sin(v.a) * 0.5 * yn); } a.guc = on ? (Math.random() < 0.55 ? 1.5 + Math.random() * 3 : 0.1) : 0; }
    else if (v.tur === 'testere') { const T = Y.hizar.testere; v.hz += ((t > 0.45 && t < 3.6 ? 34 : 0) - v.hz) * (1 - Math.exp(-dt * (t < 3.6 ? 2.6 : 1.1))); T.rotation.z -= v.hz * dt; const g = t > 1.5 && t < 3.0 ? 1 : 0, l = (this.kiv ??= this.o.dunya.lamba({ poz: Y.hizar.ins.v(3.2, 1.62, -1.35), renk: 0xffb45a, guc: 0, menzil: 13, hale: 0.3, titrek: 0, oncelik: 3 })); l.guc = t > 0.5 && t < 3.7 ? (Math.random() < 0.7 ? (g ? 1.5 : 0.7) + Math.random() * 1.3 : 0.15) : 0; /* bıçağın kıvılcımı */ this.kan.fiskir(Y.hizar.ins.v(3.15, 1.15, -1.95), g, 0.3); }
  }

  // --- vakti gelenler: hikâyedeki işi bitenler sırayla ölür ---
  uygun(ad) { const d = this.o.d; if (this.olu(ad) || d.bolum < 3) return false; return { alperen: !!d.civi.goz, surucu: !!d.civi.su, berk: !!d.civi.ay, ozan: d.yan.kule >= 4 }[ad] || false; }
  /** Görülmeden: yalnız çığlığı duyulur, dönünce hâli bulunur */
  uzakta(ad) {
    const o = this.o, q = o.kisiler.q[ad], p = q.f.kok.position; if (this.olu(ad)) return; const w = { ad, tur: ad === 'ozan' ? 'bogma' : TUR[ad], x: p.x, z: p.z, xs: p.x, zs: p.z, y: p.y, a: q.f.kok.rotation.y, duz: q.T.kat !== undefined }; if (w.tur !== 'bogma') { this.#hazirla(w); if (w.cek) { w.xs = w.cek.x; w.zs = w.cek.z; } } this.#oldu(w, true); const s = { x: p.x, y: p.y + 1.5, z: p.z }; o.soyle(SOZU[ad], s); o.sonra(1.6, () => o.sesler.o('ciglik_uzun', s, 1)); o.sonra(4.2, () => { if (!o.kon && o.durum === 'oyun') o.soyle('ic_olu1'); }); o.canavar.sinir = Math.min(o.canavar.sinir, 0.35); o.kaydet();
  }
  #bekleyenler(dt) {
    const o = this.o; if (o.d.bolum !== 3 || o.durum !== 'oyun' || this.av) return; for (const ad of ['alperen', 'surucu', 'berk', 'ozan']) {
      if (!this.uygun(ad)) continue; const q = o.kisiler.q[ad], c = o.canavar, P = o.oyuncu.p, uy = o.oyuncu.yeralti ? 99 : ad === 'surucu' ? Math.hypot(P.x - this.Y.degirmen.nok.cark.x, P.z - this.Y.degirmen.nok.cark.z) : q.u ?? 99; this.bek[ad] = (this.bek[ad] || 0) + dt;
      /* çivi alınır alınmaz, oyuncu daha oradayken: ölüm gözünün önünde olur */ const g = { alperen: [1.7, 34], berk: [1.5, 27], surucu: [1.9, 21] }[ad]; if (g && uy < g[1] && this.bek[ad] > g[0] && !c.sahnede && !(c.durum === 'kovala' && c.uzak() < 9) && !o.oyuncu.sak) { const p = q.f.kok.position; if (c.var) c.sil(); this.basla({ ad, p: { x: p.x, y: ad === 'berk' ? zeminY(p.x, p.z) : p.y, z: p.z }, a: q.f.kok.rotation.y, soz: { berk: 'be_ol', alperen: 'alp_ol' }[ad] || null, duz: q.T.kat !== undefined }); return; }
      if (uy < 26 || c.durum === 'av' || (c.durum === 'kovala' && uy < 40)) { this.uz[ad] = 0; continue; } if ((this.uz[ad] = (this.uz[ad] || 0) + dt) > 3.2) this.uzakta(ad);
    }
  }

  // ---------- görüntü ----------
  #yak(f, g) { const c = f.ag.material.color; c.setRGB(lerp(1, 0.13, g), lerp(1, 0.1, g), lerp(1, 0.085, g)); }
  /** Öldürülmekte olan kişi */
  kurban(f, ot) {
    const v = this.av, t = v.t, K = f.kemik, don = (a, x, y, z) => f.don(a, x, y, z), tit = gurultu3(ot * 19, 3, 1), s1 = Math.sin(ot * 17), c1 = Math.cos(ot * 14); f.sifirla(); f.kok.visible = true;
    if (v.tur === 'cark') return this.#carkta(f, v, ot, t > 5.6 ? 0 : 1); if (f.kok.parent !== this.o.dunya.sahne) this.o.dunya.sahne.add(f.kok); f.kok.rotation.set(0, v.a, 0, 'YXZ');
    if (t < 0) { /* yakasından ya da ensesinden sürüklenir: geriye yaslı, ayakları sürünür */ const u = smoothstep(-(v.cek?.sure || 1), -(v.cek?.sure || 1) + 0.25, t), on = v.tur === 'ates' ? -1 : 1; f.kok.position.set(v.x, v.y - 0.1 * u, v.z); don('kalca', 0.34 * u * on, 0, 0); don('gogus', 0.2 * u, tit * 0.3, 0); don('bas', -0.3, tit * 0.6, 0); iki((y, i) => { don('bacak' + y, -0.5 * u + Math.sin(ot * 15 + i) * 0.4, 0, i * 0.12); don('diz' + y, 0.6 + Math.cos(ot * 15 + i) * 0.4, 0, 0); f.uzan(y, i * 0.13, 1.5, 0.34, [i, -0.6, 0], u); }); return; }
    if (v.tur === 'ates') { /* diz üstü çökertilir, göğsü ve başı ateşe bastırılır */ const u = smoothstep(0, 0.34, t), can = 1 - smoothstep(2.6, 3.5, t); this.#ateste(f, v, u, can, ot); this.#yak(f, smoothstep(0.6, 3.4, t)); return; }
    if (v.tur === 'elektrik') { const u = smoothstep(0, 0.45, t), ak = t > 0.5 && t < 3.32 ? 1 : 0, dus = smoothstep(3.34, 3.85, t); this.#yak(f, smoothstep(1.2, 3.3, t) * 0.72); if (dus > 0.98) return this.#oturmus(f, v); const z = gurultu3(ot * 47, 1, 1), z2 = gurultu3(ot * 53, 5, 1); f.kok.position.set(v.x + z * 0.014 * ak, lerp(v.y + 0.36 * u, v.y, dus), v.z + z2 * 0.014 * ak); don('gogus', -0.22 * u + z * 0.08 * ak, z2 * 0.06, 0); don('boyun', -0.4 * u, 0, z * 0.1); don('bas', -0.55 * u + z2 * 0.16 * ak + dus * 1.2, z * 0.22 * ak, 0); iki((y, i) => { don('kol' + y, -0.35 * u + z * 0.12 * ak, 0, i * (1.25 * u - dus * 0.9) + z2 * 0.1 * ak); don('on' + y, -0.45 + z * 0.3 * ak, 0, 0); don('bacak' + y, z2 * 0.14 * ak - dus * 1.2, 0, i * 0.16 * u); don('diz' + y, 0.1 + dus * 1.4, 0, 0); don('ayak' + y, 0.5 * u, 0, 0); }); return; }
    if (v.tur === 'testere') { /* tomruk arabasına yatırılır, bıçağa doğru itilir */ const u = smoothstep(0, 0.4, t), can = 1 - smoothstep(1.7, 2.8, t); this.#tezgahta(f, v.xs + (v.it || 0), v.y + 0.93 * u, v.zs, u, can, ot); return; }
    if (v.tur === 'mezar') { this.#toprakta(f, v, t, ot); return; }
    // boğazından kaldırılır
    if (t < 2.36) {
      const k = smoothstep(0.25, 0.75, t) * KALK, zay = 1 - smoothstep(1.2, 2.05, t), kir = smoothstep(2.03, 2.1, t); f.kok.position.set(v.x, v.y + k + tit * 0.012 * (k > 0.1 ? 1 : 0), v.z); don('gogus', -0.12 + tit * 0.06, 0, tit * 0.05); don('boyun', -0.3 + kir * 0.5, kir * 0.5, kir * 0.5); don('bas', -0.34 + tit * 0.1 + kir * 0.5, tit * 0.2 + kir * 0.7, kir * 0.75);
      iki((y, i) => { const q = i > 0 ? s1 : c1; don('bacak' + y, (-0.18 + q * 0.62 * zay) * (k / KALK), 0, i * 0.07); don('diz' + y, (0.35 + Math.max(0, -q) * 0.9 * zay) * (k / KALK), 0, 0); don('ayak' + y, 0.4 * (k / KALK), 0, 0); don('kol' + y, -0.1, 0, i * 0.12); f.uzan(y, i * 0.075, 1.44 + tit * 0.02, 0.22, [i, -0.7, 0.1], (1 - kir) * smoothstep(0.05, 0.3, t)); }); return;
    }
    const u = clamp((t - 2.36) / 0.3), k = u * u, z = v.duz ? 0 : this.#egim(v.xs, v.zs, v.a); this.#yat(f, v.ad, k, ot, t); f.kok.position.set(v.x, v.y + lerp(KALK, 0.13, k), v.z); f.kok.rotation.set(-B2 * k + z * k, v.a, 0, 'YXZ'); const vur = [3.2, 3.62, 4.05].reduce((e, q) => Math.max(e, 1 - Math.abs(t - q - 0.04) / 0.14), 0); if (vur > 0) don('gogus', 0.22 * vur, vur * 0.12, 0.05);
  }
  #egim(x, z, a) { const hx = x - Math.sin(a) * 1.5, hz = z - Math.cos(a) * 1.5; return clamp(Math.atan2(zeminY(hx, hz) - zeminY(x, z), 1.5), -0.45, 0.45); }
  #ateste(f, c, u, can, ot) { const K = f.kemik, w = (h, a) => gurultu3(ot * h, a, 2) * can; f.kok.position.set(c.x ?? c.xs, c.y, c.z ?? c.zs); f.kok.rotation.set(0, c.a, 0, 'YXZ'); K.kalca.position.y = lerp(K.kalca.position.y, 0.5, u); f.don('kalca', 0.72 * u + w(9, 1) * 0.12, w(8, 2) * 0.2, 0); f.don('bel', 0.42 * u, 0, w(9, 3) * 0.12); f.don('gogus', 0.44 * u + w(11, 4) * 0.14, w(10, 5) * 0.3, 0); f.don('boyun', 0.2 * u, 0, w(12, 6) * 0.3); f.don('bas', 0.25 * u + w(13, 7) * 0.4, w(12, 8) * 0.6 + 0.35 * (1 - can), 0.2 * (1 - can)); iki((y, i) => { f.don('bacak' + y, (-0.55 + i * 0.1) * u, 0, i * 0.14); f.don('diz' + y, 2.02 * u, 0, 0); f.don('ayak' + y, 0.7 * u, 0, 0); f.uzan(y, i * (0.42 + w(14, 9 + i) * 0.2), 0.16 + Math.max(0, w(13, 11 + i)) * 0.7, 0.62 + w(12, 13 + i) * 0.3, [i, 0.4, -0.3], u); }); }
  #oturmus(f, c) { const K = f.kemik; f.kok.position.set(c.x ?? c.xs, c.y, c.z ?? c.zs); f.kok.rotation.set(0, c.a, 0, 'YXZ'); K.kalca.position.y = 0.17; K.kalca.position.z = -0.12; f.don('kalca', -0.2, 0, 0.06); f.don('bel', 0.24, 0, 0.1); f.don('gogus', 0.3, 0.1, 0.08); f.don('boyun', 0.4, 0, 0.18); f.don('bas', 0.5, 0.25, 0.3); f.don('bacakS', -1.42, 0, 0.24); f.don('dizS', 0.12, 0, 0); f.don('bacakR', -1.95, 0, -0.3); f.don('dizR', 1.5, 0, 0); f.don('kolS', -0.1, 0, 0.5); f.don('onS', -0.25, 0, 0); f.don('kolR', -0.35, 0, -0.3); f.don('onR', -0.5, 0, 0); }
  #tezgahta(f, x, y, z, u, can, ot) { const w = (h, a) => gurultu3(ot * h, a, 2) * can; f.kok.position.set(x - 0.75 * u, y, z); f.kok.rotation.set(-B2 * u, -B2, 0, 'YXZ'); f.don('gogus', -0.1 + w(11, 1) * 0.2, 0, w(10, 2) * 0.2); f.don('boyun', 0.1, 0, 0); f.don('bas', -0.1 + w(12, 3) * 0.4, 0.5 * (1 - can) + w(11, 4) * 0.5, 0); iki((y2, i) => { f.don('bacak' + y2, -0.1 + Math.min(0, w(13, 5 + i)) * 1.2, 0, i * (0.16 + 0.1 * (1 - can))); f.don('diz' + y2, 0.2 + Math.max(0, w(14, 7 + i)) * 1.2, 0, 0); f.don('kol' + y2, 0.2 - can * 1.2 + w(12, 9 + i) * 0.8, 0, i * (1.3 - can * 0.6)); f.don('on' + y2, -0.3 + w(13, 11 + i) * 0.7, 0, 0); }); }
  /** Berk: ayaklarından çekilir, tırnaklarıyla toprağa tutunur, geriye bir eli kalır */
  #toprakta(f, v, t, ot) { const in_ = lerp(0, 0.5, smoothstep(0.55, 1.15, t)) + 0.6 * smoothstep(2.15, 2.75, t) + 0.52 * smoothstep(3.7, 4.5, t), can = 1 - smoothstep(4.9, 5.7, t), w = (h, a) => gurultu3(ot * h, a, 2) * can, e = smoothstep(0.7, 1.4, t), son = smoothstep(3.7, 4.4, t); f.kok.position.set(v.x + w(7, 1) * 0.03, v.y - in_, v.z + w(7, 4) * 0.03); f.kok.rotation.set(0.1 * e, v.a, 0, 'YXZ'); f.don('gogus', 0.3 * e - 0.4 * son, w(9, 2) * 0.4, w(8, 3) * 0.2); f.don('bas', -0.45 * e, w(11, 5) * 0.6, 0); iki((y, i) => { const h = v.y - f.kok.position.y; f.uzan(y, i * (0.34 - son * 0.22), i > 0 ? lerp(h + 0.12 + Math.max(0, w(10, 6)) * 0.4, h + 0.5, son) : lerp(h + 0.12 + Math.max(0, w(9, 8)) * 0.5, h - 0.4, son), lerp(0.55, 0.12, son) + w(8, 9 + i) * 0.1, [i, -0.3, -0.4], e); }); }
  /** Ömer: çarkın yüzüne gerili; çark döndükçe başı suya girip çıkar */
  #carkta(f, c, ot, can) { const Q = this.Y.degirmen, g = (this.cg ??= new Group()); if (g.parent !== Q.cark) { Q.cark.add(g); this.kan.yapistir(g, 0.47, 1.1, 0.25, B2, 0.7); this.kan.yapistir(g, 0.48, 0.4, -0.2, B2, 0.55); } g.rotation.x = c.phi; if (f.kok.parent !== g) g.add(f.kok); f.kok.visible = true; f.kok.position.set(0.58, 0.02, 0); f.kok.rotation.set(0, B2, 0, 'YXZ'); const w = (h, a) => gurultu3(ot * h, a, 2) * can, ag = Math.cos(Q.cark.rotation.x + c.phi); f.don('gogus', -0.08 + w(10, 1) * 0.2, w(9, 2) * 0.2, 0); f.don('boyun', (can ? -0.1 : 0.35 * ag), 0, w(11, 3) * 0.3); f.don('bas', can ? -0.3 + w(12, 4) * 0.4 : 0.5 * ag, w(11, 5) * 0.6 + (can ? 0 : 0.3), 0); iki((y, i) => { f.don('kol' + y, -0.12 + w(10, 6 + i) * 0.1, 0, i * 2.15); f.don('on' + y, -0.12 + w(12, 8 + i) * 0.2, 0, 0); f.don('bacak' + y, -0.05 + w(9, 10 + i) * 0.12, 0, i * 0.42); f.don('diz' + y, 0.1 + Math.max(0, w(10, 12 + i)) * 0.4, 0, 0); f.don('ayak' + y, 0.4, 0, 0); }); }
  /** Yerde yatan bedenin duruşu; kişiden kişiye değişir */
  #yat(f, ad, k = 1, ot = 0, t = 99) {
    const h = [...ad].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), y = h & 1 ? 1 : -1, r = ((h >> 3) % 100) / 100, son = t < 9 ? Math.exp(-(t - 2.66) * 2.2) * gurultu3(ot * 9, 1, 2) * 0.25 : 0; f.don('kalca', 0, 0, 0.05 * y); f.don('gogus', -0.06 * k, 0.08 * y * k, 0.07 * y * k); f.don('boyun', 0.1 * k, 0.45 * y * k, 0.1 * k); f.don('bas', 0.05, (0.72 + r * 0.2) * y * k, 0.18 * y * k);
    const S = y > 0 ? 'S' : 'R', R = y > 0 ? 'R' : 'S', i = y > 0 ? 1 : -1; f.don('bacak' + S, -0.08 * k, 0, i * 0.24 * k); f.don('diz' + S, 0.1 * k, 0, 0); f.don('bacak' + R, (-0.62 - r * 0.25) * k, 0, -i * 0.34 * k); f.don('diz' + R, (1.05 + r * 0.3) * k + son, 0, 0); f.don('ayakS', 0.55 * k, 0, 0); f.don('ayakR', 0.55 * k, 0, 0); f.don('kol' + S, -0.16 * k, 0, i * (0.95 + r * 0.4) * k); f.don('on' + S, (-0.35 - r * 0.5) * k + son, 0, 0); f.don('kol' + R, (-2.25 - r * 0.5) * k, 0, -i * 0.55 * k); f.don('on' + R, -0.7 * k, 0, 0);
  }
  /** Yerinde kalan ceset */
  ceset(f, ad) {
    const c = this.olu(ad), A = this.o.dunya.araba.sasi, S = this.o.dunya.sahne, k = f.kok; if (c?.bagaj) { /* bagaja tıkıştırılmış: Ömer'in yattığı gibi, ama cansız */ if (k.parent !== A) A.add(k); f.sifirla(); k.position.set(-1.0, 0.6, -1.36); k.rotation.set(0, Math.PI, B2 + 0.1, 'YXZ'); f.don('kalca', 0.12, 0, 0); f.don('bel', 0.3, 0, -0.1); f.don('gogus', 0.32, 0.2, -0.1); f.don('boyun', -0.2, -0.5, 0.2); f.don('bas', -0.45, -0.9, 0.35); iki((y, s) => { f.don('bacak' + y, -1.8 + s * 0.16, 0, s * 0.05); f.don('diz' + y, 2.0 + s * 0.1, 0, 0); f.don('kol' + y, s > 0 ? -1.75 : -0.7, 0, s * 0.3); f.don('on' + y, s > 0 ? -0.25 : -1.2, 0, 0); }); return; }
    if (c?.tur === 'cark') { f.sifirla(); return this.#carkta(f, c, 0, 0); } if (k.parent !== S) S.add(k); if (!c || c.x === undefined) { k.visible = false; return; } f.sifirla(); this.#yak(f, c.tur === 'ates' ? 1 : c.tur === 'elektrik' ? 0.72 : 0);
    if (c.tur === 'ates') return this.#ateste(f, c, 1, 0, 0); if (c.tur === 'elektrik') return this.#oturmus(f, c); if (c.tur === 'testere') return this.#tezgahta(f, c.x + 0.95, c.y, c.z, 1, 0, 0); if (c.tur === 'mezar') return this.#toprakta(f, c, 99, 0);
    this.#yat(f, ad); k.position.set(c.x, c.y + 0.13, c.z); k.rotation.set(-B2 + (c.duz ? 0 : this.#egim(c.x, c.z, c.a)), c.a, 0, 'YXZ');
  }
  /** Bertuğ'un duruşu */
  #katil(f, ot) {
    const v = this.av; if (!v) return; const t = v.t, K = f.kemik, sar = gurultu3(ot * 23, 4, 1), bakis = (g) => { f.don('boyun', 0.1, 0, 0.15); f.don('bas', 0.1 + sar * 0.08 - g * 0.3, sar * 0.1, 0.35 + g * 0.2); };
    if (v.tur === 'mezar') { /* yalnız kolları topraktan çıkar */ const u = smoothstep(0.24, 0.36, t); f.don('bas', -0.6, 0, 0.3); iki((y, i) => f.uzan(y, i * 0.17, lerp(1.2, 1.74, u) + sar * 0.02, 0.05, [i, 0.4, -0.5], 1)); return; }
    if (v.tur === 'cark') { /* omzunun üstünden döner */ const u = smoothstep(4.5, 4.9, t); f.don('gogus', 0.14, 0.4 * u, 0.04); f.don('boyun', 0.12, 0.7 * u, 0.2); f.don('bas', 0.16 + sar * 0.05, 0.75 * u, 0.6 - 0.2 * u); return; }
    if (v.tur === 'ates') { const u = smoothstep(0, 0.34, t), geri = smoothstep(3.9, 4.4, t); f.don('gogus', lerp(0.1, 0.62, u) * (1 - geri), 0, 0); f.don('kalca', 0.2 * u * (1 - geri), 0, 0); bakis(geri); iki((y, i) => { f.uzan(y, i * 0.09, lerp(lerp(1.46, 0.62, u), 0.95, geri) + sar * 0.02 * (1 - geri), lerp(lerp(0.52, 0.86, u), 0.3, geri), [i, -0.6, -0.2], 1); f.don('bacak' + y, (-0.25 - i * 0.2) * u * (1 - geri), 0, i * 0.1); f.don('diz' + y, 0.5 * u * (1 - geri), 0, 0); }); return; }
    if (v.tur === 'elektrik') { const u = smoothstep(0, 0.45, t), geri = smoothstep(3.3, 3.7, t), ak = t > 0.5 && t < 3.3 ? 1 : 0; f.don('gogus', 0.12 + gurultu3(ot * 41, 2, 1) * 0.07 * ak, 0, 0); bakis(geri); iki((y, i) => f.uzan(y, i * 0.075, lerp(lerp(1.44, 1.78, u), 0.98, geri), lerp(0.62, 0.24, geri), [i, -0.7, -0.2], 1)); return; }
    if (v.tur === 'testere') { const cek = t < 0, it = smoothstep(0.6, 1.3, t), geri = smoothstep(3.6, 4.4, t); f.don('gogus', cek ? 0.15 : lerp(0.3, 0.55, it) * (1 - geri), 0, 0); f.don('kalca', cek ? 0 : 0.14 * (1 - geri), 0, 0); bakis(geri); iki((y, i) => f.uzan(y, i * (cek ? 0.08 : 0.24), cek ? 1.46 : lerp(1.02, 0.95, geri), cek ? 0.55 : lerp(0.66, 0.28, geri), [i, -0.6, -0.2], 1)); return; }
    const k = t < 0 ? 0 : smoothstep(0.25, 0.75, t) * KALK, c = smoothstep(2.36, 2.66, t), cok = smoothstep(2.7, 3.05, t), kalk = smoothstep(4.35, 5.0, t); f.don('gogus', -0.08 * (1 - c) + 0.5 * c * (1 - kalk * 0.6), 0, sar * 0.05); f.don('boyun', 0.1 + 0.2 * cok * (1 - kalk), 0, 0.15 * (1 - cok)); f.don('bas', 0.12 + sar * 0.08 - kalk * 0.35, sar * 0.1, 0.42 * (1 - cok) * smoothstep(0.8, 1.8, t) + kalk * 0.5);
    if (cok > 0.01) { const u = cok * (1 - kalk * 0.45); K.kalca.position.y = lerp(K.kalca.position.y, 0.42, u); f.don('kalca', 0.5 * u, 0, 0); iki((y, i) => { f.don('bacak' + y, -1.95 * u, 0, i * 0.42 * u); f.don('diz' + y, 2.15 * u, 0, 0); f.don('ayak' + y, -0.2 * u, 0, 0); }); }
    const vur = (a) => { let e = 0; for (const [q, w] of [[3.2, 1], [3.62, -1], [4.05, 1]]) if (w === a) { const s = t - q; if (s > -0.32 && s < 0.2) e = Math.max(e, s < 0 ? smoothstep(-0.32, -0.08, s) : 1 - s / 0.2); } return e; }; iki((y, i) => { const e = vur(i), oy = cok > 0.5 ? lerp(0.24, 1.25, e) + kalk * 0.12 : lerp(1.44 + k, 0.4, c), oz = cok > 0.5 ? 0.46 : lerp(0.57, 0.8, c); f.uzan(y, i * (cok > 0.5 ? 0.2 : 0.07), oy + sar * 0.01, oz, [i, -0.7, -0.2], 1); });
  }
}
