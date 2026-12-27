// Oyun kolu: pencerelerde yön tuşu gezdirir, A seçer, B kapatır. Start duraklatır, Y haritayı açar.
/** Takılı ilk kol. Bazı tarayıcılar gömülü sayfada izin vermez ve hata fırlatır */
export function kolBul() { try { for (const k of navigator.getGamepads?.() ?? []) if (k) return k; } catch { /* izin yok */ } return null; }

const KARSI = { E: 'A', F: 'X', R: 'aşağı yön tuşu', G: 'RB', C: 'B', Q: 'LB', M: 'Y', T: 'yukarı yön tuşu', V: 'sağ yön tuşu', Shift: 'RT', Boşluk: 'LT', 'W A S D ile yürüyün, fareyle bakın': 'Sol çubukla yürüyün, sağ çubukla bakın' };
/** Klavye tuşu geçen metni kola çevirir */
export const kolYaz = (m) => m.replace(/W A S D ile yürüyün, fareyle bakın|(?<!\p{L})(?:Shift|Boşluk|[EFRGCQMTV])(?!\p{L})/gu, (t) => KARSI[t]);

export class KolMenu {
  /** `oyun` ve `duraklat/surdur` sayfa akışından gelir */
  constructor(girdi, oyun, { duraklat, surdur }) { Object.assign(this, { girdi, oyun, duraklat, surdur }); this.eski = {}; this.yazi = false; }
  #yeni(ad, v) { const y = v && this.eski[ad] !== v; this.eski[ad] = v; return y ? v : 0; }
  adim() {
    const g = this.girdi, k = kolBul(); if (this.yazi !== g.sonKol) this.#tuslar(g.sonKol); if (!k) return;
    const bas = (i) => this.#yeni(i, k.buttons[i]?.pressed ? 1 : 0), cubuk = (i) => this.#yeni('c' + i, Math.abs(k.axes[i] || 0) > 0.6 ? Math.sign(k.axes[i]) : 0);
    const a = bas(0), b = bas(1), y = bas(3), sec = bas(8), start = bas(9), ust = bas(12), alt = bas(13), sol = bas(14), sag = bas(15), cx = cubuk(0), cy = cubuk(1), dx = sag - sol || cx, dy = alt - ust || cy;
    if (k.buttons.some((q) => q.pressed) || Math.abs(k.axes[2] || 0) > 0.3 || cx || cy) g.sonKol = true;
    const o = this.oyun, p = document.querySelector('dialog[open]') ?? [...document.querySelectorAll('#oyun .perde')].find((e) => !e.hidden);
    if (start) { if (p?.open) p.close(); else if (o.durum === 'duraklat') this.surdur(); else this.duraklat(); return this.#yut(k); }
    if (!p) { if (o.durum === 'mini' && b) { o.miniBitir(false); return this.#yut(k); } if (o.durum === 'oyun' && (y || sec)) { o.arayuz.haritaAc(sec ? 'kagit' : 'harita'); this.#yut(k); this.#sec(document.querySelector('#sekmeler [aria-selected=true]')); } return; }
    const kay = k.axes[3] || 0; if (Math.abs(kay) > 0.2) for (const e of p.querySelectorAll('#notic,#kagitm,.kutu')) e.scrollTop += kay * 14;
    if (b || (y && p.id === 'harita')) { ({ ayarlar: () => p.close(), harita: () => o.arayuz.haritaKapat(), notk: () => o.notKapat(), kilit: () => o.kilitKapat(), epano: () => o.panoKapat(), duraklat: this.surdur })[p.id]?.(); return this.#yut(k); }
    const l = [...p.querySelectorAll('button,input,select')].filter((e) => !e.disabled && e.offsetParent), f = l.includes(document.activeElement) ? document.activeElement : null;
    if (a) { this.#yut(k); return f ? f.click() : this.#sec(l[0]); } if (!dx && !dy) return; if (!f) return this.#sec(l[0]);
    const haber = () => f.dispatchEvent(new Event('input', { bubbles: true }));
    if (dx && f.type === 'range') { dx > 0 ? f.stepUp() : f.stepDown(); return haber(); } if (dx && f.tagName === 'SELECT') { f.selectedIndex = Math.max(0, Math.min(f.options.length - 1, f.selectedIndex + dx)); return haber(); }
    const m = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width / 2, r.height / 2]; }, [fx, fy, fw, fh] = m(f); let en = null, ep = 1e9;
    /* yana kaçıklık kenarlar arasından ölçülür: geniş düğme, dar olanın altındaysa atlanmaz */
    for (const e of l) { if (e === f) continue; const [x, z, w, h] = m(e), u = (x - fx) * dx + (z - fy) * dy, a = Math.abs((x - fx) * dy), b = Math.abs((z - fy) * dx), v = Math.max(0, a - (w + fw) * Math.abs(dy)) + Math.max(0, b - (h + fh) * Math.abs(dx)), s = u + v * 2.2 + (a + b) * 0.08; if (u > 5 && s < ep) { ep = s; en = e; } } this.#sec(en);
  }
  #sec(e) { if (!e) return; e.focus({ focusVisible: true }); e.scrollIntoView({ block: 'nearest' }); }
  /** Pencerede harcanan basış oyuna geçmesin */
  #yut(k) { this.girdi.vuruldu.clear(); this.girdi.kolEski = Object.fromEntries(k.buttons.map((q, i) => [i, q.pressed])); }
  #tuslar(v) { this.yazi = v; document.body.classList.toggle('kolda', v); for (const e of document.querySelectorAll('#oyun kbd')) { e.dataset.tus ??= e.textContent; e.textContent = v ? kolYaz(e.dataset.tus) : e.dataset.tus; } }
}
