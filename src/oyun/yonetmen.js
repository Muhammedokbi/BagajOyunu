// Gerilim yönetmeni: canavarın ne zaman ortaya çıkacağını, ne zaman dinleneceğini, küçük ürpertileri ve zıplatan anları seçer.
// Zıplatan anlar öldürmez: bir an görünür, bağırır, yok olur. Aralıklarını zorluk ve sinir belirler.
import { Vector3 } from 'three';
import { SINIR, zeminY, dereUzak } from './harita.js';
import { clamp, lerp, smoothstep, gurultu3 } from '../yardimci/matematik.js';

const ara = (a, b) => a + Math.random() * (b - a);
export class Yonetmen {
  constructor(oyun) { this.o = oyun; this.acik = false; this.sakin = 40; this.gerilim = 0; this.t = 0; this.urperti = 25; this.gorunen = 0; this.ayar = { sakin: [45, 80], yakin: [22, 34], sure: [70, 110] }; this.cik = 0; this.kovalamaT = 0; this.son = ''; this.sicT = 70; this.sic = null; this.sonSic = ''; }
  /** Bölüme göre tempo */
  tempo(a) { Object.assign(this.ayar, a); }
  dinlen(s) { this.sakin = Math.max(this.sakin, s); }
  ac(v, sakin = null) { this.acik = v; if (sakin !== null) this.sakin = sakin; if (!v && this.o.canavar.var && !this.o.canavar.sahnede) this.o.canavar.sil(); }
  aramaBitti() { this.cik = Math.max(this.cik, 0) * 0.5; }
  /** Canavarın dolaşacağı nokta: oyuncunun çevresinde ama tam üstünde değil */
  gezNoktasi(uzaklas = false) { const O = this.o.oyuncu.p, [a, b] = uzaklas ? [24, 36] : [this.ayar.yakin[0] * 0.35, this.ayar.yakin[1] * 0.75]; return this.o.nokta(O.x, O.z, a, b); }

  adim(dt) {
    const o = this.o, c = o.canavar, O = o.oyuncu, d = c.uzak(); this.t += dt;
    const h = c.durum === 'kovala' ? 1 : c.var && !c.sahnede ? clamp(1 - (d - 4) / 24) * (0.45 + c.fark * 0.5) : c.sahnede && c.gorunur ? clamp(1 - (d - 3) / 18) * 0.8 : 0; this.gerilim = lerp(this.gerilim, Math.max(h, this.zorla || 0), 1 - Math.exp(-dt * (h > this.gerilim ? 2.6 : 0.5))); O.fener.titre = clamp((this.gerilim - 0.52) * 1.5) * (c.var && d < 15 ? 1 : 0.25);
    if (c.durum === 'kovala') this.kovalamaT += dt; else this.kovalamaT = Math.max(0, this.kovalamaT - dt * 0.5);
    this.sicT -= dt * (1 + c.sinir * 0.6); if (this.sic) return this.#sicraAdim(dt); if (this.golge) return this.#golgeAdim(dt); if (this.sicT < 0 && this.uygunAn() && (this.sicB = (this.sicB || 0) - dt) < 0) { this.sicB = 1.5; if (this.sicra()) return; } if (!this.acik && !c.var && !c.sahnede && this.o.d.bolum <= 2 && this.o.gorev.b.bagaj) this.#urpert(dt); if (!this.acik || c.sahnede) return;
    if (o.camide) { if (c.var && c.durum !== 'kac') c.kacis(25); return; } /* camiye giremez, uzaklaşır */ if (!c.var) { this.sakin -= dt * o.zor.tempo; if (this.sakin <= 0) this.cikar(); else this.#urpert(dt); return; }
    this.cik -= dt; const G = this.ayar;
    if (c.durum === 'dolas') { if (this.cik <= 0 && d > 13 && !o.goruyorMu(c.p)) { c.sil(); this.sakin = ara(...G.sakin); } else if (d > G.yakin[1] + 22 && !o.goruyorMu(c.p)) { const n = o.nokta(O.p.x, O.p.z, ...G.yakin, { gizli: true }); if (n) c.koy(n[0], n[1]); } }
    // uzun kovalamacanın sonunda soluk payı
    if (c.durum === 'kovala' && this.kovalamaT > 24 * o.zor.ara * (1 - (o.merhamet || 0) * 0.15) && d > 6) { this.kovalamaT = 0; c.gec('ara', { merkez: c.p.clone(), sure: 7, fark: 0.2 }); this.cik = 8; }
  }
  cikar(ek = {}) { const o = this.o, O = o.oyuncu.p; if (o.canavar.sahnede) return false; if (o.camide) { this.sakin = 8; return false; } const n = o.nokta(O.x, O.z, ...(ek.yakin || this.ayar.yakin), { gizli: true }) || o.nokta(O.x, O.z, 18, 40, { gizli: true }); if (!n) { this.sakin = 6; return false; } o.canavar.koy(n[0], n[1], null, 'dolas'); const g = this.gezNoktasi(); if (g) o.canavar.hedef.set(g[0], 0, g[1]); this.cik = ara(...this.ayar.sure) * (o.zor.kal || 1); o.sesler.o('ciglik_uzak', o.canavar.p, 0.8); if (ek.duy) o.canavar.duy(O.x, O.z, 90); return true; }

  // ---------- zıplatan anlar ----------
  /** Şimdi zıplatılabilir mi: oyuncu serbest, ortada başka olay yok */
  uygunAn() { const o = this.o, c = o.canavar, O = o.oyuncu; return o.durum === 'oyun' && !o.camide && !c.var && !c.sahnede && !this.golge && !this.sic && !O.sak && !O.yuk && !o.kon && !o.olum.av && !o.gorev.kusat && !(this.zorla > 0) && o.d.bolum > 1 && o.d.bolum < 6 && !(o.gorev.bs) && o.tutma <= 0; }
  /** Kapı, harita, saklanma yeri gibi yerlerden çağrılır: olasılıkla ve yalnız vakti gelmişse */
  belki(tur, p, ek) { return this.sicT < 25 && Math.random() < p && this.uygunAn() ? this.sicra(tur, ek) : false; }
  sicra(tur, ek = {}) {
    const o = this.o, O = o.oyuncu, c = o.canavar, y = O.yaw, fx = -Math.sin(y), fz = -Math.cos(y), acik = (m, h = 1.4) => o.carp.isin(O.kafa.x, O.p.y + h, O.kafa.z, fx, 0, fz, m + 0.3) > m; if (!tur) { const l = O.yeralti ? ['yuz', 'arka', 'yuz'] : ['yuz', 'sark', 'gecis', 'gecis', 'arka']; tur = l[Math.floor(Math.random() * l.length)]; if (tur === this.sonSic) tur = l[Math.floor(Math.random() * l.length)]; }
    const s = { tur, t: 0, a: y }; if (tur === 'yuz') { if (!acik(1.3)) return false; s.sure = 0.5; } else if (tur === 'sark') { const Y = o.dunya.yer; if (!acik(1.7) || Object.values(Y).some((q) => q.ins && Math.hypot(O.p.x - q.ins.x, O.p.z - q.ins.z) < 9)) return false; s.sure = 1.05; } else if (tur === 'gecis') { if (!acik(8) || O.p.y > zeminY(O.p.x, O.p.z) + 1) return false; const m = 6.5 + Math.random() * 2, yn = Math.random() < 0.5 ? 1 : -1; s.sure = 1.15; s.x = O.p.x + fx * m; s.z = O.p.z + fz * m; s.dx = -fz * yn; s.dz = fx * yn; } else if (tur === 'arka') { /* arkasında durur, dönünce yüz yüze */ s.sure = 7; s.x = O.p.x - fx * 1.15; s.z = O.p.z - fz * 1.15; if (!o.carp.bos(s.x, s.z, 0.25, O.p.y, 1.6)) return false; } else if (tur === 'kapi') { s.sure = 0.62; s.x = ek.x; s.z = ek.z; s.y = ek.y; }
    this.sic = s; this.sonSic = tur; this.sicT = ara(80, 150) * o.zor.sicra; c.sahnede = true; c.gorunur = true; c.durum = 'bekle'; c.hiz = 0; c.emekler = tur === 'gecis' ? true : undefined; if (tur === 'arka') o.sesler.o('nefes_o', { x: s.x, y: O.p.y + 0.6, z: s.z }, 0.7); else this.#carp(tur === 'gecis' ? 0.6 : 1); this.#sicraAdim(0); return true;
  }
  #carp(g) { const o = this.o, O = o.oyuncu; o.sesler.cal('sicrama', g); O.sars += 1.3 * g; O.fener.titre = 1; if (g > 0.8) { o.silah.beyaz = 0.28; O.soluk = Math.min(O.soluk, 0.75); } this.gerilim = 1; o.sicrama = (o.sicrama || 0) + 1; }
  #sicraAdim(dt) {
    const o = this.o, O = o.oyuncu, c = o.canavar, s = this.sic; s.t += dt; const f = (m) => [O.p.x - Math.sin(O.yaw) * m, O.p.z - Math.cos(O.yaw) * m], yuz = (fg, t) => { const k = smoothstep(0, 0.12, s.t); fg.uzan('S', 0.16, 1.5, 0.52, [0.6, -0.8, 0], k); fg.uzan('R', -0.16, 1.46, 0.52, [-0.6, -0.8, 0], k); fg.don('gogus', 0.2, gurultu3(t * 25, 2, 1) * 0.15, 0); fg.don('bas', -0.1 + gurultu3(t * 31, 5, 1) * 0.28, gurultu3(t * 27, 8, 1) * 0.4, 0.2 + gurultu3(t * 29, 3, 1) * 0.35); };
    if (s.tur === 'yuz') { const [x, z] = f(lerp(1.25, 0.72, smoothstep(0, 0.22, s.t))); c.p.set(x, O.p.y - (1.66 - O.goz), z); c.yon = O.yaw; c.sahne = { poz: 'sahne', goz: 0.5, uygula: yuz }; }
    else if (s.tur === 'sark') { const [x, z] = f(1.15), in_ = smoothstep(0, 0.13, s.t), cik = smoothstep(0.8, 1.05, s.t); c.p.set(x, O.p.y + O.goz + 1.62 + (1 - in_) * 1.6 + cik * 2.2, z); c.yon = O.yaw; c.sahne = { poz: 'sahne', goz: 0.5, uygula: (fg, t) => { fg.kok.rotation.set(0, c.yon, Math.PI + Math.sin(t * 5) * 0.09); fg.don('kolS', -2.85 + gurultu3(t * 9, 1, 1) * 0.2, 0, 0.16); fg.don('kolR', -2.7 + gurultu3(t * 9, 6, 1) * 0.2, 0, -0.2); fg.don('bas', -0.1, gurultu3(t * 24, 3, 1) * 0.4, gurultu3(t * 22, 9, 1) * 0.4); fg.don('bacakR', -0.9, 0, -0.1); fg.don('dizR', 1.6, 0, 0); } }; }
    else if (s.tur === 'gecis') { const u = (s.t / s.sure) * 2 - 1, m = u * 6.2; c.p.x = s.x + s.dx * m; c.p.z = s.z + s.dz * m; c.p.y = O.yeralti ? -40 : zeminY(c.p.x, c.p.z); c.yon = Math.atan2(s.dx, s.dz); c.hiz = 10.8; c.evre += dt * 34; c.emek = 1; c.sahne = { poz: 'kos', goz: 0.3 }; if ((s.ad = (s.ad || 0) - dt) < 0) { s.ad = 0.19; o.sesler.o('dort_ayak', c.p, 1); } }
    else if (s.tur === 'arka') { const don = Math.cos(Math.atan2(s.x - O.p.x, s.z - O.p.z) - O.yaw - Math.PI); c.p.set(s.x, O.yeralti ? -40 : o.carp.zemin(s.x, s.z, O.p.y + 0.3, zeminY(s.x, s.z)).y, s.z); c.yon = Math.atan2(O.p.x - s.x, O.p.z - s.z); c.sahne = { poz: 'sahne', goz: 0.4, uygula: s.gor ? yuz : (fg) => fg.don('bas', 0.1, 0, 0.6) }; const u = Math.hypot(O.p.x - s.x, O.p.z - s.z); if (!s.gor && don > 0.62 && u < 3.4) { s.gor = true; s.t = 0; s.sure = 0.55; this.#carp(1); } else if (!s.gor && u > 4.2) { this.sicT = 30; s.sure = 0; } }
    else { c.p.set(s.x, s.y, s.z); c.yon = Math.atan2(O.p.x - s.x, O.p.z - s.z); c.sahne = { poz: 'sahne', goz: 0.5, uygula: yuz }; }
    if (s.t >= s.sure || o.durum !== 'oyun') { const g = s.tur !== 'arka' || s.gor; this.sic = null; c.sahnede = false; c.sahne = null; c.emekler = undefined; c.sil(); if (g && s.tur !== 'gecis') { O.fener.guc = 0; O.fener.titre = 1; o.sonra(0.35, () => o.sesler.cal('kalp', 1)); } }
  }

  /** Canavar yokken: dal çıtırtısı, fısıltı, sisin ucunda bir an görünen gölge */
  #urpert(dt) {
    this.urperti -= dt; const o = this.o, O = o.oyuncu; if (this.urperti > 0 || o.durum !== 'oyun' || O.sak) return; this.urperti = ara(17, 38);
    const arka = (d, k = 0.7) => { const a = O.yaw + ara(-k, k); return new Vector3(O.p.x + Math.sin(a) * d, O.p.y + 1.2, O.p.z + Math.cos(a) * d); }; const l = O.yeralti ? ['fisilti', 'damla', 'tas_dus', 'cocuk', 'golge'] : ['dal', 'dal', 'fisilti', 'baykus', 'adimlar', 'golge', 'golge', 'telsiz', 'inilti']; let s = l[Math.floor(Math.random() * l.length)]; if (s === this.son) s = l[Math.floor(Math.random() * l.length)]; this.son = s;
    if (s === 'golge') { if (!this.#golge()) this.urperti = 4; } else if (s === 'telsiz') { if (o.d.bayrak.telsizde && !o.d.bayrak.telfis && !o.kon) { o.d.bayrak.telfis = true; o.soyle('telfis'); } else if (o.d.bayrak.telsizde) o.sesler.cal('telsiz_fisilti', 0.55); } else if (s === 'adimlar') { let i = 0; const p = arka(5, 0.4), f = () => { if (i++ < 4 && o.durum === 'oyun') { o.sesler.o('o_adim', p, 0.5); setTimeout(f, 430 + Math.random() * 60); } }; f(); } else o.sesler.o(s, arka(s === 'baykus' || s === 'inilti' ? 26 : 7), s === 'fisilti' ? 0.55 : 0.8);
  }
  #golge() { // bakılan yönün kenarında, sisin içinde duran beyaz siluet
    const o = this.o, O = o.oyuncu, c = o.canavar; for (let i = 0; i < 14; i++) { const a = O.yaw + Math.PI + ara(0.28, 0.6) * (Math.random() < 0.5 ? 1 : -1), d = O.yeralti ? ara(7, 12) : ara(16, 23), x = O.p.x + Math.sin(a) * d, z = O.p.z + Math.cos(a) * d; if (x < SINIR.x0 + 8 || x > 2 || Math.abs(z) > 140 || (!O.yeralti && dereUzak(x, z) < 4)) continue; const y = O.yeralti ? -40 : zeminY(x, z); if (Math.abs(y - O.p.y) > 5 || !o.carp.bos(x, z, 0.35, y, 1.6) || !o.carp.gorus(O.kafa.x, O.kafa.y, O.kafa.z, x, y + 1.4, z)) continue; c.koy(x, z, y, 'bekle'); c.sahnede = true; c.sahne = { poz: 'bak' }; this.golge = 0.001; this.golgeSure = ara(2.4, 4.5); return true; } return false; }
  #golgeAdim(dt) { const o = this.o, O = o.oyuncu, c = o.canavar; this.golge += dt; const a = Math.atan2(c.p.x - O.p.x, c.p.z - O.p.z) - O.yaw - Math.PI, gor = Math.cos(a) > 0.8; if (gor) this.gorunen += dt; if (this.gorunen > 0.9 || this.golge > this.golgeSure * 2.4 || c.uzak() < 8 || (this.golge > this.golgeSure && !gor)) { if (this.gorunen > 0.35) { o.sesler.cal('vurus', 0.35); O.fener.titre = 1; } this.golge = 0; this.gorunen = 0; c.sahnede = false; c.sahne = null; c.sil(); } }
  /** Sahne ya da yükleme öncesi temizlik */
  sifirla() { this.golge = 0; this.sic = null; this.sicT = Math.max(this.sicT, 45); this.gorunen = 0; this.zorla = 0; const c = this.o.canavar; c.sahnede = false; c.sahne = null; c.gorunur = true; c.emekler = undefined; c.oyalan = null; c.sil(); }
}
