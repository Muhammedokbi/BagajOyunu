// Kapakların yazısını basar.  node kapak_yazi.mjs <resim klasörü> <çıktı klasörü>     resimler: ayna.png, ayna-genis.png, cami-son.png
import { createRequire } from 'node:module'; import { readFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node-tools/node_modules/')('playwright'); }
const [, , K, C] = process.argv, KOK = resolve(new URL('../..', import.meta.url).pathname), b64 = (f) => readFileSync(f).toString('base64'), yaz = (f) => `url(data:font/woff2;base64,${b64(`${KOK}/yazi/${f}.woff2`)})`, res = (f) => `url(data:image/png;base64,${b64(`${K}/${f}.png`)})`; mkdirSync(C, { recursive: true });
const FONT = `@font-face{font-family:D;font-weight:700;src:${yaz('barlow-condensed-700')};unicode-range:U+0000-00FF,U+0131}@font-face{font-family:D;font-weight:700;src:${yaz('barlow-condensed-ext-700')};unicode-range:U+0100-0130,U+0132-02BA,U+1E00-1EFF}`;
/* ad: [en, boy, resim, arka plan yeri, karartma, yazının yeri, başlık boyu, alt yazı, hizalama] */
const L = {
  'kapak': [630, 500, 'ayna', '50% 0%', 'linear-gradient(180deg,transparent 46%,rgba(3,5,9,.86) 88%)', 'left:34px;right:34px;bottom:26px', 176, 'Ormandan kimse çıkmadı.', 'V3'],
  'kapak-cami': [630, 500, 'cami-son', '25% 100%', 'linear-gradient(180deg,rgba(3,6,12,.62),transparent 46%)', 'left:32px;top:16px', 128, 'Oraya giremez.', 'V3'],
  'cami-genis': [1600, 900, 'cami-son', '50% 50%', 'linear-gradient(180deg,rgba(3,6,12,.55),transparent 44%)', 'left:86px;top:44px', 236, 'Oraya giremez.', 'V3'],
  'banner': [1280, 440, 'ayna-genis', '50% 50%', 'linear-gradient(90deg,transparent 44%,rgba(3,5,9,.80) 82%)', 'right:52px;bottom:44px', 200, 'Ormandan kimse çıkmadı.', 'V3'],
  'site': [1200, 630, 'cami-son', '50% 60%', 'linear-gradient(180deg,rgba(3,6,12,.55),transparent 46%)', 'left:60px;top:30px', 176, 'Oraya giremez.', 'V3'],
  'film-kapak': [1280, 536, 'ayna-genis', '30% 50%', 'linear-gradient(90deg,transparent 46%,rgba(3,5,9,.78) 84%)', 'right:64px;bottom:66px', 206, '', ''],
};
const b = await pw.chromium.launch(); for (const [ad, [w, h, r, yer, kar, konum, boy, alt, v]] of Object.entries(L)) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); await p.setContent(`<style>${FONT}*{margin:0}body{width:${w}px;height:${h}px;overflow:hidden;background:#05070b ${res(r)} ${yer}/cover;font-family:D;font-weight:700;color:#ece6d8}i{position:absolute;inset:0;background:${kar}}div{position:absolute;${konum}}h1{font-size:${boy}px;line-height:.86;letter-spacing:-.012em;text-shadow:0 2px 30px rgba(0,0,0,.55);display:flex;align-items:flex-start;gap:.07em}h1 b{font-size:.25em;line-height:1;color:#ff3a22;letter-spacing:0;margin-top:.36em}p{font-size:${Math.round(boy * 0.172)}px;line-height:1.1;color:#ff5a3c;margin:.30em 0 0 ${Math.round(boy * 0.042)}px;letter-spacing:.003em;text-shadow:0 1px 12px rgba(0,0,0,.8)}</style><i></i><div><h1>BAGAJ<b>${v}</b></h1>${alt ? `<p>${alt}</p>` : ''}</div>`);
  await p.evaluate(() => document.fonts.ready); if (!(await p.evaluate(() => document.fonts.check('700 40px D', 'BAGAJ')))) throw new Error('yazı tipi yüklenmedi'); await p.screenshot({ path: `${C}/${ad}.png` }); await p.close(); console.log(ad);
} await b.close();
