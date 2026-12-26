// Bagaj: sayfanın akışı. Yükleme > açılış > film > bitiş.
import { Dunya } from './dunya/dunya.js';
import { Film } from './film/sahne.js';
import { BOLUMLER, CEKIM, SURE } from './film/zaman.js';
import { KALITE } from './efekt/boruhatti.js';

const $ = (id) => document.getElementById(id), kok = document.body;
const mod = (m) => { kok.dataset.mod = m; };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const kare = () => new Promise((r) => requestAnimationFrame(r));
const sakla = { al(k) { try { return localStorage.getItem('bagaj.' + k); } catch { return null; } }, koy(k, v) { try { localStorage.setItem('bagaj.' + k, v); } catch { /* özel pencere */ } } };
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches, dokunmatik = matchMedia('(pointer: coarse)').matches;

let dunya, film, ses = null, ctx = null, kazanc = null, oynuyor = false, kirli = true, sonT = 0, sonMs = 0, sessiz = false, altyaziAcik = true, uykusu = 0, oto = true;

function hata(metin) { $('hatametin').textContent = metin; $('hata').hidden = false; }
const DURUM = { yol: 'Yol ıslanıyor', orman: 'Ağaçlar sıklaşıyor', araba: 'Motor ısınıyor', oyuncular: 'Birileri yaklaşıyor', hava: 'Sis çöküyor', ışık: 'Farlar yanıyor', provalar: 'Son hazırlıklar', ses: 'Radyo aranıyor' };
const oran = { sahne: 0, ses: 0, prova: 0 };
function ilerle(ad) {
  const y = oran.sahne * 0.45 + oran.ses * 0.25 + oran.prova * 0.3; $('yukleme').style.setProperty('--y', y.toFixed(3)); $('ilerleme').value = y * 100; if (DURUM[ad]) $('durum').textContent = DURUM[ad];
}

/** Ses dosyası gerçek ilerlemeyle iner, tıklamadan önce çözülür */
async function sesiGetir() {
  try {
    const y = await fetch('./ses/bagaj.mp3'); if (!y.ok) throw new Error('ses ' + y.status);
    const top = Number(y.headers.get('content-length')) || 3049073, parca = []; let n = 0;
    if (y.body) { const o = y.body.getReader(); for (;;) { const { done, value } = await o.read(); if (done) break; parca.push(value); n += value.length; oran.ses = Math.min(0.95, n / top); ilerle(); } } else parca.push(new Uint8Array(await y.arrayBuffer()));
    const b = await new Blob(parca).arrayBuffer(), C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    ses = await new Promise((ok, red) => { const s = new C(2, 1, 44100).decodeAudioData(b, ok, red); s?.then?.(ok, red); });
  } catch (e) { console.warn('Ses yüklenemedi, film sessiz oynayacak:', e); ses = null; }
  oran.ses = 1; ilerle();
}

// --- düzen ---
function duzen() {
  const W = innerWidth, H = innerHeight, p = $('perde'), filmde = kok.dataset.mod === 'film' || kok.dataset.mod === 'bitti';
  let en = W / H, w = W, h = H;
  if (filmde) { // yatay ekranda sinema oranı, dik ekranda daha dolgun kadraj
    en = en >= 1.5 ? 2.39 : en <= 0.7 ? 1.08 : 1.08 + ((en - 0.7) / 0.8) * 1.31; if (W / H > en) { w = Math.round(H * en); h = H; } else { w = W; h = Math.round(W / en); }
  }
  p.style.width = w + 'px'; p.style.height = h + 'px'; const alt = (H - h) / 2, a = $('altyazi').style;
  if (alt > 130) { a.top = H - alt + 14 + 'px'; a.bottom = 'auto'; } else { a.top = 'auto'; a.bottom = alt + h * 0.075 + 'px'; }
  a.setProperty('--kay', alt > 130 ? '0px' : Math.max(0, 66 - alt - h * 0.075) + 'px'); // oynatıcı açılınca altyazı yukarı çekilir
  dunya.boyutla(w, h, Math.min(devicePixelRatio || 1, 2)); kirli = true;
}
let dt0; addEventListener('resize', () => { clearTimeout(dt0); dt0 = setTimeout(() => dunya?.hat.k && duzen(), 120); });

// --- kalite ---
function kaliteSec(ad) { oto = ad === 'oto'; dunya.kalite(oto ? (dokunmatik ? 'orta' : 'yuksek') : ad); }
let yavas = 0, sayac = 0, toplam = 0;
function olc(ms) { // otomatik kipte kare süresi uzarsa çözünürlüğü kademeli düşür
  if (!oto || !oynuyor || ms > 400) return; toplam += ms; if (++sayac < 40) return; const o = toplam / sayac; sayac = toplam = 0;
  yavas = o > 27 ? yavas + 1 : 0; if (yavas < 2) return; yavas = 0;
  if (dunya.olcekEk > 0.56) { dunya.olcekEk = Math.max(0.55, dunya.olcekEk * (o > 45 ? 0.72 : 0.84)); duzen(); } else if (dunya.kaliteAd !== 'dusuk') { dunya.kalite('dusuk'); dunya.olcekEk = 0.85; duzen(); }
}

// --- yazılar ---
const onceki = {};
const yaz = (id, metin, opak) => { const e = $(id), o = onceki[id] ??= {}; if (metin !== undefined && o.m !== metin) { o.m = metin; if (id === 'altyazi') { const [t, ...k] = metin.split('|'); e.className = { r: 'radyo', f: 'fisilti' }[t] ?? ''; e.textContent = k.join('|'); } else e.textContent = metin; } const q = Math.round(opak * 100) / 100; if (o.o !== q) { o.o = q; e.style.opacity = q; } };
function yazilar(t) {
  const y = film.yazi; yaz('tarih', y.ust, y.ustOpak); yaz('altyazi', y.alt, altyaziAcik ? y.altOpak : 0); yaz('filmadi', undefined, y.baslik); yaz('jenerik', undefined, y.jenerik);
  const b = t > SURE / 2 ? CEKIM.son.bas + 5.4 : CEKIM.arka.bas + 3.4; $('filmadi').style.letterSpacing = (0.015 + Math.min(1, Math.max(0, (t - b) / 8)) * 0.07).toFixed(4) + 'em';
}
const saat = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let sonSn = -1; function cubuk(t) { const s = $('sar'); if (document.activeElement !== s || oynuyor) s.value = t; s.style.setProperty('--p', (t / SURE) * 100 + '%'); const n = Math.floor(t); if (n !== sonSn) { sonSn = n; $('sure').textContent = `${saat(t)} / ${saat(SURE)}`; s.setAttribute('aria-valuetext', `${saat(t)}, ${BOLUMLER.findLast((b) => b.t <= t)?.ad ?? ''}`); } }

// --- ana döngü ---
function dongu(ms) {
  requestAnimationFrame(dongu); if (!film || document.hidden) return; const gecen = ms - sonMs; sonMs = ms; film.tik(ms);
  if (kok.dataset.mod === 'acilis') { const t = (ms / 1000) % 3600; dunya.uygula(film.acilisDeger, t, 0); dunya.ciz(0); }
  else if (kok.dataset.mod === 'film' && (oynuyor || kirli)) { const t = film.konum, dt = oynuyor ? t - sonT : 0; sonT = t; kirli = false; dunya.uygula(film.deger, t, dt); dunya.ciz(dt > 0 && dt < 0.2 ? dt : 0); yazilar(t); cubuk(t); olc(gecen); }
}

// --- oynatma ---
function goster() { kok.classList.add('kumanda'); clearTimeout(uykusu); uykusu = setTimeout(() => kok.classList.remove('kumanda'), 2600); }
function durumYaz() { kok.classList.toggle('durdu', !oynuyor); $('oynat').setAttribute('aria-label', oynuyor ? 'Duraklat' : 'Oynat'); }
async function oynat() {
  if (oynuyor) return; if (film.konum > SURE - 0.1) film.konum = 0; await ctx?.resume?.().catch(() => {}); oynuyor = true; sonT = film.konum; durumYaz(); goster();
  film.oynat().then((bitti) => { if (bitti) son(); });
}
function duraklat() { if (!oynuyor) return; oynuyor = false; film.duraklat(); kirli = true; durumYaz(); goster(); }
const degistir = () => (oynuyor ? duraklat() : oynat());
function git(t) { const o = oynuyor; if (o) { film.duraklat(); } film.konum = t; sonT = film.konum; kirli = true; if (o) film.oynat().then((b) => { if (b) son(); }); goster(); }
function son() { oynuyor = false; durumYaz(); mod('bitti'); }
async function baslat() {
  $('baslat').disabled = true; kok.classList.add('gecis');
  if (ses && !ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); kazanc = ctx.createGain(); kazanc.gain.value = sessiz ? 0 : 1; kazanc.connect(ctx.destination); await ctx.resume(); await film.sesBagla(ses, ctx, kazanc); } catch (e) { console.warn('Ses açılamadı:', e); } }
  await bekle(950); film.acilisDur(); film.konum = 0; mod('film'); duzen(); await kare(); await kare(); kok.classList.remove('gecis'); $('baslat').disabled = false; oynat();
}
async function basaDon() { kok.classList.add('gecis'); await bekle(500); mod('acilis'); film.acilisDongu(); duzen(); await kare(); kok.classList.remove('gecis'); $('baslat').focus({ preventScroll: true }); }

function bagla() {
  $('baslat').onclick = baslat; $('yeniden').onclick = () => { film.konum = 0; mod('film'); oynat(); }; $('basadon').onclick = basaDon; $('oynat').onclick = degistir; $('tuval').onclick = () => { if (kok.dataset.mod !== 'film') return; if (dokunmatik && !kok.classList.contains('kumanda') && oynuyor) goster(); else degistir(); };
  $('sar').max = SURE; $('sar').oninput = (e) => git(+e.target.value); $('bolumler').innerHTML = BOLUMLER.map((b) => `<span style="left:${(b.t / SURE) * 100}%">${b.ad}</span>`).join('');
  const sesDegis = () => { sessiz = !sessiz; if (kazanc) kazanc.gain.setTargetAtTime(sessiz ? 0 : 1, ctx.currentTime, 0.04); $('sesd').setAttribute('aria-pressed', sessiz); $('sesd').setAttribute('aria-label', sessiz ? 'Sesi aç' : 'Sesi kapat'); goster(); };
  const altDegis = () => { altyaziAcik = !altyaziAcik; $('altd').setAttribute('aria-pressed', altyaziAcik); kirli = true; goster(); };
  const tamEkran = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); screen.orientation?.lock?.('landscape').catch(() => {}); } catch { $('tam').hidden = true; } };
  $('sesd').onclick = sesDegis; $('altd').onclick = altDegis; $('tam').onclick = tamEkran; if (!document.fullscreenEnabled) $('tam').hidden = true;
  $('flas').checked = azHareket || sakla.al('flas') === '1'; const flas = () => { dunya.flasAz = $('flas').checked; dunya.sakin = azHareket; }; $('flas').onchange = () => { flas(); sakla.koy('flas', $('flas').checked ? '1' : '0'); }; flas();
  $('kalite').onchange = (e) => { sakla.koy('kalite', e.target.value); dunya.olcekEk = 1; kaliteSec(e.target.value); duzen(); };
  addEventListener('pointermove', () => kok.dataset.mod === 'film' && goster());
  addEventListener('keydown', (e) => {
    if (kok.dataset.mod === 'acilis' && e.key === 'Enter' && e.target === kok) return void baslat();
    if (kok.dataset.mod !== 'film' || e.ctrlKey || e.metaKey || e.altKey) return; const s = e.target.id === 'sar', k = e.key.toLowerCase();
    if ((k === ' ' && e.target.tagName !== 'BUTTON') || k === 'k') { e.preventDefault(); degistir(); } else if (k === 'arrowleft' && !s) git(film.konum - 5); else if (k === 'arrowright' && !s) git(film.konum + 5); else if (k === 'm') sesDegis(); else if (k === 'f') tamEkran(); else if (k === 'c') altDegis(); else if (k === 'home' && !s) git(0); else goster();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) duraklat(); });
  $('tuval').addEventListener('webglcontextlost', (e) => { e.preventDefault(); duraklat(); hata('Ekran kartı bağlantısı koptu. Sayfa yenilenince film yeniden açılır.'); });
}

async function kur() {
  const d = document.createElement('canvas').getContext('webgl2'); if (!d) return hata('Film, WebGL 2 destekleyen bir tarayıcı istiyor. Güncel bir Chrome, Safari, Firefox ya da Edge ile açılabilir.'); d.getExtension('WEBGL_lose_context')?.loseContext();
  const secili = sakla.al('kalite') || 'oto'; $('kalite').value = secili; oto = secili === 'oto';
  await Promise.all(['500 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '500 16px "Barlow"', 'italic 500 16px "Barlow"'].map((f) => document.fonts.load(f, 'BAGAJ ğüşıöçĞÜŞİ').catch(() => {})));
  const sesIsi = sesiGetir(); dunya = new Dunya($('tuval'), { kalite: oto ? (dokunmatik ? 'orta' : 'yuksek') : secili });
  const durum = fetch('./src/film/bagaj.theatre-project-state.json').then((y) => { if (!y.ok) throw new Error('durum ' + y.status); return y.json(); });
  await dunya.kur((o, ad) => { oran.sahne = o; ilerle(ad); }); oran.sahne = 1; film = new Film(await durum); await film.hazir;
  // prova: her çekim bir kez küçük boyda çizilir; gölgelendirici derlemesi film sırasında takılma yapmasın
  dunya.olcekEk = 1; dunya.boyutla(320, 134, 1, true); const liste = Object.values(CEKIM); let n = 0; for (const c of liste) { film.konum = c.bas + c.sure * 0.6; film.tik(++n * 16); film.tik(++n * 16); dunya.uygula(film.deger, film.konum, 0.016); dunya.ciz(0.016); oran.prova = n / 2 / liste.length; ilerle(n < 8 ? 'provalar' : undefined); await bekle(0); }
  $('durum').textContent = DURUM.ses; await sesIsi; film.konum = 0; bagla(); film.acilisDongu(); film.tik(performance.now()); mod('acilis'); kok.classList.add('gecis'); $('yukleme').style.visibility = 'visible'; kok.dataset.mod = 'yukleme'; duzen();
  film.tik(performance.now()); dunya.uygula(film.acilisDeger, 0, 0); dunya.ciz(0);
  // yükleme lambaları arabanın stop lambalarının üstüne kayar, sonra sahne açılır
  const l = dunya.stopEkranda(); if (l) { const s = $('yukleme').style; s.setProperty('--lx', (l[0].x + l[1].x) / 2 + 'px'); s.setProperty('--ly', (l[0].y + l[1].y) / 2 + 'px'); s.setProperty('--ara', Math.abs(l[0].x - l[1].x) / 2 + 'px'); }
  $('durum').textContent = ''; await bekle(azHareket ? 50 : 950); $('yukleme').style.visibility = ''; kok.classList.remove('gecis'); mod('acilis'); requestAnimationFrame(dongu);
}
kur().catch((e) => { console.error(e); hata('Yükleme sırasında bir sorun çıktı: ' + e.message); });

// denetim ve kare alma araçları için
function tekKare(t, dt = 0) { if (kok.dataset.mod !== 'film') { film.acilisDur(); mod('film'); kok.classList.remove('gecis', 'kumanda', 'durdu'); duzen(); } film.konum = t; const ms = (sonMs += 20); film.tik(ms); film.tik(ms + 5); sonMs += 5; oynuyor = false; kirli = false; dunya.uygula(film.deger, t, dt); dunya.ciz(dt); yazilar(t); }
window.__bagaj = { tekKare, duzen, get dunya() { return dunya; }, get film() { return film; }, git, oynat, duraklat, baslat, KALITE };
