// Hayalet modu ve elle düzeltme.
//
// Oyunun içinde F2 ile açılır: haritada serbest uçulur, duvarlardan geçilir, Bertuğ görmez, kayda dokunulmaz.
// Aynı kipte havada duran parçalar bulunur, seçilir, taşınır, yere oturtulur ve kaydedilir.
// Yapay zekâ ve internet gerektirmez.
import { Vector3, Raycaster, Box3, Box3Helper, Color, Quaternion, Euler } from 'three';
import { Yapi } from './tara.js';

const ANAHTAR = 'bagaj.duzeltme', IZIN = 'bagaj.hayalet', YERLER = [['araba', 'Araba'], ['kulube', 'Kulübe'], ['kamp', 'Kamp'], ['degirmen', 'Değirmen'], ['kule', 'Yangın kulesi'], ['mezarlik', 'Mezarlık'], ['trafo', 'Trafo'], ['hizar', 'Cami'], ['zindan', 'Zindan']];
const TUSLAR = [['W A S D', 'uç'], ['Boşluk / C', 'yüksel, alçal'], ['Shift', 'hızlan'], ['Tekerlek', 'uçuş hızı'], ['1 - 9', 'bir yere ışınlan'], ['T', 'zamanı durdur'], ['L', 'aydınlat'], ['B', 'Bertuğ\'u getir, götür'], ['N', 'sıradaki havada duran'], ['E', 'bakılan parçayı seç'], ['Oklar, PgUp PgDn', 'seçileni kaydır'], ['G', 'yere oturt'], ['Z', 'geri al'], ['K', 'dosyaya kaydet'], ['H', 'bu yazıyı gizle'], ['F2', 'bedene dön']];

const oku = (ad) => { try { return JSON.parse(localStorage.getItem(ad)); } catch { return null; } }, yaz = (ad, v) => { try { localStorage.setItem(ad, JSON.stringify(v)); } catch { /* yer yok */ } };

/** Adreste ?hayalet varsa, oyun kendi bilgisayarında çalışıyorsa ya da daha önce açıldıysa izinlidir. Yayımlanan oyunda "hayalet" yazınca açılır */
let harf = '';
export function izinli() { return /[?&#]hayalet/.test(location.href) || ['localhost', '127.0.0.1'].includes(location.hostname) || oku(IZIN) === 1; }
addEventListener('keydown', (e) => { if (e.key?.length !== 1) return; harf = (harf + e.key.toLowerCase()).slice(-7); if (harf === 'hayalet' && !izinli()) { yaz(IZIN, 1); dispatchEvent(new CustomEvent('hayalet-izni')); } });

/** Kaydedilmiş düzeltmeleri yapılara uygular. Oyun açılırken bir kez çağrılır */
export function duzeltmeleriUygula(o, liste = oku(ANAHTAR)?.kayit) { let n = 0; for (const k of liste || []) { const g = grup(o, k.yer); if (g && new Yapi(k.yer, g, () => 0).uygula(k)) n++; } return n; }
const grup = (o, ad) => (ad === 'zindan' ? o.dunya.dehliz.kok : o.dunya.yer[ad]?.ins?.kok);

export class Hayalet {
  /** o: oyun. zemin(x, z): yerin yüksekliği */
  constructor(o, zemin, yerler) {
    Object.assign(this, { o, zemin, yerler, acik: false, p: new Vector3(), yaw: 0, pitch: 0, hiz: 6, dur: false, isik: false, yapi: {}, liste: null, sira: -1, secili: null, geri: [], fener: 1 }); this.ray = new Raycaster(); this.v = new Vector3(); this.q = new Quaternion(); this.e = new Euler(0, 0, 0, 'YXZ');
    addEventListener('keydown', (e) => this.#tus(e), true); addEventListener('wheel', (e) => { if (this.acik) this.hiz = Math.min(60, Math.max(0.6, this.hiz * (e.deltaY < 0 ? 1.18 : 0.85))); }, { passive: true }); addEventListener('hayalet-izni', () => o.bildir('Hayalet modu', 'Açıldı. F2 ile çıkılır, F2 ile dönülür.'));
  }

  // ---------- açma, kapama ----------
  degis() { if (this.acik) return this.kapat(); if (!izinli() || this.o.durum !== 'oyun' || this.o.olum.sinema) return; this.ac(); }
  ac() {
    const o = this.o, k = o.oyuncu.kafa; this.acik = true; this.once = o.durum; o.durum = 'hayalet'; this.p.set(k.x, k.y, k.z); this.yaw = o.oyuncu.yaw; this.pitch = o.oyuncu.pitch; this.#panel(true); o.dunya.kesmeVar();
  }
  kapat() { const o = this.o; if (!this.acik) return; this.#birak(); this.#bertug(false); this.acik = false; this.dur = false; this.isik = false; o.durum = this.once; this.#panel(false); o.dunya.kesmeVar(); }

  // ---------- uçuş ----------
  kare(dt) {
    const o = this.o, g = o.girdi.oku(dt); this.yaw += g.yaw; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch + g.pitch)); this.e.set(this.pitch, this.yaw, 0); this.q.setFromEuler(this.e); const dik = (g.nefes ? 1 : 0) - (o.girdi.basili.has('egil') ? 1 : 0);
    this.v.set(g.x, 0, -g.y).applyQuaternion(this.q); this.v.y += dik; if (this.v.lengthSq() > 0) this.p.addScaledVector(this.v, this.hiz * (g.kos ? 4 : 1) * dt); if (!this.dur) o.t += dt; o.gorunum(this.dur ? 1e-4 : dt); o.dunya.ciz(dt); this.#yazi();
  }
  /** Aydınlatınca sis incelir, yağmur diner */
  havasi(h) { return this.isik ? { ...h, sis: h.sis * 0.18, yagmur: 0 } : h; }
  /** Yeryüzündeyken yerin, yer altındayken yeryüzünün içinde kalınmaz: eksi yirminin altı yer altıdır */
  get alt() { return this.p.y < -20; }
  isinlan(ad) {
    const o = this.o, y = this.yerler[ad]; if (ad === 'zindan') { const n = o.dunya.dehliz.nok, a = n.giris || n.kapiOn || Object.values(n)[0]; this.p.set(a.x, -40 + 1.7, a.z); this.pitch = 0; o.dunya.kesmeVar(); return; } if (!y) return;
    const r = y.r + 9, a = 0.8; this.#bak([y.x + Math.sin(a) * r, 0, y.z + Math.cos(a) * r], [y.x, this.zemin(y.x, y.z) + (ad === 'kule' ? 9 : 2.5), y.z], 5);
  }
  #bak(a, h, yuk = 0) { this.p.set(a[0], yuk ? Math.max(this.zemin(a[0], a[2]) + yuk, a[1]) : a[1], a[2]); const dx = h[0] - this.p.x, dy = h[1] - this.p.y, dz = h[2] - this.p.z; this.yaw = Math.atan2(-dx, -dz); this.pitch = Math.atan2(dy, Math.hypot(dx, dz)); this.o.dunya.kesmeVar(); }

  // ---------- tuşlar ----------
  #tus(e) {
    if (e.code === 'F2') { e.preventDefault(); if (!e.repeat) this.degis(); return; } if (!this.acik || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.code, sayi = /^Digit([1-9])$/.exec(k), kay = { ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 0, -1], ArrowDown: [0, 0, 1], PageUp: [0, 1, 0], PageDown: [0, -1, 0] }[k];
    const is = sayi ? () => this.isinlan(YERLER[sayi[1] - 1][0]) : kay ? () => this.secili && this.#kaydir(this.#yone(kay, e.shiftKey ? 0.1 : 0.02)) : { KeyT: () => { this.dur = !this.dur; }, KeyL: () => { this.isik = !this.isik; }, KeyF: () => { this.fener = this.fener ? 0 : 1; }, KeyB: () => this.#bertug(!this.b), KeyN: () => this.#siradaki(e.shiftKey ? -1 : 1), KeyE: () => this.#sec(), KeyG: () => this.oturt(), KeyZ: () => this.geriAl(), KeyK: () => this.kaydet(), KeyH: () => { this.gizli = !this.gizli; this.kutu.dataset.gizli = this.gizli ? 1 : 0; } }[k];
    if (is) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat || kay) is(); } else if (['KeyR', 'KeyG', 'KeyQ', 'KeyV', 'KeyX', 'KeyM', 'KeyJ', 'Tab', 'Enter'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
  /** Ok tuşları bakılan yöne göre: ileri ok, en yakın eksende uzağa iter */
  #yone([x, y, z], m) { if (y) return [0, y * m, 0]; const a = Math.round(this.yaw / (Math.PI / 2)) * (Math.PI / 2), c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return [(x * c + z * s) * m, 0, (-x * s + z * c) * m]; }

  // ---------- havada duranlar ----------
  yapiAl(ad) { return (this.yapi[ad] ??= new Yapi(ad, grup(this.o, ad), ad === 'zindan' ? () => -40 : this.zemin)); }
  /** Bütün haritayı tarar. Her yapıdan sonra ekrana soluk aldırır */
  async tara(ilerle) { const l = []; for (const ad of ['kulube', 'kamp', 'degirmen', 'kule', 'mezarlik', 'trafo', 'hizar', 'cikis']) { ilerle?.(ad); await new Promise((r) => setTimeout(r)); if (grup(this.o, ad)) l.push(...this.yapiAl(ad).havada().map((c) => ({ ...c, yer: ad }))); } this.liste = l; this.sira = -1; return l; }
  async #siradaki(y) { if (!this.liste) { this.durumYz = 'Harita taranıyor'; this.#yazi(); await this.tara((ad) => { this.durumYz = 'Taranıyor: ' + (YERLER.find((q) => q[0] === ad)?.[1] || ad); this.#yazi(); }); this.durumYz = ''; } if (!this.liste.length) { this.durumYz = 'Havada duran parça yok'; return; } this.sira = (this.sira + y + this.liste.length) % this.liste.length; const c = this.liste[this.sira], u = Math.max(1.6, Math.hypot(...c.boy) * 1.5); this.#birak(); this.#bak([c.orta[0] + u * 0.7, c.orta[1] + u * 0.35, c.orta[2] + u * 0.7], c.orta); this.#isaretle(c); }

  // ---------- seçme, taşıma ----------
  #sec() {
    this.#birak(); const D = this.o.dunya; this.ray.set(this.p, this.v.set(0, 0, -1).applyQuaternion(this.q).clone()); this.ray.far = 60; this.ray.layers.enableAll(); let en = null; for (const [ad] of [...YERLER, ['cikis']]) { const g = grup(this.o, ad); if (!g || !g.visible) continue; for (const h of this.ray.intersectObject(g, true)) { if (h.object.isInstancedMesh || h.object.isSkinnedMesh || (en && h.distance >= en.u)) continue; en = { u: h.distance, ad, m: h.object, k: h.face.a }; break; } } void D;
    if (!en) { this.durumYz = 'Bakılan yerde seçilecek parça yok'; return; } const c = this.yapiAl(en.ad).sec(en.m, en.k); if (c) this.#isaretle(c);
  }
  #isaretle(c) { this.secili = c; c.bosluk = c.yapi.bosluk(c); this.durumYz = ''; if (!this.cizgi) { this.cizgi = new Box3Helper(new Box3(), new Color(0xffc040)); this.cizgi.material.depthTest = false; this.cizgi.material.fog = false; this.cizgi.renderOrder = 99; this.cizgi.layers.enableAll(); this.o.dunya.sahne.add(this.cizgi); } this.cizgi.visible = true; this.#cizgiYer(); }
  #cizgiYer() { const c = this.secili; if (c) { this.cizgi.box.min.set(...c.lo).addScalar(-0.012); this.cizgi.box.max.set(...c.hi).addScalar(0.012); this.cizgi.updateMatrixWorld(true); } }
  #birak() { this.secili = null; if (this.cizgi) this.cizgi.visible = false; }
  #kaydir(d) { const c = this.secili; if (!c || !d.some(Boolean)) return; const k = c.yapi.kaydir(c, d), son = this.geri.at(-1); if (son && son.c === c && performance.now() - son.z < 700) { son.d = son.d.map((v, i) => v + d[i]); son.k.d = son.d.map((v) => +v.toFixed(4)); son.z = performance.now(); } else this.geri.push({ c, d: [...d], k, z: performance.now() }); c.bosluk = c.yapi.bosluk(c); this.#cizgiYer(); this.#sakla(); }
  oturt() { const c = this.secili; if (!c) return; const b = c.yapi.bosluk(c); if (b < 0.002) { this.durumYz = 'Zaten oturuyor'; return; } this.#kaydir([0, -b, 0]); this.durumYz = `${(b * 100).toFixed(1)} cm indirildi`; }
  geriAl() { const s = this.geri.pop(); if (!s) { this.durumYz = 'Geri alınacak iş yok'; return; } s.c.yapi.kaydir(s.c, s.d.map((v) => -v)); if (this.secili === s.c) this.#cizgiYer(); this.#sakla(); this.durumYz = 'Geri alındı'; }
  get kayit() { return { surum: 1, oyun: 'bagaj', kayit: [...(this.eski || []), ...this.geri.map((s) => s.k)] }; }
  #sakla() { this.eski ??= oku(ANAHTAR)?.kayit || []; yaz(ANAHTAR, this.kayit); }
  /** Düzeltmeleri duzeltmeler.json olarak indirir; bu dosya sonraki oturuma verilirse modele işlenir */
  kaydet() { this.#sakla(); const n = this.kayit.kayit.length; if (!n) { this.durumYz = 'Kaydedilecek düzeltme yok'; return; } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(this.kayit)], { type: 'application/json' })); a.download = 'duzeltmeler.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); this.durumYz = `${n} düzeltme duzeltmeler.json dosyasına yazıldı`; }

  // ---------- Bertuğ ----------
  #bertug(ac) {
    const c = this.o.canavar; if (ac && !this.b) { this.b = { p: c.p.clone(), yon: c.yon, durum: c.durum, gorunur: c.gorunur, sahnede: c.sahnede, sahne: c.sahne }; const y = this.v.set(0, 0, -1).applyQuaternion(this.q).setY(0).normalize(), x = this.p.x + y.x * 3.2, z = this.p.z + y.z * 3.2; c.p.set(x, this.alt ? -40 : this.zemin(x, z), z); c.yon = Math.atan2(-y.x, -y.z); c.durum = 'bekle'; c.gorunur = true; c.sahnede = true; c.sahne = { poz: 'dur' }; } else if (!ac && this.b) { const b = this.b; this.b = null; c.p.copy(b.p); Object.assign(c, { yon: b.yon, durum: b.durum, gorunur: b.gorunur, sahnede: b.sahnede, sahne: b.sahne }); }
  }

  // ---------- ekrandaki yazı ----------
  #panel(ac) {
    if (!this.kutu) {
      const s = document.createElement('style'); s.textContent = 'body.hayalette #hud{visibility:hidden}#hayalet{position:fixed;left:18px;top:16px;z-index:40;width:290px;padding:12px 14px;background:rgba(6,9,14,.78);color:#ece6d8;font:500 14px/1.45 Barlow,sans-serif;pointer-events:none}#hayalet b{font:700 20px/1.1 "Barlow Condensed",sans-serif}#hayalet dl{display:grid;grid-template-columns:auto 1fr;gap:1px 12px;margin:8px 0 0}#hayalet dt,#hayalet dd{font:500 13px/1.45 Barlow,sans-serif;margin:0;padding:0;letter-spacing:0;text-transform:none}#hayalet dt{color:#ffb84a;white-space:nowrap}#hayalet dd{color:inherit}#hayalet p{margin:8px 0 0}#hayalet[data-gizli="1"] dl{display:none}#hayalet-arti{position:fixed;left:50%;top:50%;width:14px;height:14px;margin:-7px;z-index:40;pointer-events:none;background:linear-gradient(#ffb84a,#ffb84a) 50%/14px 1px no-repeat,linear-gradient(#ffb84a,#ffb84a) 50%/1px 14px no-repeat;opacity:.8}'; document.head.append(s);
      this.kutu = document.createElement('div'); this.kutu.id = 'hayalet'; const b = document.createElement('b'), y = (this.yz = document.createElement('p')), l = document.createElement('dl'); b.textContent = 'Hayalet'; for (const [t, i] of TUSLAR) { const a = document.createElement('dt'), c = document.createElement('dd'); a.textContent = t; c.textContent = i; l.append(a, c); } this.kutu.append(b, y, l); this.arti = document.createElement('div'); this.arti.id = 'hayalet-arti'; document.body.append(this.kutu, this.arti);
    } this.kutu.hidden = this.arti.hidden = !ac; document.body.classList.toggle('hayalette', ac); if (ac) this.#yazi();
  }
  #yazi() { const c = this.secili, l = []; if (this.durumYz) l.push(this.durumYz); if (c) l.push(`Seçili: ${c.boy.map((v) => Math.round(v * 100)).join(' x ')} cm, altında ${(c.bosluk * 100).toFixed(c.bosluk < 0.1 ? 1 : 0)} cm boşluk`); if (this.liste) l.push(`Havada duran: ${this.sira + 1} / ${this.liste.length}`); l.push(`Hız ${this.hiz.toFixed(1)} m/sn${this.dur ? ', zaman durdu' : ''}${this.isik ? ', aydınlık' : ''}`); const m = l.join('\n'); if (m !== this.sonYz) { this.sonYz = m; this.yz.replaceChildren(...l.flatMap((q, i) => (i ? [document.createElement('br'), q] : [q]))); } }
}
