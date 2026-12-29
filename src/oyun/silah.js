// O'nu durduran ve ürküten şeyler: okunan dua, kısa çifte, atılan taşlar. Taşı O da atar.
import { Group, Mesh, CylinderGeometry, BoxGeometry, TorusGeometry, IcosahedronGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, Vector3 } from 'three';
import { zeminY } from './harita.js';
import { clamp, gurultu3 } from '../yardimci/matematik.js';
import { aletYap } from './model.js';

/** Euzü besmele. Tuş basılı kaldıkça harf harf aydınlanır */
export const DUA = ['Eûzü billâhi mineşşeytânirracîm', 'Bismillâhirrahmânirrahîm'];
const OKUMA = { hikaye: 1.3, korku: 2, kabus: 2.8 }, BEKLE = { hikaye: 18, korku: 40, kabus: 75 }, COKER = { hikaye: 2, korku: 2, kabus: 1.6 }, UZAK = { hikaye: 75, korku: 38, kabus: 22 }, SAPMA = { hikaye: 1.5, korku: 0.85, kabus: 0.6 }, SONER = { hikaye: 0, korku: 0.3, kabus: 0.7 };
const ara = (a, b) => a + Math.random() * (b - a), _v = new Vector3();

/** Kısa çifte: namlular -Z yönünde, kabza yerel (0, -0.05, 0.045) */
export function tufekYap() {
  const h = aletYap('tufek'); if (h) return h;
  const g = new Group(), celik = new MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.85, roughness: 0.36 }), agac = new MeshStandardMaterial({ color: 0x4a2412, roughness: 0.5 }), k = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  for (const s of [-1, 1]) { k(new CylinderGeometry(0.0132, 0.0142, 0.46, 18), celik, s * 0.0142, 0.036, -0.27, Math.PI / 2); k(new CylinderGeometry(0.0105, 0.0105, 0.004, 16), new MeshStandardMaterial({ color: 0x020202, roughness: 1 }), s * 0.0142, 0.036, -0.4995, Math.PI / 2); k(new CylinderGeometry(0.0155, 0.0155, 0.012, 18), celik, s * 0.0142, 0.036, -0.492, Math.PI / 2); const h = k(new BoxGeometry(0.007, 0.03, 0.011), celik, s * 0.0135, 0.06, 0.028, 0.5); h.castShadow = false; }
  k(new BoxGeometry(0.008, 0.007, 0.45), celik, 0, 0.0495, -0.27); k(new BoxGeometry(0.052, 0.046, 0.125), celik, 0, 0.026, 0.0); const f = k(new CylinderGeometry(0.024, 0.019, 0.21, 16), agac, 0, 0.016, -0.175, Math.PI / 2); f.scale.set(1.08, 1, 0.8);
  k(new BoxGeometry(0.031, 0.128, 0.044), agac, 0, -0.05, 0.05, -0.36); k(new CylinderGeometry(0.0175, 0.0215, 0.05, 14), agac, 0, -0.106, 0.071, -0.36); k(new TorusGeometry(0.021, 0.0032, 8, 18, Math.PI * 1.1), celik, 0, 0.0, 0.0, 0, Math.PI).rotation.y = Math.PI / 2; k(new BoxGeometry(0.005, 0.02, 0.006), celik, 0, -0.008, 0.004, 0.3); return g;
}
function tasYap(i, m) { const g = new IcosahedronGeometry(0.066, 2), p = g.attributes.position; for (let n = 0; n < p.count; n++) { const x = p.getX(n), y = p.getY(n), z = p.getZ(n), k = 1 + 0.4 * gurultu3(x * 11 + i * 9, y * 11, z * 11) + 0.12 * gurultu3(x * 40, y * 40 + i, z * 40); p.setXYZ(n, x * k * 1.15, y * k * 0.82, z * k); } g.computeVertexNormals(); const q = new Mesh(g, m); q.castShadow = true; q.visible = false; q.frustumCulled = false; return q; }

export class Silahlar {
  constructor(oyun) {
    this.o = oyun; const D = oyun.dunya, S = D.sahne, m = new MeshStandardMaterial({ color: 0x6f695e, roughness: 0.88 });
    this.tas = Array.from({ length: 7 }, (_, i) => { const q = { m: tasYap(i, m), v: new Vector3(), d: 0, t: 0, onun: false }; S.add(q.m); return q; }); this.sira = 0;
    this.lamba = D.lamba({ poz: new Vector3(0, -99, 0), renk: 0xffb468, guc: 0, menzil: 24, hale: 0.16, titrek: 0, oncelik: 4 });
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = (i / 26) * 34, px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, q = x.createRadialGradient(px, py, 0, px, py, 28); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); } const dk = new CanvasTexture(c);
    this.duman = Array.from({ length: 5 }, (_, i) => { const q = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: dk, color: 0x23262c, transparent: true, opacity: 0, depthWrite: false })); q.visible = false; q.userData = { t: 9, v: new Vector3(), i }; S.add(q); return q; });
    this.sifirla();
  }
  sifirla() { for (const q of this.tas) { q.d = 0; q.m.visible = false; } this.duaO = 0; this.duaB = 0; this.birak = false; this.okur = false; this.sersem = 0; this.dolT = 0; this.atesT = -99; this.vurT = -99; this.karT = ara(50, 90); this.bosT = 0; this.beyaz = 0; this.kan = 0; if (this.o.oyuncu) this.o.oyuncu.agir = 1; }
  /** Tüfek elde durabilir mi */
  get hazir() { const o = this.o, B = o.d.bayrak, O = o.oyuncu; return !!B.tufek && (o.d.mermi > 0 || this.dolT > 0) && !O.yuk && !O.sak; }

  adim(dt, g) {
    const o = this.o, O = o.oyuncu, c = o.canavar; this.sersem = Math.max(0, this.sersem - dt); this.dolT = Math.max(0, this.dolT - dt); this.#dua(dt, g); this.#tufek(dt, g); this.#karanliktan(dt);
    O.agir = (this.sersem > 0 ? 0.55 : 1) * (this.duaO > 0 ? 0.5 : 1); if (c.var && !c.sahnede && c.durum === 'kovala' && c.uzak() < 22) o.ogret('dua', 'Dua', 'T tuşunu basılı tutun. Okunurken Bertuğ yaklaşamaz, bitince çöküp kaçar.', 'Dua düğmesini basılı tutun. Okunurken Bertuğ yaklaşamaz, bitince çöküp kaçar.');
  }

  // ---------- dua ----------
  #dua(dt, g) {
    const o = this.o, z = o.d.zorluk, e = this.duaO; this.duaB = Math.max(0, this.duaB - dt); if (this.birak && !g.dua) this.birak = false; let bas = !!g.dua && !this.birak; if (bas && o.oyuncu.sak) bas = false;
    if (bas && this.duaB > 0) { if (g.vur.has('dua')) o.bildir('Dua', `${Math.ceil(this.duaB)} saniye sonra yeniden okunur.`); bas = false; }
    this.duaO = bas ? Math.min(1, e + dt / (OKUMA[z] || 2.7)) : Math.max(0, e - dt * 1.5); if (this.okur && !bas && e > 0.1 && this.duaB <= 0) this.duaB = 5; this.okur = bas; o.sesler.dongu('dua', bas ? o.oyuncu.kafa : null, 0.35 + this.duaO * 0.65);
    if (this.duaO >= 1) { this.duaO = 0; this.birak = true; this.duaB = BEKLE[z] || 65; this.#duaBitti(COKER[z] || 5.5); }
  }
  #duaBitti(sure) { const o = this.o, c = o.canavar; o.sesler.cal('dua_bitti', 1); this.beyaz = Math.max(this.beyaz, 0.34); o.yonetmen.dinlen(UZAK[o.d.zorluk] || 38); this.duaSon = o.t; if (c.var && !c.sahnede && c.uzak() < 30) c.sustur(sure); else if (!o.gorev.urkut('dua')) c.var || o.bildir('Dua', 'Orman sustu. Bir süre yaklaşamaz.'); }

  // ---------- tüfek ----------
  #tufek(dt, g) {
    const o = this.o, O = o.oyuncu, d = o.d; if (!d.bayrak.tufek) return; this.bosT = o.secili ? 0 : this.bosT + dt; if (!(g.vur.has('tufek') || (g.vur.has('tetik') && this.bosT > 0.5 && o.eller.sec === 'tufek'))) return; if (O.sak) return; if (O.yuk) return o.bildir('Tüfek', 'Eller dolu. Önce beden yere bırakılmalı.'); if (this.dolT > 0) return;
    if (d.mermi <= 0) { o.sesler.cal('tik2', 1); return o.bildir('Tüfek', 'Fişeği bitti.'); } const kalk = o.eller.sec === 'tufek' && o.eller.kaldir > 0.7 ? 0.05 : 0.3; o.eller.tut('tufek'); this.dolT = 1.1; o.sonra(kalk, () => this.#ates());
  }
  #ates() {
    const o = this.o, O = o.oyuncu, d = o.d, c = o.canavar; if (o.durum !== 'oyun' || d.mermi <= 0) return; d.mermi--; this.atesT = o.t; o.eller.tepme = 1.7; o.sesler.cal('tufek', 1); O.sars += 0.9; O.pitch = Math.min(1.2, O.pitch + 0.045); this.beyaz = Math.max(this.beyaz, 0.22); o.gurultu(O.p, 46);
    const p = O.kafa, y = O.yon; this.lamba.poz.copy(p).addScaledVector(y, 0.9); this.lamba.guc = 4; this.duman.forEach((q) => { const u = q.userData, s = ara(0.6, 1); u.t = 0; q.position.copy(p).addScaledVector(y, 0.72 + u.i * 0.07); q.position.y -= 0.13; q.position.x -= Math.cos(O.yaw) * 0.12; q.position.z += Math.sin(O.yaw) * 0.12; u.v.copy(y).multiplyScalar(s * (0.5 + u.i * 0.22)); u.v.y += 0.12; q.rotation.z = u.i * 1.3; });
    if (d.mermi > 0 && d.mermi % 2 === 0) { this.dolT = 2.2; o.sonra(0.75, () => { o.sesler.cal('tufek_dol', 0.9); }); }
    // saçma dar bir huniyle gider; duvarın ardını vurmaz, sürgülü kapının ardını ürkütür
    const h = _v.set(c.p.x - p.x, c.p.y + (c.poz === 'kos' && c.emek > 0.5 ? 0.6 : 1.05) - p.y, c.p.z - p.z), m = h.length(), cs = c.var && c.gorunur ? h.dot(y) / (m || 1) : -1, sap = Math.acos(clamp(cs, -1, 1)); if (cs > 0 && m < 28 && sap < 0.07 + 0.62 / Math.max(1.5, m) && o.carp.gorus(p.x, p.y, p.z, c.p.x, c.p.y + 1, c.p.z)) { this.vurT = o.t; if (!c.sahnede) c.vuruldu(o.zor.fisek * 1.1); return; }
    if (o.gorev.urkut('tufek', p, y)) return; if (cs > 0.2 && m < 16 && !c.sahnede && c.durum === 'kovala') { c.sende = 0.8; o.sesler.o('hirilti', c.p, 1); }
  }

  // ---------- taşlar ----------
  /** Yiğit'in attığı taş: sesi başka yere çeker */
  at(p, v) { this.#firlat(p, v, false); }
  #firlat(p, v, onun) { const q = this.tas[this.sira++ % this.tas.length]; q.m.position.copy(p); q.v.copy(v); q.d = 1; q.t = 0; q.onun = onun; q.m.visible = true; q.m.scale.setScalar(onun ? 1.35 : 0.8); return q; }
  /** a noktasından b noktasına T saniyede düşen atış */
  #yay(a, b, T, onun) { return this.#firlat(a, new Vector3((b.x - a.x) / T, (b.y - a.y) / T + 4.9 * T, (b.z - a.z) / T), onun); }
  /** Bertuğ'un attığı taş */
  onunTasi(p, yon) { const o = this.o, O = o.oyuncu, a = new Vector3(p.x + Math.sin(yon) * 0.4, p.y + 1.72, p.z + Math.cos(yon) * 0.4), T = clamp(Math.hypot(O.p.x - a.x, O.p.z - a.z) / 16, 0.42, 1.3), s = SAPMA[o.d.zorluk] || 0.85, r = Math.sqrt(Math.random()) * s, w = Math.random() * 6.28, on = T * ara(0.6, 1.1); this.#yay(a, new Vector3(O.p.x + O.hiz.x * on + Math.cos(w) * r, O.p.y + O.boy * 0.68, O.p.z + O.hiz.z * on + Math.sin(w) * r), T, true); o.sesler.o('tas_ucus', a, 1); o.ogret('tas_at', 'Bertuğ taş atıyor', 'Yana kaçın. Değen taş yavaşlatır, feneri de söndürebilir.'); }
  /** Ortada yokken karanlıktan gelen taş: değmez, yanına düşer */
  #karanliktan(dt) {
    const o = this.o, O = o.oyuncu, c = o.canavar; if (!o.yonetmen.acik || c.sahnede || O.sak || O.yeralti || o.dunya.hava.sis < 0.02 || c.durum === 'kovala' || o.oto || Math.abs(O.p.y - zeminY(O.p.x, O.p.z)) > 1.2) return; if ((this.karT -= dt) > 0) return; this.karT = ara(80, 150) / o.zor.tempo;
    for (let i = 0; i < 12; i++) { const w = O.yaw + Math.PI + ara(-1.5, 1.5), m = ara(13, 18), x = O.p.x + Math.sin(w) * m, z = O.p.z + Math.cos(w) * m, y = zeminY(x, z) + 1.5; if (!o.carp.gorus(x, y, z, O.p.x, O.p.y + 1.4, O.p.z)) continue; const T = m / 14, e = Math.random() * 6.28, r = ara(1.1, 1.9), bx = O.p.x + O.hiz.x * T + Math.cos(e) * r, bz = O.p.z + O.hiz.z * T + Math.sin(e) * r; this.#yay(new Vector3(x, y, z), new Vector3(bx, zeminY(bx, bz) + 0.05, bz), T, true); o.sesler.o('tas_ucus', { x, y, z }, 0.9); o.sonra(T + 0.9, () => o.sesler.o('fisilti', { x, y, z }, 0.9)); return; } this.karT = 6;
  }
  #degdi() { const o = this.o, O = o.oyuncu; this.sersem = 1.5; O.sars += 1.15; O.yaw += ara(-0.1, 0.1); O.pitch -= 0.06; o.sesler.cal('tas_vur', 1); this.kan = 0.5; O.fener.titre = 1; if (O.fener.acik && Math.random() < (SONER[o.d.zorluk] ?? 0.3)) o.sonra(0.25, () => { O.fener.acik = false; o.sesler.cal('tik2', 0.6); o.ogret('sondu', 'Fener söndü', 'F tuşuyla yeniden yakın.', 'Fener düğmesiyle yeniden yakın.'); }); }
  /** Her durumda ilerler: uçan taş havada kalmaz */
  ucur(dt) {
    const o = this.o, O = o.oyuncu, c = o.canavar; for (const q of this.tas) { if (q.d !== 1) continue; const p = q.m.position, ex = p.x, ez = p.z; q.t += dt; q.v.y -= 9.8 * dt; p.addScaledVector(q.v, dt); q.m.rotation.x += dt * 9; q.m.rotation.z += dt * 5; if (q.t > 6) { q.d = 0; q.m.visible = false; continue; }
      if (q.onun && !O.sak && Math.hypot(p.x - O.p.x, p.z - O.p.z) < 0.4 && p.y > O.p.y + 0.1 && p.y < O.p.y + O.boy + 0.12) { q.onun = false; q.v.set(-q.v.x * 0.14, 0.6, -q.v.z * 0.14); this.#degdi(); continue; }
      if (!q.onun && c.var && !c.sahnede && q.t > 0.05 && Math.hypot(p.x - c.p.x, p.z - c.p.z) < 0.45 && p.y > c.p.y && p.y < c.p.y + 1.8) { q.v.multiplyScalar(-0.12); o.sesler.o('hirilti', c.p, 1); if (['dolas', 'suphe', 'ara'].includes(c.durum)) { c.sonGor.copy(O.p); c.fark = 1; } }
      const e = { x: p.x, z: p.z }, k = o.carp.coz(e, 0.05, p.y - 0.5, 1); if (k && k.tur !== 'sinir') { p.x = ex; p.z = ez; q.v.x *= -0.2; q.v.z *= -0.2; o.sesler.o('tas_dus', p, 0.8); }
      const z = o.carp.zemin(p.x, p.z, p.y + 0.3, O.yeralti ? -40 : zeminY(p.x, p.z)).y; if (p.y <= z + 0.045) { p.y = z + 0.045; q.d = 2; o.sesler.o('tas_dus', p, 1); if (!q.onun) c.duy(p.x, p.z, 24, 'tas'); else if (Math.hypot(p.x - O.p.x, p.z - O.p.z) < 3) O.sars += 0.16; } }
  }
  /** Çizim: elde duran tüfek, namlu ışığı, duman */
  gorunum(dt) {
    const o = this.o, e = o.eller; if (o.durum === 'oyun') { if (!e.sec && !o.elde && this.hazir) e.tut('tufek'); else if (e.sec === 'tufek' && !this.hazir) e.tut(o.elde); } if (this.dolT > 0.35 && this.dolT < 1.5 && o.t - this.atesT > 0.6 && e.sec === 'tufek') e.kaldir = Math.min(e.kaldir, 0.62);
    this.beyaz *= Math.exp(-dt * 7); this.kan *= Math.exp(-dt * 1.6); if (this.kan < 0.01) this.kan = 0; if (this.beyaz < 0.004) this.beyaz = 0;
    this.lamba.guc *= Math.exp(-dt * 24); if (this.lamba.guc < 0.01) this.lamba.guc = 0; for (const q of this.duman) { const u = q.userData; u.t += dt; q.visible = u.t < 1.5; if (!q.visible) continue; q.position.addScaledVector(u.v, dt); u.v.multiplyScalar(Math.exp(-dt * 1.8)); q.quaternion.copy(o.dunya.kam.quaternion); q.scale.setScalar(0.16 + u.t * 0.75); q.material.opacity = 0.34 * clamp(u.t * 12) * clamp(1 - u.t / 1.5) ** 1.5; }
  }
}
