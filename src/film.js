// Filmi video öğesine bağlar. Tek dosya varsa doğrudan; dosya boyu sınırlı sunucularda parçaları sırayla akıtır.
const M0 = document.querySelector('meta[name="film-parca"]'), [ADET, SURE, TUR, KOD] = M0 ? M0.content.split('|') : [], yol = (i) => `./video/film-${KOD}-${i}.bin`; // KOD içerikten gelir: film değişince eski parçalarla karışmaz
const birKez = (e, ad) => new Promise((ok) => e.addEventListener(ad, ok, { once: true }));

/** Paketinde 4K kopya bulunan yayında (meta film-4k) büyük ekranda o açılır; telefonda, veri tasarrufunda ve yavaş bağlantıda hafif kopya */
const DORT = document.querySelector('meta[name="film-4k"]')?.content;
function dortK() { const c = navigator.connection; return !!DORT && !matchMedia('(pointer: coarse)').matches && Math.max(screen.width, screen.height) * (devicePixelRatio || 1) >= 1500 && !c?.saveData && !(c?.downlink < 9 || /(^|-)[23]g$/.test(c?.effectiveType || '')) && document.createElement('video').canPlayType('video/mp4; codecs="avc1.640033, mp4a.40.2"') !== ''; }
/** 4K takılırsa kaldığı yerden hafif kopyayla sürer */
function hafifeGec(v) { if (v.dataset.dort !== '1') return; v.dataset.dort = '0'; v.dataset.gec = performance.now(); const t = v.currentTime, oyn = !v.paused || v.autoplay; v.src = './video/film.mp4'; v.addEventListener('loadedmetadata', () => { v.currentTime = t; if (oyn) v.play().catch(() => {}); }, { once: true }); v.load(); }
function dortBagla(v) {
  v.dataset.dort = '1'; v.src = DORT; let bek = 0, top = 0; const dur = () => { clearTimeout(bek); bek = setTimeout(() => hafifeGec(v), v.currentTime > 0.5 ? 3500 : 7000); }, sur = () => clearTimeout(bek); dur();
  v.addEventListener('waiting', () => { if (v.dataset.dort !== '1') return; if (++top > 4) return hafifeGec(v); dur(); }); v.addEventListener('playing', sur); v.addEventListener('error', () => { if (v.dataset.dort === '1' && v.getAttribute('src')) hafifeGec(v); }, true);
  /* çözücü yetişemiyorsa: ilk on saniyede karelerin beşte birinden çoğu düşerse */ const b = setInterval(() => { if (v.dataset.dort !== '1' || !v.getAttribute('src')) return clearInterval(b); const q = v.getVideoPlaybackQuality?.(); if (q && q.totalVideoFrames > 90) { if (q.droppedVideoFrames / q.totalVideoFrames > 0.2) hafifeGec(v); if (q.totalVideoFrames > 260) clearInterval(b); } }, 1000);
}

export function filmBagla(v) {
  if (!ADET && dortK()) return dortBagla(v);
  if (!ADET) { v.src = './video/film.mp4'; return; }
  const M = window.ManagedMediaSource || window.MediaSource; if (!M?.isTypeSupported?.(TUR)) return void filmYedek(v);
  const m = new M(), ben = URL.createObjectURL(m); v.disableRemotePlayback = true; v.src = ben;
  m.addEventListener('sourceopen', async () => {
    try {
      const b = m.addSourceBuffer(TUR); m.duration = +SURE; let top = 0;
      for (let i = 1; i <= +ADET; i++) {
        const y = await fetch(yol(i)); if (!y.ok) throw new Error(y.status); const o = y.body.getReader();
        for (;;) { const { done, value } = await o.read(); if (done) break; if (v.src !== ben || m.readyState === 'closed') return void o.cancel(); b.appendBuffer(value); await birKez(b, 'updateend'); if ((top += value.length) > 9e5 && !v.dataset.oynadi && v.paused) await birKez(v, 'play'); v.dataset.oynadi = v.paused ? v.dataset.oynadi || '' : '1'; }
      }
      if (m.readyState === 'open') m.endOfStream();
    } catch (e) { console.warn('Film akıtılamadı, bütünüyle indiriliyor:', e); if (v.src === ben) filmYedek(v, true); }
  }, { once: true });
}
/** Bazı tarayıcılar akıtmayı bilmez ya da sunucu parça parça vermez: bütün film indirilip oynatılır */
export async function filmYedek(v, oynat = false) {
  try {
    const l = await Promise.all(ADET ? Array.from({ length: +ADET }, (_, i) => fetch(yol(i + 1)).then((y) => y.blob())) : [fetch('./video/film.mp4').then((y) => { if (!y.ok) throw 0; return y.blob(); })]);
    v.src = URL.createObjectURL(new Blob(l, { type: 'video/mp4' })); v.load(); if (oynat) await v.play();
  } catch { /* film yok, oyun yine açılır */ }
}
