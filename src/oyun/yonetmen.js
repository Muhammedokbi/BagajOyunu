// Gerilim yönetmeni: canavarın ne zaman ortaya çıkacağını, ne zaman dinleneceğini ve küçük ürpertileri seçer.
import { Vector3 } from 'three';
import { SINIR, zeminY, dereUzak } from './harita.js';
import { clamp, lerp } from '../yardimci/matematik.js';

const ara = (a, b) => a + Math.random() * (b - a);
export class Yonetmen {
  constructor(oyun) { this.o = oyun; this.acik = false; this.sakin = 40; this.gerilim = 0; this.t = 0; this.urperti = 25; this.gorunen = 0; this.ayar = { sakin: [45, 80], yakin: [22, 34], sure: [70, 110] }; this.cik = 0; this.kovalamaT = 0; this.son = ''; }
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
    if (this.golge) return this.#golgeAdim(dt); if (!this.acik && !c.var && !c.sahnede && this.o.d.bolum <= 2 && this.o.gorev.b.bagaj) this.#urpert(dt); if (!this.acik || c.sahnede) return;
    if (!c.var) { this.sakin -= dt * o.zor.tempo; if (this.sakin <= 0) this.cikar(); else this.#urpert(dt); return; }
    this.cik -= dt; const G = this.ayar;
    if (c.durum === 'dolas') { if (this.cik <= 0 && d > 13 && !o.goruyorMu(c.p)) { c.sil(); this.sakin = ara(...G.sakin); } else if (d > G.yakin[1] + 22 && !o.goruyorMu(c.p)) { const n = o.nokta(O.p.x, O.p.z, ...G.yakin, { gizli: true }); if (n) c.koy(n[0], n[1]); } }
    // uzun kovalamacanın sonunda soluk payı
    if (c.durum === 'kovala' && this.kovalamaT > 24 * o.zor.ara * (1 - (o.merhamet || 0) * 0.15) && d > 6) { this.kovalamaT = 0; c.gec('ara', { merkez: c.p.clone(), sure: 7, fark: 0.2 }); this.cik = 8; }
  }
  cikar(ek = {}) { const o = this.o, O = o.oyuncu.p, n = o.nokta(O.x, O.z, ...(ek.yakin || this.ayar.yakin), { gizli: true }) || o.nokta(O.x, O.z, 18, 40, { gizli: true }); if (!n) { this.sakin = 6; return false; } o.canavar.koy(n[0], n[1], null, 'dolas'); const g = this.gezNoktasi(); if (g) o.canavar.hedef.set(g[0], 0, g[1]); this.cik = ara(...this.ayar.sure); o.sesler.o('ciglik_uzak', o.canavar.p, 0.8); if (ek.duy) o.canavar.duy(O.x, O.z, 90); return true; }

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
  sifirla() { this.golge = 0; this.gorunen = 0; this.zorla = 0; const c = this.o.canavar; c.sahnede = false; c.sahne = null; c.gorunur = true; c.emekler = undefined; c.oyalan = null; c.sil(); }
}
