// Çekim listesinden Theatre.js proje durumunu üretir:  node araclar/durum-uret.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { projeyiKur, ALTYAZI } from '../src/film/cekimler.js';
import { CEKIM, ISARET, SURE } from '../src/film/zaman.js';

const yol = (p) => fileURLToPath(new URL(p, import.meta.url));
const d = projeyiKur(); writeFileSync(yol('../src/film/bagaj.theatre-project-state.json'), JSON.stringify(d, null, 1));
mkdirSync(yol('./ses'), { recursive: true }); writeFileSync(yol('./ses/zaman.json'), JSON.stringify({ CEKIM, ISARET, SURE, ALTYAZI }, null, 1));
const o = d.sheetsById.Film.sequence.tracksByObject; let iz = 0, kare = 0; for (const k in o) for (const t of Object.values(o[k].trackData)) { iz++; kare += t.keyframes.length; }
console.log(`Theatre durumu yazıldı: ${SURE} sn, ${iz} iz, ${kare} anahtar kare`);
