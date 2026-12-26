// Filmi kare kare çizip MP4 yapar (Playwright ve ffmpeg gerekir):
//   node araclar/video-cek.mjs film.mp4 [genişlik=1280] [işçi=3] [kalite=orta] [başla] [bitir]
import { spawn } from 'node:child_process'; import { mkdirSync, writeFileSync, existsSync } from 'node:fs'; import { createRequire } from 'node:module';
const [,, cikti = 'film.mp4', G = '1280', N = '3', kalite = 'orta', bas = '0', bit = ''] = process.argv, FPS = 24;
const ist = createRequire(process.env.PLAYWRIGHT_KOK || import.meta.url), { chromium } = ist('playwright');
const adres = process.env.ADRES || 'http://localhost:5173/', w = +G, h = Math.round(w / 2.39 / 2) * 2, klasor = process.env.KARELER || './kareler'; mkdirSync(klasor, { recursive: true });
// Her işçi ayrı tarayıcı açar; yazılımla çizimde (ekran kartı yoksa) çekirdekler ancak böyle paylaşılıyor.
const ac = async () => { const t = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await t.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await c.addInitScript((k) => { try { localStorage.setItem('bagaj.kalite', k); } catch { /* */ } }, kalite); const p = await c.newPage(); p.on('pageerror', (e) => console.log('HATA', e.message)); await p.goto(adres); await p.waitForFunction(() => document.body.dataset.mod === 'acilis', null, { timeout: 300000 }); if (process.env.TAM) await p.evaluate(([w, h]) => { const d = __bagaj.dunya; const f = d.boyutla.bind(d); d.boyutla = () => { d.olcekEk = 1; f(w, h, 1, true); }; d.boyutla(); }, [w, h]); /* TAM=1: piksel bütçesi olmadan, istenen boyda çizer */ await p.evaluate(() => __bagaj.tekKare(0)); console.log('işçi hazır'); return p; };
const sure = bit ? +bit : 190.5, ilk = Math.round(+bas * FPS), son = Math.floor(sure * FPS) - 1, ad = (i) => `${klasor}/${String(i).padStart(5, '0')}.jpg`;
const PARCA = 24, isler = []; for (let i = ilk; i <= son; i += PARCA) isler.push(i); let biten = 0; const t0 = Date.now();
await Promise.all([...Array(+N)].map(async () => { const p = await ac(); while (isler.length) { const b = isler.shift(), e = Math.min(b + PARCA - 1, son); if (existsSync(ad(e)) && existsSync(ad(b))) { biten += e - b + 1; continue; }
  await p.evaluate((t) => __bagaj.tekKare(Math.max(0, t), 0), (b - 1) / FPS);
  for (let i = b; i <= e; i++) { await p.evaluate(([t, dt]) => __bagaj.tekKare(t, dt), [i / FPS, 1 / FPS]); writeFileSync(ad(i), await p.screenshot({ type: 'jpeg', quality: 93, timeout: 180000 })); biten++; }
  console.log(`${biten}/${son - ilk + 1} kare  ${((Date.now() - t0) / 1000).toFixed(0)} sn`); } await p.context().browser().close(); }));
console.log('kareler tamam, birleştiriliyor');
await new Promise((ok, red) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-start_number', ilk, '-i', `${klasor}/%05d.jpg`, '-ss', bas, '-i', './ses/bagaj.mp3', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', cikti].map(String), { stdio: 'inherit' }).on('close', (k) => (k ? red(new Error('ffmpeg ' + k)) : ok())));
console.log('hazır:', cikti);
