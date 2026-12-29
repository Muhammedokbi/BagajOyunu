// Kayıt: önce tarayıcı belleği, varsa ayrıca hesaptaki özel alan. İkisi de yoksa oyun yine çalışır.
const AD = 'bagaj-oyun.kayit', AYAR = 'bagaj-oyun.ayar', ESIT = 'bagaj-oyun.esit';
export const AYAR0 = { ses: 0.9, muzik: 0.7, konusma: 1, yagmur: 0.5, hassas: 1, parlaklik: 1, fov: 68, kalite: 'oto', altyazi: true, sarsinti: true, flas: false, ters: false, odak: true };
const oku = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } }, yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
/** Kaydın sürümü: alan eklenince artar, eskisini oyun.js'teki #tasi yenisine çevirir */
export const SURUM = 6;
const gecerli = (k) => !!k && k.surum >= 1 && k.surum <= SURUM && typeof k.adim === 'number' && k.bayrak && k.civi && k.yan;

export class Kayit {
  constructor() { this.d = oku(AD); if (!gecerli(this.d)) this.d = null; this.uzak = null; this.sonUzak = 0; }
  get var() { return !!this.d && this.d.bolum >= 1 && !this.d.bayrak.son; }
  yaz(d) { this.d = d; yaz(AD, d); this.#uzagaYaz(); }
  ayarlar() { const a = oku(AYAR); return { ...AYAR0, flas: matchMedia('(prefers-reduced-motion: reduce)').matches, sarsinti: !matchMedia('(prefers-reduced-motion: reduce)').matches, ...(a || {}) }; }
  ayarYaz(a) { yaz(AYAR, a); }
  get esit() { return oku(ESIT) === 1; }
  /** Görüntüleyici hesapta kayıt tutmaya izin veriyor mu (hiçbir şey sormaz) */
  async hazirMi() { try { const c = window.claude; if (!c?.use) return false; [this.db, this.kisi] = await Promise.all([c.use('db'), c.use('user')]); return !!(this.db && this.kisi); } catch { return false; } }
  /** Hesaptaki kayıtla eşitler: 'yeni' (hesaptaki alındı) | 'ayni' | 'yok' (ulaşılamadı). `mesgul`: oyun sürüyor mu */
  async hesap(mesgul = () => false) {
    try {
      const sure = (p) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('süre')), 10000))]), id = await sure(this.kisi.id()); if (!id) return 'yok'; const u = this.db.doc(`data/users/${id}/bagaj`), s = await sure(u.get());
      if (!s || s.metadata?.fromCache) return 'yok'; // önbellekten gelen yanıt eski olabilir; üzerine yazılmaz
      let k = null; if (s.exists) { try { k = JSON.parse(s.data().k); } catch { /* bozuk kayıt yok sayılır */ } } yaz(ESIT, 1);
      // aynı oyunun yenisi, ayrı oyunların uzun oynanmışı kalır; bitmiş oyun geri gelmez
      const b = this.d, iyi = gecerli(k) && !k.bayrak.son && (!b || !!b.bayrak.son || (b.tohum === k.tohum ? k.tarih > b.tarih : k.sure > b.sure));
      if (iyi && mesgul()) return 'ayni'; // oyun sürerken araya girilmez, hesaptaki de ezilmez
      this.uzak = u; if (iyi) { this.d = k; yaz(AD, k); return 'yeni'; } this.bosalt(); return 'ayni';
    } catch { return 'yok'; }
  }
  #uzagaYaz(zorla) {
    if (!this.uzak) return; const t = Date.now(); if (!zorla && t - this.sonUzak < 45000) return; if (this.yaziyor) { this.sirada = true; return; }
    this.sonUzak = t; this.yaziyor = true; this.uzak.set({ k: JSON.stringify(this.d), t }).catch(() => {}).finally(() => { this.yaziyor = false; if (this.sirada) { this.sirada = false; this.#uzagaYaz(true); } });
  }
  bosalt() { if (this.d) this.#uzagaYaz(true); }
}
