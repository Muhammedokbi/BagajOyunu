// Yeryüzündeki bütün yapılar ve yolun iki ucunu kapatan devrik ağaçlar.
import { Mesh, MeshBasicMaterial, PlaneGeometry, DoubleSide } from 'three';
import { Insaat, yonTabelasi } from './insaat.js';
import { YER, SINIR, SAHNE } from './harita.js';
import { cukurDunya, CUKUR_Y } from '../dunya/cukur.js';
import { kulubeKur } from './yer/kulube.js';
import { kampKur } from './yer/kamp.js';
import { degirmenKur } from './yer/degirmen.js';
import { kuleKur } from './yer/kule.js';
import { mezarlikKur } from './yer/mezarlik.js';
import { hizarKur } from './yer/hizar.js';
import { trafoKur } from './yer/trafo.js';
import { rastgele } from '../yardimci/matematik.js';
import { giydir, modelTak } from './model.js';

function cikisKur(D, C) { // toprağın altından çıkan taş ağız
  const M = D.M, Y = YER.cikis, k = new Insaat(D.sahne, C, M, Y.x, Y.y - 0.03, Y.z, -Math.PI / 2), r = rastgele(8);
  k.kure('toprak', 3.4, 0, -0.5, -3.0, { yarim: true, olc: [1.25, 0.95, 1.05], yan: 26, kat: 12, carp: true }); for (const s of [-1, 1]) { k.kutu('tas', 0.6, 2.4, 1.2, s * 1.05, 1.0, 0.3); k.kutu('tas', 0.5, 1.5, 1.6, s * 1.6, 0.6, 1.3, { ry: s * 0.5 }); } k.kutu('tas', 2.9, 0.5, 1.2, 0, 2.3, 0.3); k.kutu(new MeshBasicMaterial({ color: 0x000000 }), 1.55, 2.1, 0.05, 0, 1.0, -0.1, { golge: false }); for (let i = 0; i < 9; i++) k.kure('tas', 0.16 + r() * 0.3, (r() - 0.5) * 5, 0.05, 0.6 + r() * 2.2, { tas: true });
  const g = k.grup(-0.72, 0, 0.35, 0); for (let i = 0; i < 6; i++) { const b = new Mesh(new PlaneGeometry(0.035, 2.0), M.pas); b.position.set(0.12 + i * 0.24, 1.0, 0); b.material.side = DoubleSide; g.add(b); } giydir(D, 'cikis', k, { parmaklik: g }); yonTabelasi(k, 3.4, 3.6, [['Cami', 90]]); k.bitir();
  return { ins: k, parmaklik: g, nok: { on: k.v(0, 0, 2.6), agiz: k.v(0, 1.0, 0.5) } };
}
function yolSonlari(D, C) { // fırtınada devrilen çamlar yolu iki yandan kapatır
  const g = new Insaat(D.sahne, C, D.M, 0, 0, 0, 0), r = rastgele(19); for (const [z, a] of [[34, 0.35], [-38, -0.3]]) for (let i = 0; i < 3; i++) { const y = 0.28 + i * 0.36, x = -1 + i * 0.6, q = a + (r() - 0.5) * 0.5, zz = z + (r() - 0.5) * 1.6; C.kutu(x, zz, 7.5, 0.3, q, -1, 1.7, { gor: false, tur: 'agac' }); if (D.model?.cikis?.devrik) { const dg = g.grup(x, y, zz, q); dg.rotation.x = i * 1.9; dg.rotation.order = 'YXZ'; modelTak(D.model.cikis, 'devrik', dg, D.MM); continue; } g.boru('kutuk', 0.2, 0.32, 15, x, y, zz, { rz: Math.PI / 2, ry: q, yan: 10 }); for (let j = 0; j < 9; j++) g.boru('kutuk', 0.02, 0.05, 1.1 + r(), x + Math.cos(q) * (j * 1.3 - 5), y + 0.4 + r() * 0.3, zz - Math.sin(q) * (j * 1.3 - 5), { rx: (r() - 0.5) * 2, rz: (r() - 0.5) * 2, yan: 5 }); }
  yonTabelasi(g, -5.2, 7.0, [['Kulübe', 138]]); g.bitir(); return { ins: g };
}

export function mekanlariKur(D, C) {
  const y = { kulube: kulubeKur(D, C), kamp: kampKur(D, C), degirmen: degirmenKur(D, C), kule: kuleKur(D, C), mezarlik: mezarlikKur(D, C), hizar: hizarKur(D, C), cikis: cikisKur(D, C), trafo: trafoKur(D, C), yol: yolSonlari(D, C) };
  // çukurun dibindeki mühürlü kapak
  const c = SAHNE.cukur, [kx, kz] = cukurDunya(-0.35, 0), k = new Insaat(D.sahne, C, D.M, kx, CUKUR_Y - c.derin - 0.02, kz, c.yon + Math.PI / 2); k.kutu('tas', 1.02, 0.16, 0.94, 0, 0.05, 0, { carp: false }); const delik = k.kutu(new MeshBasicMaterial({ color: 0x000000 }), 0.62, 0.02, 0.62, 0, 0.135, 0, { carp: false, golge: false }); void delik; const kapak = k.grup(0.62, 0.2, 0.1, 0.4); { const m = new Mesh(new PlaneGeometry(1, 1), D.M.tas); void m; } const kap = k.kutu('demir', 0.7, 0.06, 0.7, 0.62, 0.22, 0.22, { carp: false, rz: 0.5, ry: 0.3 }); void kap; void kapak; for (const [x, z] of [[-0.4, -0.38], [0.4, -0.38], [-0.4, 0.38], [0.4, 0.38]]) k.boru('koyu', 0.035, 0.035, 0.03, x, 0.13, z); giydir(D, 'cikis', k, {}, [], 'kapak'); k.bitir();
  // çukurun ağzında düşmeyi önleyen engel
  C.kutu(c.x, c.z, c.boy / 2 + 0.05, c.en / 2 + 0.05, c.yon - Math.PI / 2, -2, 1.4, { gor: false, tur: 'cukur' });
  y.cukur = { ins: k, nok: { kenar: { x: c.x + 1.9, z: c.z + 0.2 } } };
  // sınır
  const ox = (SINIR.x0 + SINIR.x1) / 2, w = (SINIR.x1 - SINIR.x0) / 2; for (const z of [SINIR.z0 + 5, SINIR.z1 - 5]) C.kutu(ox, z, w + 5, 0.5, 0, -10, 40, { gor: false, tur: 'sinir' }); C.kutu(SINIR.x0 + 5, 0, 0.5, 150, 0, -10, 40, { gor: false, tur: 'sinir' }); C.kutu(8.6, 0, 0.5, 150, 0, -10, 40, { gor: false, tur: 'sinir' });
  y.eleme = (kam, yerAlti) => { for (const ad in y) { const i = y[ad].ins; if (!i) continue; const R = { kule: 30, hizar: 22, degirmen: 26, mezarlik: 20, kamp: 16, kulube: 14, trafo: 24, yol: 60 }[ad] || 8, gor = ad === 'kule' || (ad === 'hizar' && y.hizar.cami) ? 110 : 58; const uz = Math.hypot(kam.x - i.x, kam.z - i.z); i.kok.visible = !yerAlti && uz < gor + R; if (i.ic) for (const g of i.ic) g.visible = uz < R + 16; } };
  y.saklan = Object.values(y).flatMap((m) => m.saklan || []); y.kapilar = Object.values(y).flatMap((m) => m.ins?.kapilar || []);
  return y;
}
