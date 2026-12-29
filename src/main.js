// Sayfanın akışı: site > film > oyun. Orman, film oynarken arka planda kurulur.
import { Kayit } from './kayit.js';
import { haritaKur, bolumleriKur } from './site.js';
import { KolMenu, kolBul } from './oyun/kol.js';
import { filmBagla, filmYedek } from './film.js';

const $ = (id) => document.getElementById(id), kok = document.body, bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const mod = (m) => { kok.dataset.mod = m; };
try { if (window.self !== window.top) document.documentElement.classList.add('gomulu'); } catch { document.documentElement.classList.add('gomulu'); } // itch.io gibi bir çerçevenin içinde
const kayit = new Kayit(); let ayar = kayit.ayarlar(), oyun = null, yuk = null, dunya, girdi, sesler, kolm, KALITE, oran = 0, oto = true, dongude = false;

// --- site ---
function kayitGoster() { const v = kayit.var; $('devam').hidden = !v; $('yeni').className = v ? 'yan' : 'ana'; $('yeni').textContent = v ? 'Yeni oyun' : 'Oyuna başlayın'; if (v) { const d = kayit.d; $('kayitbilgi').textContent = `Kayıt: ${['', 'Aynı Yol', 'Kulübe', 'Dört Çivi', 'Zindan', 'Yük', 'Kül'][d.bolum]}, ${Math.floor(d.sure / 60)} dakika oynanmış.`; } else $('kayitbilgi').textContent = 'Kulaklıkla ve karanlıkta en iyisi.'; }
haritaKur($('siteharita')); bolumleriKur($('bolumliste')); kayitGoster();
// hesapla eşitleme yalnız istenince başlar; sonra hatırlanır
kayit.hazirMi().then((v) => { if (!v) return; const b = $('esitle'); if (kayit.esit) return void esitle(); b.hidden = false; b.onclick = esitle; });
async function esitle() { const b = $('esitle'); b.disabled = true; const s = await kayit.hesap(() => kok.dataset.mod !== 'site'); b.hidden = s !== 'yok'; b.disabled = false; if (s === 'yok') b.textContent = 'Hesaba ulaşılamadı, yeniden deneyin'; else if (kok.dataset.mod === 'site') { kayitGoster(); $('kayitbilgi').textContent += s === 'yeni' ? ' Hesaptaki kayıt alındı.' : ' Kayıt hesapta da tutuluyor.'; } }
$('izle').onclick = () => { const f = $('film'); f.scrollIntoView({ behavior: 'smooth', block: 'start' }); f.play().catch(() => {}); };
$('yeni').onclick = () => { $('uyarikayit').textContent = kayit.var ? 'Yeni oyun, eldeki kaydın üzerine yazılır.' : 'Film istenirse geçilebilir.'; $('baslangic').showModal(); };
/* oyun mağazasında site yerine başlangıç ekranı: zorluk kapağın üstünde, tek düğmeyle başlar */
const MENU = document.documentElement.classList.contains('menulu'); if (MENU) { const f = $('film'); f.removeAttribute('controls'); f.preload = 'none'; const dik = matchMedia('(orientation:portrait)'), koy = () => { f.poster = dik.matches ? './gorsel/menu-dikey.jpg' : './gorsel/menu.jpg'; }; koy(); dik.addEventListener('change', koy); $('giris-yazi').prepend(document.querySelector('#baslangic fieldset')); $('yeni').onclick = () => { if (kayit.var) { $('uyarikayit').textContent = 'Yeni oyun, eldeki kaydın üzerine yazılır.'; $('baslangic').showModal(); } else $('basla').click(); }; }
$('basla').onclick = () => { const z = document.querySelector('[name=zorluk]:checked').value; $('baslangic').close(); gir({ zorluk: z }); }; $('devam').onclick = () => gir({ devam: true });
$('film').addEventListener('error', () => filmYedek($('film')), { once: true });
if (!document.documentElement.classList.contains('menulu')) filmBagla($('film'));

// --- ayarlar ---
const A = { ses: 'value', muzik: 'value', konusma: 'value', yagmur: 'value', hassas: 'value', parlaklik: 'value', fov: 'value', kalite: 'value', altyazi: 'checked', sarsinti: 'checked', flas: 'checked', ters: 'checked' };
function ayarDoldur() { for (const k in A) $('a_' + k)[A[k]] = ayar[k]; }
function ayarUygula() { if (!oyun) return; Object.assign(oyun.ayar, ayar); sesler.ayarla({ ana: ayar.ses, muzik: ayar.muzik, soz: ayar.konusma, yagmur: ayar.yagmur }); girdi.hassas = ayar.hassas; girdi.ters = ayar.ters; dunya.flasAz = ayar.flas; dunya.bulanik = ayar.sarsinti ? 0.6 : 0; }
for (const k in A) $('a_' + k).addEventListener('input', (e) => { const v = e.target[A[k]]; ayar[k] = typeof ayar[k] === 'number' ? +v : v; kayit.ayarYaz(ayar); ayarUygula(); if (k === 'kalite' && dunya) { oto = v === 'oto'; dunya.olcekEk = 1; dunya.kalite(oto ? varsayilanKalite() : v); boyut(); } });
$('ayarlar').addEventListener('close', () => kok.dataset.mod === 'oyun' && $('surdur').focus());

// --- yükleme ---
function varsayilanKalite() { if (matchMedia('(pointer: coarse)').matches) return 'orta'; try { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'), ad = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); return /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M\d/i.test(ad) ? 'yuksek' : 'orta'; } catch { return 'orta'; } }
const DURUM = [[0, 'Orman hazırlanıyor'], [0.3, 'Ağaçlar sıklaşıyor'], [0.5, 'Kulübenin kapısı kapanıyor'], [0.62, 'Zindan kazılıyor'], [0.75, 'Araba yola bırakılıyor'], [0.88, 'Son hazırlıklar']];
let oD = 0, oS = 0, oP = 0; function ilerle() { oran = oD * 0.6 + oS * 0.2 + oP * 0.2; const m = DURUM.findLast(([o]) => o <= oran)[1]; $('yukleme').style.setProperty('--y', oran.toFixed(3)); $('yukp').value = oran * 100; $('yukd').textContent = m; $('arkada').textContent = oran < 0.999 ? `${m}: %${Math.round(oran * 100)}` : 'Oyun hazır.'; }
const betik = (src) => new Promise((ok, red) => { if (window.Theatre) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => red(new Error(src)); document.head.append(s); });

async function yukle() {
  const g = document.createElement('canvas').getContext('webgl2'); if (!g) throw new Error('Oyun, WebGL 2 destekleyen bir tarayıcı istiyor. Güncel Chrome, Safari, Firefox ya da Edge yeterli.'); g.getExtension('WEBGL_lose_context')?.loseContext(); ilerle();
  await Promise.all(['500 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '500 16px "Barlow"', '400 40px "Caveat Brush"', '600 40px "Caveat"'].map((f) => document.fonts.load(f, 'BAGAJ ğüşıöçĞÜŞİ').catch(() => {}))); await betik('./lib/theatre-core.min.js');
  const [D, O, C, G, U, S] = await Promise.all([import('./oyun/dunya.js'), import('./oyun/oyun.js'), import('./oyun/carpisma.js'), import('./oyun/girdi.js'), import('./oyun/arayuz.js'), import('./oyun/ses.js')]); KALITE = D.KALITE; oto = ayar.kalite === 'oto';
  dunya = new D.Dunya($('tuval'), { kalite: oto ? varsayilanKalite() : ayar.kalite }); sesler = new S.Sesler(); const sesIsi = sesler.yukle((o) => { oS = o; ilerle(); }).catch((e) => { console.warn('Sesler yüklenemedi:', e); sesler.dizin = null; oS = 1; }); const carp = new C.Carpisma(); dunya.dehlizTohum = kayit.d?.bolum === 4 ? kayit.d.dehliz ?? 41 : 1 + Math.floor(Math.random() * 1e6); await dunya.kur(carp, (o) => { oD = o; ilerle(); });
  girdi = new G.Girdi($('tuval')); const arayuz = new U.Arayuz(); oyun = new O.Oyun({ dunya, carp, girdi, arayuz, sesler, ayar: { ...ayar } }); arayuz.bagla(oyun); kolm = new KolMenu(girdi, oyun, { duraklat, surdur }); await oyun.sahneler.hazir; await bekle(0); oyun.surus.kur(); oD = 1; ilerle(); oyun.kayitYaz = (d) => kayit.yaz(d); oyun.sonKayit = () => kayit.d || oyun.d; oyun.bittiMi = bitti; bagla(); ayarUygula();
  // prova: her mekân bir kez küçük boyda çizilir, gölgelendiriciler oyun sırasında derlenmez
  await prova(); await sesIsi; oS = oP = 1; ilerle();
}
async function prova() {
  const d = dunya, k = d.kam; d.r.setSize(192, 108, false); d.hat.kur(192, 108, KALITE[d.kaliteAd]); d.en = 16 / 9; k.aspect = d.en; oyun.gorev.hazirla(); const l = [[-1, 1.7, 12, 0, 0], [-92, 3.3, 55.5, 2.4, 0], [-76, 4, -70, 0.6, 0], [-159, 2.4, -86, -0.7, 0], [-207, 24.6, 86, 0.4, -0.1], [-262, 2.4, 70, 1.5, 0], [-258, 4.3, -30, 1.57, 0], [-143, -38.4, 0, -1.57, 0], [-104, -38.4, 0.5, -1.57, -0.2], [1.55, 0.6, -1.3, 0, 0.1]]; let n = 0;
  for (const [x, y, z, a, p] of l) { d.bak({ x, y, z }, a, p, 0, 68); d.fener.guc = 1; d.fener.poz.copy(k.position); d.fener.yon.set(-Math.sin(a), 0, -Math.cos(a)); d.arabaD.kapak = n % 2; oyun.canavar.fig.kok.visible = true; oyun.canavar.fig.kok.position.set(x - Math.sin(a) * 3, y - 1.6, z - Math.cos(a) * 3); oyun.surucu.kok.visible = oyun.kefen.visible = oyun.beden.kok.visible = true; oyun.eller.kok.visible = true; for (const { m } of oyun.esyalar) m.visible = true; d.guncelle(n * 0.1, 0.016, null); d.ciz(0.016); oP = ++n / l.length; ilerle(); await bekle(0); }
  { const S = oyun.surus; S.basla(0); oyun.durum = 'bos'; S.w.far = S.w.motor = S.w.gosterge = 1; S.w.karart = 0; S.aynaGerek = true; for (const m of [30, 1540]) { S.w.s = m; S.O = { acik: true, tur: 'kos', geri: true, yon: 0, evre: 0 }; S.gorunum(0.016); S.ciz(0.016); await bekle(0); } S.cik(); }
  oyun.canavar.fig.kok.visible = oyun.surucu.kok.visible = oyun.kefen.visible = false; d.arabaD.kapak = 0;
}

// --- oyuna giriş ---
async function gir({ zorluk, devam }) {
  sesAc(); mod('oyun'); $('oyun').hidden = false; for (const i of ['duraklat', 'olum', 'bitti']) $(i).hidden = true; $('film').pause(); if (matchMedia('(pointer: coarse)').matches) { try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* izin yok */ } }
  const hazir = (yuk ??= yukle()).then(() => null, (e) => { yuk = null; return e; });
  if (devam) $('yukleme').hidden = false; else await filmOynat(hazir);
  $('yukleme').hidden = false; const h = await hazir; if (h) return hata(h.message); await sesler.ac(sesOn); ayarUygula(); boyut(); if (!dongude) { dongude = true; requestAnimationFrame(dongu); }
  if (devam && kayit.d) { oyun.yukle(kayit.d); oyun.arayuz.bolum(oyun.d.bolum, ['', 'Aynı Yol', 'Kulübe', 'Dört Çivi', 'Zindan', 'Yük', 'Kül'][oyun.d.bolum]); } else { oyun.yeni(zorluk); oyun.gorev.basla(); oyun.kaydet(); oyun.arayuz.bolum(1, 'Aynı Yol'); }
  girdi.acik = true; oyun.sonMs = performance.now(); $('yukleme').hidden = true; $('tuval').focus({ preventScroll: true }); dokunBak();
}
/** Ses bağlamı ilk tıklamada açılır (telefonlar bunu şart koşar), yükleme bitince oyuna verilir */
let sesOn = null; function sesAc() { try { const C = window.AudioContext || window.webkitAudioContext; if (!C || sesOn) return void sesOn?.resume?.(); sesOn = new C({ latencyHint: 'interactive' }); sesOn.resume?.(); const o = sesOn.createBufferSource(); o.buffer = sesOn.createBuffer(1, 1, 22050); o.connect(sesOn.destination); o.start(0); } catch { /* ses yok, oyun sessiz açılır */ } }
for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, () => { if (sesOn?.state === 'suspended' && oyun?.durum !== 'duraklat' && kok.dataset.mod === 'oyun') sesOn.resume?.(); }, true);
function filmOynat(hazir) {
  return new Promise((ok) => {
    const k = $('girisfilm'), v = $('girisv'), tus = (e) => { if ((e.code === 'Space' || e.code === 'Escape') && !e.repeat && performance.now() - bas > 700) { e.preventDefault(); bit(); } }, bas = performance.now(), kolla = setInterval(() => { const k = kolBul(); if (k && (k.buttons[0]?.pressed || k.buttons[9]?.pressed) && performance.now() - bas > 700) bit(); }, 90), bit = () => { clearInterval(kolla); removeEventListener('keydown', tus, true); v.pause(); v.removeAttribute('src'); v.load(); k.hidden = true; ok(); }; k.hidden = false; $('filmigec').hidden = false; let yedek = false; filmBagla(v); v.volume = ayar.ses; v.onended = bit; $('filmigec').onclick = bit; addEventListener('keydown', tus, true); v.onerror = async () => { if (!v.getAttribute('src') || v.dataset.dort === '1' || performance.now() - (+v.dataset.gec || -1e4) < 150) return; if (yedek) return bit(); yedek = true; await filmYedek(v); v.play().catch(bit); };
    v.play().catch(() => { v.muted = true; v.play().catch(bit); }); hazir.then((h) => { if (h) bit(); });
  });
}

// --- döngü, boyut, kalite ---
function boyut() { if (!dunya?.r) return; dunya.boyutla(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)); }
let bT; addEventListener('resize', () => { clearTimeout(bT); bT = setTimeout(boyut, 140); });
let yavas = 0, say = 0, top = 0; function olc(ms) { if (!oto || ms > 400 || !['oyun', 'surus'].includes(oyun.durum)) return; top += ms; if (++say < 50) return; const o = top / say; say = top = 0; yavas = o > 26 ? yavas + 1 : 0; if (yavas < 2) return; yavas = 0; if (dunya.olcekEk > 0.6) { dunya.olcekEk = Math.max(0.58, dunya.olcekEk * (o > 45 ? 0.7 : 0.84)); boyut(); } else if (dunya.kaliteAd !== 'dusuk') { dunya.kalite('dusuk'); dunya.olcekEk = 0.9; boyut(); } }
let onceki = 0; function dongu(ms) { requestAnimationFrame(dongu); if (kok.dataset.mod !== 'oyun' || document.hidden || !oyun) return; olc(ms - onceki); onceki = ms; kolm.adim(); oyun.kare(ms); $('tikla').hidden = !(!girdi.dokunmatik && !girdi.kilitli && !girdi.kilitRed && ['oyun', 'surus'].includes(oyun.durum)); }

// --- duraklatma ve menüler ---
function duraklat() { if (!oyun || !girdi.acik || (girdi.escYeni && performance.now() - girdi.escT < 1500) || !['oyun', 'surus', 'sahne', 'mini', 'nisan', 'bagaj', 'harita', 'pano', 'defter'].includes(oyun.durum)) return; if (['harita', 'pano'].includes(oyun.durum)) oyun.arayuz.pencereKapat(); eski = oyun.durum; durT = performance.now(); if (eski === 'oyun') oyun.kaydet(); oyun.durum = 'duraklat'; girdi.birak(); girdi.basili.clear(); sesler.duraklat(true); $('durbilgi').textContent = `Yakalanma: ${oyun.d.yakalanma}. Süre: ${Math.floor(oyun.d.sure / 60)} dakika.${girdi.dokunmatik ? '' : ' Dönünce fare yeniden bakışa bağlanır.'}`; $('surusgec').hidden = eski !== 'surus'; $('duraklat').hidden = false; $('surdur').focus(); }
let eski = 'oyun', durT = 0; function surdur() { if (oyun.durum !== 'duraklat') return; $('duraklat').hidden = true; oyun.durum = eski; oyun.sonMs = performance.now(); girdi.vuruldu.clear(); sesler.duraklat(false); if (!girdi.dokunmatik) girdi.kilitle(); $('tuval').focus({ preventScroll: true }); }
function siteyeDon() { sesler?.karacam?.(null); if (oyun) { if (oyun.durum === 'duraklat') { oyun.durum = eski; if (eski === 'oyun') oyun.kaydet(); } oyun.durum = 'bos'; oyun.surus.cik(); oyun.arayuz.sahne(false); oyun.arayuz.bagaj(false); oyun.arayuz.mini(null); oyun.arayuz.nisan(null); girdi.acik = false; girdi.birak(); sesler.sozKes(); sesler.muzik(null); sesler.duraklat(true); } kayit.bosalt(); for (const i of ['duraklat', 'olum', 'bitti', 'yukleme']) $(i).hidden = true; $('oyun').hidden = true; mod('site'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); kayitGoster(); scrollTo(0, 0); }
function bitti(son) { kayit.yaz(structuredClone(oyun.d)); kayit.bosalt(); girdi.birak(); girdi.acik = false; $('bittib').textContent = { iyi: 'Isındı', yarim: 'Yarım Kaldı', kotu: 'Üşüyor' }[son]; const h = Object.values(oyun.d.hatira).filter(Boolean).length, yok = oyun.eksikHatira(); $('bittim').textContent = `${Math.floor(oyun.d.sure / 60)} dakika, ${oyun.d.yakalanma} kez yakalanma, ${h}/3 hatıra. ${son === 'iyi' ? 'Üç hatıra da ateşe onunla girdi.' : `Ormanda kalan: ${yok.join('; ')}. Üçü de bulununca son değişiyor.`}`; $('bitti').hidden = false; $('bittisite').focus(); }
function hata(m) { mod('hata'); $('hatametin').textContent = m; $('hata').hidden = false; $('oyun').hidden = true; } $('hatayenile').onclick = () => location.reload();

/* Tam ekranda Esc tarayıcının tuşudur: sayfaya haber vermeden tam ekrandan çıkar. Harita, kâğıt ya da bulmaca açıkken çıkılırsa istenen o pencereyi kapatmaktır; pencere kapanır, oyun sürer. Tam ekrana ilk tuşta ya da tıklamada geri dönülür.
   itch.io'da oyun bir çerçevenin içindedir, tam ekran olan dıştaki sayfadır ve bunu söyleyen bir olay gelmez: çerçevenin birden küçülmesinden anlaşılır */
const tamMi = () => !!document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches || (innerWidth >= screen.width - 1 && innerHeight >= screen.height - 1); let tam = false, tamDon = false, olcu = [innerWidth, innerHeight];
function tamBak(kuculdu) { const v = tamMi(), cikti = (tam && !v) || kuculdu; tam = v; if (!cikti || !oyun || !girdi || girdi.dokunmatik || kok.dataset.mod !== 'oyun') return; const buyuktu = kuculdu !== 1; if (oyun.arayuz.pencereKapat()) { girdi.escKapandi(); tamDon = buyuktu; } else if (buyuktu && ['oyun', 'duraklat', 'surus', 'sahne', 'bagaj'].includes(oyun.durum)) tamDon = true; }
function tamAc(e) { if (!tamDon || e.code === 'Escape' || kok.dataset.mod !== 'oyun' || (oyun?.durum === 'duraklat' && !e.target.closest?.('#surdur'))) return; tamDon = false; document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.(['Escape']).catch(() => {})).catch(() => {}); }
document.addEventListener('fullscreenchange', () => tamBak(0)); for (const t of ['pointerdown', 'keydown']) addEventListener(t, tamAc, true);
addEventListener('resize', () => { const [g, y] = olcu; olcu = [innerWidth, innerHeight]; const k = self !== top && innerWidth <= g && innerHeight <= y && (innerWidth < g * 0.98 || innerHeight < y * 0.98) ? (g >= screen.width * 0.9 && y >= screen.height * 0.8 ? 2 : 1) : 0; setTimeout(() => tamBak(k), 50); });

function dokunBak() { kok.classList.toggle('dokunma', girdi.dokunmatik); $('dokun').hidden = !girdi.dokunmatik; }
function bagla() {
  girdi.kilitCozuldu = () => { /* bulmaca açıkken Esc bulmacayı kapatır; pencere değiştirilince ise oyun durur */ if (document.hasFocus() && ['mini', 'nisan'].includes(oyun.durum) && oyun.arayuz.pencereKapat()) return girdi.escKapandi(); if (['oyun', 'surus', 'sahne', 'mini', 'nisan', 'bagaj', 'defter'].includes(oyun.durum)) duraklat(); }; girdi.cubuk = (c) => { dokunBak(); const e = $('cubuk'); e.style.display = c ? 'block' : 'none'; if (c) { e.style.left = c.x + 'px'; e.style.top = c.y + 'px'; e.firstElementChild.style.transform = `translate(${c.dx}px,${c.dy}px)`; } };
  for (const b of document.querySelectorAll('#dokun button')) { const t = b.dataset.t, bas = (e) => { e.preventDefault(); if (t === 'duraklat') return duraklat(); if (t === 'harita') return oyun.arayuz.haritaAc(); girdi.dugme(t, true); b.setPointerCapture?.(e.pointerId); }; b.addEventListener('pointerdown', bas); for (const o of ['pointerup', 'pointercancel']) b.addEventListener(o, () => girdi.dugme(t, false)); b.addEventListener('contextmenu', (e) => e.preventDefault()); } $('tekme').onpointerdown = (e) => { e.preventDefault(); girdi.dugme('kullan', true); setTimeout(() => girdi.dugme('kullan', false), 60); };
  $('surusgec').onclick = () => { surdur(); oyun.surus.gec(); }; $('surdur').onclick = surdur; $('sonkayit').onclick = () => { $('duraklat').hidden = true; sesler.duraklat(false); oyun.arayuz.sahne(false); oyun.arayuz.bagaj(false); oyun.yukle(kayit.d || oyun.d); if (!girdi.dokunmatik) girdi.kilitle(); }; $('ayarac').onclick = () => { ayarDoldur(); $('ayarlar').showModal(); }; $('cikis').onclick = $('bittisite').onclick = $('olumcik').onclick = siteyeDon; $('olumdevam').onclick = () => { $('olum').hidden = true; oyun.olumdenDon(); if (!girdi.dokunmatik) girdi.kilitle(); }; $('atla').onclick = () => oyun.arayuz.atlaBasildi(); $('tikla').onclick = () => girdi.kilitle();
  addEventListener('keydown', (e) => { if (kok.dataset.mod !== 'oyun' || $('ayarlar').open) return; if (e.code === 'Escape') { if (e.repeat) return; if (oyun.durum === 'duraklat') { if (performance.now() - durT > 350) surdur(); } else if (['oyun', 'surus', 'sahne', 'bagaj', 'defter'].includes(oyun.durum)) duraklat(); } else if (oyun.durum === 'oyun' && ['KeyM', 'Tab'].includes(e.code)) { e.preventDefault(); girdi.vuruldu.clear(); oyun.arayuz.haritaAc(); e.stopImmediatePropagation(); } else if (oyun.durum === 'oyun' && e.code === 'KeyJ') { oyun.arayuz.haritaAc('kagit'); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { duraklat(); kayit.bosalt(); } }); addEventListener('pagehide', () => { if (oyun?.durum === 'oyun') oyun.kaydet(); }); $('tuval').addEventListener('webglcontextlost', (e) => { e.preventDefault(); hata('Ekran kartı bağlantısı koptu. Sayfa yenilenince oyun son kayıttan sürer.'); });
}
// denetim araçları için
window.__bagaj = { get oyun() { return oyun; }, get dunya() { return dunya; }, kayit, yukle: () => (yuk ??= yukle()), boyut, mod, ayar, gir };
