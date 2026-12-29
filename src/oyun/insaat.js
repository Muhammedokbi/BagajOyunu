// Yapı ustası: yerel koordinatta kutu, silindir, duvar ve kapı koyar; çarpışmayı dünya koordinatında kaydeder.
import { Group, Mesh, BoxGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry, IcosahedronGeometry, ExtrudeGeometry, Shape, MeshStandardMaterial, DoubleSide, Vector3, CanvasTexture, SRGBColorSpace } from 'three';
import { dokuPisir, AHSAP_GLSL, TAS_GLSL, SAC_GLSL, KABUK_GLSL } from '../yardimci/pisir.js';
import { kaynastir } from '../yardimci/sdf.js';
import { KATMAN } from '../efekt/ortak.js';
import { modelTak } from './model.js';
import { gurultu3 } from '../yardimci/matematik.js';

export function yapiMalzemeleri(renderer) {
  const pbr = (glsl, guc, ek) => { const d = dokuPisir(renderer, 512, glsl, { guc }), m = new MeshStandardMaterial({ map: d.renk, normalMap: d.normal, envMapIntensity: 0.4, ...ek }); m.normalScale.set(1.2, 1.2); return m; };
  const duz = (color, roughness = 0.7, metalness = 0, ek = {}) => new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.5, ...ek });
  return {
    ahsap: pbr(AHSAP_GLSL, 2.6, { roughness: 0.74 }), acik: pbr(AHSAP_GLSL, 2.2, { roughness: 0.7, color: 0xffd9b0 }), tas: pbr(TAS_GLSL, 4, { roughness: 0.82 }), sac: pbr(SAC_GLSL, 5, { roughness: 0.55, metalness: 0.35, side: DoubleSide }), kutuk: pbr(KABUK_GLSL, 4, { roughness: 0.8 }),
    demir: duz(0x1d1c1b, 0.45, 0.8), pas: duz(0x3a1d10, 0.75, 0.4), koyu: duz(0x0c0b0a, 0.8), bez: duz(0x2c3325, 0.95, 0, { side: DoubleSide }), bez2: duz(0x3b2a1c, 0.95, 0, { side: DoubleSide }), kagit: duz(0x9a917c, 0.9), cuval: duz(0x6b5a3f, 0.97), kirmizi: duz(0x5e120b, 0.6), sari: duz(0x7a5b14, 0.55), cam: duz(0x0a0e12, 0.08, 0.2, { envMapIntensity: 2 }), krom: duz(0xb9bcc0, 0.25, 1), pirinc: duz(0x8a6a2c, 0.35, 0.9), toprak: duz(0x241a11, 0.95), kemik: duz(0xb8ab8e, 0.7), mermer: duz(0x47453f, 0.88), tugla: pbr(TAS_GLSL, 3.5, { roughness: 0.85, color: 0xd98a66 }), beton: duz(0x4c4a46, 0.9), ampul: new MeshStandardMaterial({ color: 0x241c10, emissive: 0xffc070, emissiveIntensity: 0 }), kor: new MeshStandardMaterial({ color: 0x080302, emissive: 0xff4a10, emissiveIntensity: 0 }),
  };
}
/** Metreye göre döşenen kutu */
function kutuGeo(w, h, d, o = 0.5) { const g = new BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < u.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); let a, b; if (ax > 0.5) { a = z; b = y; } else if (ay > 0.5) { a = d > w ? x : z; b = d > w ? z : x; } else { a = x; b = y; } u.setXY(i, a * o + 0.37, b * o + 0.13); } return g; }

export class Insaat {
  constructor(sahne, carp, mal, x, y, z, yon = 0) { this.kok = new Group(); this.kok.position.set(x, y, z); this.kok.rotation.y = yon; sahne.add(this.kok); Object.assign(this, { carp, M: mal, x, y, z, yon, c: Math.cos(yon), s: Math.sin(yon) }); this.kapilar = []; }
  /** Yerelden dünyaya */
  d(x, z) { return [this.x + x * this.c + z * this.s, this.z - x * this.s + z * this.c]; }
  v(x, y, z) { const [a, b] = this.d(x, z); return new Vector3(a, this.y + y, b); }
  #kat(m, x, y, z, { rx = 0, ry = 0, rz = 0, golge = true, ust = this.kok }) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = golge; m.receiveShadow = true; ust.add(m); return m; }
  kutu(mat, w, h, d, x, y, z, o = {}) { const m = this.#kat(new Mesh(kutuGeo(w, h, d, o.olcek), this.M[mat] ?? mat), x, y, z, o); if (o.carp !== false) { const [a, b] = this.d(x, z); m.userData.carp = this.carp.kutu(a, b, w / 2, d / 2, this.yon + (o.ry || 0), this.y + y - h / 2, this.y + y + h / 2, { gor: o.gor !== false, tur: o.tur, gecit: o.gecit }); } return m; }
  boru(mat, r0, r1, h, x, y, z, o = {}) { const g = new CylinderGeometry(r0, r1, h, o.yan ?? 12, 1, o.acik ?? false); const m = this.#kat(new Mesh(g, this.M[mat] ?? mat), x, y, z, o); if (o.carp) { const [a, b] = this.d(x, z); m.userData.carp = this.carp.daire(a, b, Math.max(r0, r1), { y0: this.y + y - h / 2, y1: this.y + y + h / 2, tur: 'nesne' }); } return m; }
  levha(mat, w, h, x, y, z, o = {}) { return this.#kat(new Mesh(new PlaneGeometry(w, h), this.M[mat] ?? mat), x, y, z, o); }
  /** Dolu çuval: altı yayvan, dikişli köşeler, ağzı iple bağlı. boy 0.74 m, yerel x boyunca */
  cuval(mat, x, y, z, { ry = 0, rz = 0, bagli = true } = {}) {
    if (Insaat.model?.esya?.cuval0) { const G = this.grup(x, y, z, ry); G.rotation.z = rz; modelTak(Insaat.model.esya, bagli ? (Math.round(x * 7 + z * 3) & 1 ? 'cuval0' : 'cuval2') : 'cuval1', G, Insaat.MM); return G; }
    const g = new SphereGeometry(1, 34, 22), p = g.attributes.position, us = (v, q) => Math.sign(v) * Math.abs(v) ** q, t = x * 7.1 + z * 3.3; for (let i = 0; i < p.count; i++) { let a = us(p.getX(i), 0.62), b = us(p.getY(i), 0.72), c = us(p.getZ(i), 0.66); const uc = Math.abs(a) ** 5; b *= 1 - uc * 0.45; c *= 1 - uc * 0.16; if (b < 0) b *= 0.8; const q = 1 + 0.05 * gurultu3(a * 2.1 + t, b * 2.1, c * 2.1) + 0.03 * gurultu3(a * 6 + t, b * 6, c * 6); p.setXYZ(i, a * 0.37 * q, (b * 0.215 + 0.012 * Math.sin(a * 5 + t)) * q + 0.012 * Math.abs(c) * Math.sin(a * 23), c * 0.25 * q); }
    g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.6, u.getY(i) * 0.8); const G = this.grup(x, y, z, ry); G.rotation.z = rz; const m = new Mesh(g, this.M[mat] ?? mat); G.add(m); if (bagli) { const b = new Mesh(new CylinderGeometry(0.075, 0.028, 0.1, 12), this.M[mat] ?? mat), ip = new Mesh(new CylinderGeometry(0.034, 0.034, 0.022, 12), this.M.koyu); b.rotation.z = -Math.PI / 2; b.position.set(0.415, 0.03, 0); ip.rotation.z = Math.PI / 2; ip.position.set(0.375, 0.03, 0); G.add(b, ip); } G.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return G;
  }
  /** Üçgen alınlık: taban eni, yüksekliği, kalınlığı */
  ucgen(mat, en, h, kal, x, y, z, o = {}) { const s = new Shape(); s.moveTo(-en / 2, 0); s.lineTo(en / 2, 0); s.lineTo(0, h); s.closePath(); const g = new ExtrudeGeometry(s, { depth: kal, bevelEnabled: false }); g.translate(0, 0, -kal / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.5, u.getY(i) * 0.5); return this.#kat(new Mesh(g, this.M[mat] ?? mat), x, y, z, o); }
  kure(mat, r, x, y, z, o = {}) { const g = o.tas ? new IcosahedronGeometry(r, 1) : new SphereGeometry(r, o.yan ?? 16, o.kat ?? 10, 0, Math.PI * 2, 0, o.yarim ? Math.PI / 2 : Math.PI); const m = this.#kat(new Mesh(g, this.M[mat] ?? mat), x, y, z, o); if (o.olc) m.scale.set(...o.olc); if (o.carp) { const [a, b] = this.d(x, z); this.carp.daire(a, b, r * (o.olc ? Math.max(o.olc[0], o.olc[2]) : 1) * 0.9, { y0: this.y + y - r, y1: this.y + y + r * (o.olc?.[1] ?? 1), tur: 'nesne', gor: o.gor !== false }); } return m; }
  /** Kırma çatı: mahya x boyunca. w: boy, d: en, y: saçak yüksekliği */
  cati(mat, w, d, y, aci, tasma = 0.45, kal = 0.07, o = {}) { const t = Math.tan(aci), h = (d / 2) * t, L = (d / 2 + tasma) / Math.cos(aci), zc = (d / 2 + tasma) / 2, yc = y + h - zc * t; for (const s of [1, -1]) { this.kutu(mat, w + tasma * 2, kal, L, 0, yc + kal, s * zc, { rx: s * aci, carp: false, ...o }); this.kutu('ahsap', w + tasma * 2 - 0.1, 0.04, L - 0.05, 0, yc - 0.01, s * zc, { rx: s * aci, carp: false }); } return y + h; }
  /** Saklanılan dolabın önü ve içi. (x,z): ön yüzün ortası, y: taban, yon: ön yüzün baktığı açı (0: +z) */
  dolapYuzu(mat, x, y, z, w, h, d, yon = 0, ar = 0.15) {
    const c = Math.cos(yon), s = Math.sin(yon), g = (w - ar) / 2, yer = (u, v) => [x + u * c + v * s, z - u * s + v * c]; for (const q of [-1, 1]) { const [a, b] = yer(q * (ar + g) / 2, 0.016); this.kutu(mat, g, h, 0.03, a, y + h / 2, b, { ry: yon, carp: false }); const [e, f] = yer(q * (ar / 2 + 0.05), 0.045); this.kutu('demir', 0.02, 0.12, 0.03, e, y + h * 0.52, f, { ry: yon, carp: false }); }
    { const [a, b] = yer(0, 0.003); this.levha('koyu', ar + 0.02, h, a, y + h / 2, b, { ry: yon, golge: false }); } const ic = this.M[mat]; for (const [u, v, en, a] of [[-w / 2 + 0.02, -d / 2, d, Math.PI / 2], [w / 2 - 0.02, -d / 2, d, -Math.PI / 2], [0, -d + 0.03, w, 0]]) { const [e, f] = yer(u, v); this.levha(ic, en, h + 0.1, e, y + h / 2, f, { ry: yon + a, golge: false }); }
  }
  /** Ayrı kalan hareketli parça için alt grup */
  grup(x, y, z, ry = 0) { const g = new Group(); g.position.set(x, y, z); g.rotation.y = ry; this.kok.add(g); return g; }
  taban(x, z, hx, hz, y, tur = 'ahsap', ry = 0) { const [a, b] = this.d(x, z); this.carp.duzlem(a, b, hx, hz, this.yon + ry, this.y + y, { tur }); }
  /** Açıklıklı duvar. acik: [{u0,u1,y0,y1}] duvar boyunca metre */
  duvar(mat, x0, z0, x1, z1, y0, h, kal, acik = [], o = {}) {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = Math.atan2(-uz, ux), koy = (a, b, c, e, gecit) => { if (b - a < 0.01 || e - c < 0.01) return; const m = (a + b) / 2; this.kutu(mat, b - a, e - c, kal, x0 + ux * m, y0 + (c + e) / 2, z0 + uz * m, { ry, gecit, ...o }); };
    const l = acik.slice().sort((a, b) => a.u0 - b.u0); let u = 0; for (const q of l) { koy(u, q.u0, 0, h); koy(q.u0, q.u1, 0, q.y0 ?? 0); koy(q.u0, q.u1, q.y1, h, q.gecit); u = q.u1; } koy(u, L, 0, h);
  }
  /** Menteşeli kapı: (x,z) menteşe, en, yönü yerel açı; ac() çağrılınca döner */
  kapi(mat, x, z, w, h, yon, { y = 0, aci = 1.75, kilitli = false } = {}) {
    const g = new Group(); g.position.set(x, y, z); g.rotation.y = yon; this.kok.add(g); const m = new Mesh(kutuGeo(w, h, 0.055), this.M[mat]); m.position.set(w / 2, h / 2, 0); m.castShadow = m.receiveShadow = true; const k = new Mesh(new BoxGeometry(0.1, 0.025, 0.13), this.M.demir); k.position.set(w - 0.1, h * 0.48, 0); for (const t of [0.25, 0.75]) { const b = new Mesh(kutuGeo(w * 0.92, 0.11, 0.075), this.M[mat]); b.position.set(w / 2, h * t, 0); g.add(b); } g.add(m, k);
    const o = { g, yon, w, h, aci, a: 0, hedef: 0, kilitli, orta: null, carp: null, ses: 0 }, yer = () => { const t = o.yon - o.a * o.aci, cx = x + Math.cos(t) * w / 2, cz = z - Math.sin(t) * w / 2, [a, b] = this.d(cx, cz); if (!o.carp) o.carp = this.carp.kutu(a, b, w / 2, 0.05, this.yon + t, this.y + y, this.y + y + h, { tur: 'kapi' }); o.orta = new Vector3(a, this.y + y + 1.05, b); };
    yer(); o.guncelle = (dt) => { const e = o.a; o.a += Math.sign(o.hedef - o.a) * Math.min(Math.abs(o.hedef - o.a), dt * 1.9); if (e !== o.a) g.rotation.y = o.yon - o.a * o.aci; o.carp.pasif = o.a > 0.12; }; o.degistir = () => { o.hedef = o.hedef ? 0 : 1; }; this.kapilar.push(o); return o;
  }
  bitir() { kaynastir(this.kok, Mesh); this.kok.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = o.parent !== this.kok; o.updateMatrix(); } }); return this; }
}
/** Tuvale çizilen doku: tabela, kâğıt, mezar taşı yazısı */
export function yaziDokusu(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 6; return t; }
export const DAR = '"Barlow Condensed","Arial Narrow",sans-serif', DUZ = '"Barlow",system-ui,sans-serif';
/** Direk üstünde yön okları: [[metin, açı(derece, dünya)], ...] */
export function yonTabelasi(ins, x, z, oklar) {
  const E = Insaat.model?.esya; if (E) { // Blender'dan gelen direk ve ok tahtaları; yazı iki yüze ayrı basılır
    const yz = (metin, arka) => { const t = yaziDokusu(512, 104, (g) => { g.clearRect(0, 0, 512, 104); g.fillStyle = '#e9dfc2'; g.font = `700 78px ${DAR}`; g.textBaseline = 'middle'; g.textAlign = arka ? 'right' : 'left'; g.fillText(metin, arka ? 498 : 14, 56, 470); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 120; i++) { g.globalAlpha = 0.5; g.fillRect((i * 97) % 512, (i * 41) % 104, 5 + (i % 7) * 5, 1.6); } }); return new MeshStandardMaterial({ map: t, alphaTest: 0.35, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.03 }); };
    const dg = ins.grup(x, 0, z, (x * 7.3 + z) % 1); modelTak(E, 'direk', dg, Insaat.MM); oklar.forEach(([metin, aci], i) => { const a = -aci * Math.PI / 180, y = 1.88 - i * 0.27, g = ins.grup(x, y, z, a); const o = new Group(); o.position.set(0.42, 0, 0.07); o.rotation.z = ((i * 1.7 + x) % 1 - 0.5) * 0.05; g.add(o); modelTak(E, 'ok', o, Insaat.MM); for (const s of [1, -1]) { const p = new Mesh(new PlaneGeometry(0.86, 0.175), yz(metin, s < 0)); p.position.set(-0.03, 0, s * 0.0172); if (s < 0) p.rotation.y = Math.PI; p.receiveShadow = true; o.add(p); }
      const [bx, bz] = ins.d(x + Math.cos(a) * 0.42 + Math.sin(a) * 0.07, z - Math.sin(a) * 0.42 + Math.cos(a) * 0.07); ins.carp.kutu(bx, bz, 0.51, 0.03, ins.yon + a, ins.y + y - 0.11, ins.y + y + 0.11, { gor: false, tur: 'tabela' }); }); const [px, pz] = ins.d(x, z); ins.carp.kutu(px, pz, 0.05, 0.05, ins.yon, ins.y - 0.05, ins.y + 2.05, { gor: false }); return;
  }
  const yuz = (metin, arka) => { const t = yaziDokusu(512, 112, (g) => { g.fillStyle = '#3a2c1c'; g.fillRect(0, 0, 512, 112); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(0,0,0,${0.05 + (k % 7) * 0.02})`; g.fillRect((k * 97) % 512, (k * 31) % 112, 60 + (k % 5) * 40, 2); } g.fillStyle = '#e6dcc0'; g.font = `700 74px ${DAR}`; g.textBaseline = 'middle'; g.textAlign = arka ? 'right' : 'left'; g.fillText(metin, arka ? 446 : 30, 60, 390); const u = (q) => (arka ? 512 - q : q); g.beginPath(); g.moveTo(u(468), 26); g.lineTo(u(500), 56); g.lineTo(u(468), 86); g.fill(); }); return new MeshStandardMaterial({ map: t, roughness: 0.8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.02 }); };
  ins.kutu('ahsap', 0.1, 2.1, 0.1, x, 1.0, z, { gor: false }); oklar.forEach(([metin, aci], i) => {
    const g = ins.grup(x, 1.88 - i * 0.27, z, -aci * Math.PI / 180), M = ins.M.ahsap, k = new Mesh(new BoxGeometry(1.02, 0.22, 0.035), [M, M, M, M, yuz(metin, false), yuz(metin, true)]); k.position.set(0.42, 0, 0.07); k.castShadow = true; g.add(k); { const a = -aci * Math.PI / 180, [bx, bz] = ins.d(x + Math.cos(a) * 0.42 + Math.sin(a) * 0.07, z - Math.sin(a) * 0.42 + Math.cos(a) * 0.07); ins.carp.kutu(bx, bz, 0.51, 0.03, ins.yon + a, ins.y + 1.88 - i * 0.27 - 0.11, ins.y + 1.88 - i * 0.27 + 0.11, { gor: false, tur: 'tabela' }); } // iki yüz de okunur, ok hep aynı yeri gösterir
  });
}
export { KATMAN };
