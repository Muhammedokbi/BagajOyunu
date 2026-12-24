// Birinci şahıs oyuncu: yürüme, koşma, eğilme, soluk, adım sesi, el feneri ve saklanma.
import { Vector3 } from 'three';
import { zeminY, dereUzak, suY, patikaUzak } from './harita.js';
import { clamp, lerp, gurultu3 } from '../yardimci/matematik.js';

export const HIZ = { yuru: 2.3, kos: 4.75, egil: 1.25, tasi: 1.3 };
const _v = new Vector3();

export class Oyuncu {
  constructor(carp) {
    this.carp = carp; this.p = new Vector3(); this.hiz = new Vector3(); this.yaw = 0; this.pitch = 0; this.goz = 1.66; this.egik = false; this.soluk = 1; this.yorgun = false; this.adimE = 0; this.salla = 0; this.dusus = 0; this.boyun = 0; this.sars = 0; this.sak = null; this.sakT = 0; this.yuk = false; this.nefes = 1; this.tutuyor = false; this.kilit = false; this.yuzey = 'orman'; this.kafa = new Vector3(); this.yon = new Vector3(0, 0, -1);
    this.fener = { acik: true, sarj: 1, titre: 0, guc: 0, y: 0, p: 0, uyum: 1 }; this.toplamYol = 0; this.duragan = 0; this.kosuyor = false; this.ses = () => {}; this.gurultu = () => {};
  }
  koy(x, z, yaw = this.yaw, y = null) { this.p.set(x, y ?? zeminY(x, z), z); this.yaw = yaw; this.pitch = 0; this.hiz.set(0, 0, 0); this.sak = null; this.fener.y = yaw; this.fener.p = 0; this.goz = 1.66; this.kafayiHesapla(); }
  get yeralti() { return this.p.y < -20; }
  get boy() { return this.egik ? 0.98 : 1.62; }
  kafayiHesapla() { const c = Math.cos(this.pitch); this.yon.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); if (this.sak) { const g = this.sak.geri || 0; this.kafa.copy(this.sak.goz); this.kafa.x += Math.sin(this.yaw) * g; this.kafa.z += Math.cos(this.yaw) * g; /* dolapta baş, kapak aralığının çevresinde döner */ } else this.kafa.set(this.p.x, this.p.y + this.goz, this.p.z); return this.kafa; }
  bakAci(h, hiz = 1, dt = 0.016) { // bir noktaya yumuşakça dön
    _v.subVectors(h, this.kafa); const y = Math.atan2(-_v.x, -_v.z), p = Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), k = 1 - Math.exp(-dt * hiz * 6); let d = y - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * k; this.pitch += (p - this.pitch) * k; return Math.abs(d);
  }

  adim(dt, g, ortam) {
    const f = this.fener;
    if (!this.kilit) { this.yaw += g.yaw; this.pitch = clamp(this.pitch + g.pitch, -1.42, 1.38); if (this.sak) { let d = this.yaw - this.sak.yon; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw = this.sak.yon + clamp(d, -this.sak.don, this.sak.don); this.pitch = clamp(this.pitch, -0.55, 0.5); } }
    // saklanınca nefes
    if (this.sak) { this.sakT += dt; { const once = this.tutuyor; this.nefesKilit = Math.max(0, (this.nefesKilit || 0) - dt); this.tutuyor = g.nefes && this.nefes > 0.02 && !this.nefesBitti && !this.nefesKilit; if (this.tutuyor) { if (!once) this.nefes = Math.max(0.03, this.nefes - 0.07); this.nefes = Math.max(0, this.nefes - dt / 13); if (this.nefes <= 0.02) this.nefesBitti = true; } else { if (once) { this.nefesKilit = 0.9; this.verN = (this.verN || 0) + 1; } /* bırakınca soluk verilir: duyulur, hemen yeniden tutulamaz */ if (!this.nefesKilit) this.nefes = Math.min(1, this.nefes + dt / 6); if (this.nefes > 0.45) this.nefesBitti = false; } } this.hiz.multiplyScalar(0); this.kosuyor = false; this.#fenerAdim(dt, ortam); this.kafayiHesapla(); this.soluk = Math.min(1, this.soluk + dt * 0.12); this.duragan += dt; this.sars *= Math.exp(-dt * 6); return; }
    if (g.vur.has('egil') && !this.yuk) this.#egil(); if (g.vur.has('fener')) { f.acik = !f.acik; this.ses(f.acik ? 'tik1' : 'tik2', 0.5); }

    const ist = Math.hypot(g.x, g.y) > 0.08, kos = g.kos && g.y > 0.25 && !this.yorgun && !this.yuk && ist && !(this.agir < 0.95); if (kos && this.egik) this.#egil(); this.kosuyor = kos && !this.egik && !this.kilit;
    let v = this.yuk ? HIZ.tasi : this.kosuyor ? HIZ.kos : this.egik ? HIZ.egil : HIZ.yuru; if (g.y < -0.1) v *= 0.72; v *= this.agir ?? 1; const su = this.yuzey === 'su'; if (su) v *= 0.72; if (this.yorgun && !this.yuk && !this.egik) v = g.kos && g.y > 0.25 && ist ? 3.3 : v * 0.9; // tükenince de tempolu gidilir
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), hx = this.kilit ? 0 : (g.x * c - g.y * s) * v, hz = this.kilit ? 0 : (-g.x * s - g.y * c) * v, k = 1 - Math.exp(-dt * (ist ? 9 : 12)); this.hiz.x = lerp(this.hiz.x, hx, k); this.hiz.z = lerp(this.hiz.z, hz, k);
    const o = _v.set(this.p.x + this.hiz.x * dt, 0, this.p.z + this.hiz.z * dt); this.carp.coz(o, 0.3, this.p.y, this.boy); const yol = Math.hypot(o.x - this.p.x, o.z - this.p.z); this.p.x = o.x; this.p.z = o.z; this.toplamYol += yol; this.duragan = yol / dt > 0.3 ? 0 : this.duragan + dt;
    // yükseklik
    const t = this.yeralti ? -40 : zeminY(this.p.x, this.p.z), z = this.carp.zemin(this.p.x, this.p.z, this.p.y, t); if (z.y >= this.p.y - 0.42) { this.p.y += clamp(z.y - this.p.y, -dt * 4.5, dt * 4.5); this.dusus = 0; } else { this.dusus = Math.min(9, this.dusus + 11 * dt); this.p.y = Math.max(z.y, this.p.y - this.dusus * dt); if (this.p.y === z.y && this.dusus > 3) { this.ses('dus', 0.7); this.sars += 0.4; this.dusus = 0; } }
    this.yuzey = z.tur || (Math.abs(this.p.x) < 3.3 && !this.yeralti ? 'asfalt' : !this.yeralti && dereUzak(this.p.x, this.p.z) < 3.4 && this.p.y < suY(this.p.z) + 0.02 ? 'su' : !this.yeralti && patikaUzak(this.p.x, this.p.z) < 1 ? 'toprak' : 'orman');
    // soluk
    const h = yol / dt; if (this.kosuyor && h > 2.5) this.soluk = Math.max(0, this.soluk - dt / 10.5); else this.soluk = Math.min(1, this.soluk + dt * (h < 0.4 ? 0.16 : 0.1)); if (this.soluk <= 0.002) this.yorgun = true; if (this.soluk > 0.38) this.yorgun = false; this.nefes = Math.min(1, this.nefes + dt / 5);
    // adımlar: gürültü yarıçapı canavarın duyduğu uzaklık
    const en = this.kosuyor ? 1.62 : this.egik ? 1.05 : 1.32; this.adimE += yol / en; if (this.adimE >= 1) { this.adimE -= 1; this.sag = !this.sag; const g0 = this.kosuyor ? 1 : this.egik ? 0.16 : this.yuk ? 0.75 : 0.5; this.ses('adim_' + this.yuzey, g0, { sag: this.sag }); this.gurultu((this.kosuyor ? 17 : this.egik ? 1.6 : 6.5) * (su ? 1.6 : this.yuzey === 'orman' ? 1.1 : 1)); }
    this.goz = lerp(this.goz, this.egik ? 1.0 : 1.66, 1 - Math.exp(-dt * 9)); this.salla = lerp(this.salla, clamp(h / 4.9), 1 - Math.exp(-dt * 7)); this.#fenerAdim(dt, ortam); this.kafayiHesapla(); this.sars *= Math.exp(-dt * 4.5);
  }
  #egil() { if (this.egik) { const y = this.carp.bos(this.p.x, this.p.z, 0.26, this.p.y, 1.62); if (!y) return; } this.egik = !this.egik; this.ses('kumas', 0.3); }
  #fenerAdim(dt, ortam) {
    const f = this.fener; if (f.acik && f.sarj > 0) { f.sarj = Math.max(0, f.sarj - (dt / 520) * (ortam.pilHizi || 1) * (ortam.isikta ? 9 : 1)); if (f.sarj <= 0) { this.ses('tik2', 0.6); ortam.pilBitti?.(); } }
    const az = f.sarj < 0.12 ? 0.55 + 0.45 * gurultu3(ortam.t * 5, 2, 7) : 1, tit = f.titre > 0 && gurultu3(ortam.t * 21, 9, 2) < lerp(-1, 0.35, f.titre) ? 0.05 : 1, h = f.acik && !this.sak ? az * tit * (this.yuk ? 0.42 : 1) * (f.sarj <= 0 ? 0.42 : lerp(0.62, 1, clamp(f.sarj * 3))) : 0; // boş pil: zayıf ve titrek ama büsbütün sönmez
    f.guc = lerp(f.guc, h, 1 - Math.exp(-dt * 38));
    const k = 1 - Math.exp(-dt * 11); let d = this.yaw - f.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.y += d * k; f.p += (this.pitch - f.p) * k;
  }
  /** Kameranın son hali: baş sallanması, soluk, sarsıntı */
  kamera(t, azSars) { const a = azSars ? 0.25 : 1, e = (this.adimE + (this.sag ? 1 : 0)) * Math.PI, w = this.sak ? 0 : this.salla * a, gz = this.sak ? 0.22 : 1, n = (1 - this.soluk) * a * gz, s = Math.min(1.4, this.sars) * a * gz; _v.copy(this.kafa); _v.y += Math.abs(Math.sin(e)) * 0.052 * w - 0.026 * w + Math.sin(t * 1.5) * 0.006 * a * gz + Math.sin(t * 3.4) * 0.012 * n; const c = Math.cos(this.yaw), q = Math.sin(this.yaw), x = Math.cos(e) * 0.034 * w; _v.x += c * x; _v.z -= q * x; return { poz: _v, yaw: this.yaw + gurultu3(t * 0.7, 3, 1) * 0.006 * a * gz + gurultu3(t * 17, 5, 1) * 0.05 * s, pitch: this.pitch + gurultu3(t * 0.8, 7, 1) * 0.006 * a * gz + Math.sin(t * 3.4) * 0.006 * n + gurultu3(t * 19, 8, 1) * 0.05 * s, roll: (Math.cos(e) * 0.006 * w - (this.hiz.x * c - this.hiz.z * q) * 0.0035 * a) + gurultu3(t * 15, 2, 1) * 0.04 * s + (this.sak?.yatik ? 0.22 : 0) }; }
}
