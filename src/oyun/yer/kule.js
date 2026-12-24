// Yangın gözetleme kulesi: altı kol merdiven, tepede camsız kabin, yön masası, kilitli dolap, kapak ve siren.
import { Mesh, MeshStandardMaterial, BoxGeometry, TorusGeometry, CylinderGeometry, RingGeometry } from 'three';
import { Insaat, yaziDokusu, yonTabelasi, DAR } from '../insaat.js';
import { YER } from '../harita.js';
import { TAU } from '../../yardimci/matematik.js';

export const KULE = { kat: 6, cik: 2.6, basamak: 13, ust: 15.6 };
export function kuleKur(D, C) {
  const M = D.M, Y = YER.kule, k = new Insaat(D.sahne, C, M, Y.x, Y.y - 0.02, Y.z, 0), { kat, cik, basamak, ust } = KULE, merdiven = [];
  // ayaklar ve çaprazlar
  for (const x of [-2.55, 2.55]) for (const z of [-1.65, 1.65]) k.kutu('ahsap', 0.26, ust + 0.6, 0.26, x, ust / 2, z, { gor: false });
  for (const x of [-2.55, 2.55]) for (const s of [1]) k.kutu('ahsap', 0.2, ust + 0.4, 0.2, x, ust / 2, -3.7, { gor: false, carp: true }), void s;
  for (let i = 0; i < kat; i++) for (const s of [1, -1]) { const y = cik * (i + 0.5); for (const z of [-1.65, 1.65]) k.kutu('ahsap', 5.6, 0.1, 0.07, 0, y, z + Math.sign(z) * 0.1, { rz: s * 0.47, carp: false }); if (i > 0) for (const x of [-2.55, 2.55]) k.kutu('ahsap', 0.07, 0.1, 4.0, x + Math.sign(x) * 0.1, y, -0.0, { rx: s * 0.6, carp: false }); }
  // merdiven kolları
  for (let i = 0; i < kat; i++) {
    const yon = i % 2 ? -1 : 1, z = yon > 0 ? -0.78 : 0.78, y0 = i * cik; merdiven.push([-1.95 * yon, y0, z]);
    for (let j = 0; j < basamak; j++) { const x = yon * (-1.6 + (3.2 * (j + 0.5)) / basamak), y = y0 + ((j + 1) * cik) / basamak; k.kutu('ahsap', 0.27, 0.045, 1.24, x, y - 0.022, z, { carp: false }); k.taban(x, z, 0.135, 0.68, y); }
    for (const s of [-1, 1]) { k.kutu('ahsap', 4.2, 0.2, 0.05, 0, y0 + cik / 2 - 0.05, z + s * 0.64, { rz: yon * Math.atan2(cik, 3.2), carp: false }); k.kutu('ahsap', 4.2, 0.06, 0.06, 0, y0 + cik / 2 + 0.95, z + s * 0.66, { rz: yon * Math.atan2(cik, 3.2), carp: false }); }
    const lx = yon * 2.0; merdiven.push([yon * 1.95, y0 + cik, z]); if (i < kat - 1) { k.kutu('ahsap', 0.95, 0.07, 3.1, lx, y0 + cik - 0.035, 0, { carp: false }); k.taban(lx, 0, 0.5, 1.55, y0 + cik); k.kutu('ahsap', 0.06, 0.06, 3.1, yon * 2.45, y0 + cik + 1.0, 0, { carp: false }); }
  }
  // korkuluk çarpışmaları: ortada ayırıcı, dışta dört yan; girişi batıda
  const [ax, az] = [k.x, k.z]; const D0 = k.y - 1, U0 = k.y + ust - 0.1; C.kutu(ax, az, 1.55, 0.06, 0, k.y + 0.2, U0, { gor: false }); for (const s of [-1, 1]) C.kutu(ax, az + s * 1.6, 2.6, 0.08, 0, D0, U0, { gor: false }); C.kutu(ax + 2.55, az - 0.8, 0.08, 0.8, 0, D0, U0, { gor: false }); C.kutu(ax + 2.55, az + 0.8, 0.08, 0.8, 0, k.y + 2.4, U0, { gor: false }); C.kutu(ax - 2.55, az + 0.8, 0.08, 0.8, 0, D0, U0, { gor: false }); C.kutu(ax - 2.55, az - 0.8, 0.08, 0.8, 0, k.y + 2.4, U0, { gor: false });
  // girişler: batıda merdivenin dibi, doğuda alttan geçen koridor. İkisinde de tabela, kapalı yarıda tahta
  const tab = yaziDokusu(512, 128, (g) => { g.fillStyle = '#d8cba6'; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(60,40,20,${0.03 + (i % 5) * 0.015})`; g.fillRect((i * 83) % 512, (i * 37) % 128, 70 + (i % 4) * 50, 2); } g.strokeStyle = '#8a1c10'; g.lineWidth = 10; g.strokeRect(9, 9, 494, 110); g.fillStyle = '#1d150c'; g.font = `700 82px ${DAR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MERDİVEN', 256, 69); }), tabM = new MeshStandardMaterial({ map: tab, roughness: 0.8, emissive: 0xffffff, emissiveMap: tab, emissiveIntensity: 0.34 });
  for (const [s, z] of [[-1, -0.8], [1, 0.8]]) { const x = s * 2.62; for (const q of [-0.72, 0.72]) k.kutu('acik', 0.12, 2.36, 0.12, x, 1.18, z + q, { carp: false }); k.kutu('acik', 0.14, 0.14, 1.62, x, 2.4, z, { carp: false }); k.kutu('acik', 0.05, 0.42, 1.5, x, 2.72, z, { carp: false }); k.levha(tabM, 1.42, 0.355, x + s * 0.032, 2.72, z, { ry: s * Math.PI / 2, golge: false }); for (let i = 0; i < 4; i++) k.kutu('ahsap', 0.04, 0.17, 1.52, s * 2.6, 0.32 + i * 0.52, -z, { carp: false, rx: (i % 2 ? 1 : -1) * 0.03 }); }
  // kabin döşemesi (merdiven deliği açık)
  const doseme = (x0, x1, z0, z1) => { k.kutu('ahsap', x1 - x0, 0.09, z1 - z0, (x0 + x1) / 2, ust - 0.045, (z0 + z1) / 2, { carp: false }); k.taban((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, ust); };
  doseme(-2.7, 2.7, -3.9, 0.1); doseme(0.85, 2.7, 0.1, 1.7); doseme(-2.7, -1.6, 0.1, 1.7); doseme(-1.6, 0.85, 1.48, 1.7);
  for (const [x, z, w, d] of [[0, 1.7, 5.5, 0.08], [0, -3.9, 5.5, 0.08], [-2.7, -1.1, 0.08, 5.6], [2.7, -1.1, 0.08, 5.6]]) { k.kutu('ahsap', w, 0.95, d, x, ust + 0.475, z, { gor: false }); k.kutu('ahsap', w + 0.08, 0.05, d + 0.1, x, ust + 0.97, z, { carp: false }); } for (const x of [-2.7, 0, 2.7]) for (const z of [-3.9, -1.1, 1.7]) if (x || z !== -1.1) k.kutu('ahsap', 0.1, 2.3, 0.1, x, ust + 1.15, z, { gor: false, carp: false });
  const cat = new Insaat(D.sahne, C, M, k.x, k.y, k.z - 1.1, 0); cat.cati('sac', 5.4, 5.6, ust + 2.3, 0.42, 0.55); for (const x of [-2.7, 2.7]) cat.ucgen('ahsap', 5.6, 1.2, 0.08, x, ust + 2.3, 0, { ry: Math.PI / 2 }); cat.bitir();
  // merdiven deliğinin kenar korkuluğu ve kapak
  k.kutu('ahsap', 2.45, 0.06, 0.06, -0.38, ust + 0.9, 0.1, { carp: false }); C.kutu(ax - 0.38, az + 0.1, 1.2, 0.04, 0, k.y + ust - 0.05, k.y + ust + 0.95, { gor: false }); k.kutu('ahsap', 0.06, 0.95, 0.06, -1.6, ust + 0.47, 0.1, { carp: false }); k.kutu('ahsap', 0.06, 0.95, 0.06, 0.85, ust + 0.47, 0.1, { carp: false });
  C.kutu(ax + 0.85, az + 0.8, 0.04, 0.68, 0, k.y + ust + 0.4, k.y + ust + 0.95, { gor: false });
  const kapak = k.grup(-0.38, ust + 0.03, 1.46); { const m = new Mesh(new BoxGeometry(2.4, 0.06, 1.34), M.acik); m.position.set(0, 0, -0.67); m.castShadow = m.receiveShadow = true; const s = new Mesh(new BoxGeometry(0.5, 0.05, 0.06), M.demir); s.position.set(-0.7, 0.05, -1.2); kapak.add(m, s); } kapak.rotation.x = -1.5; // açık: duvara yaslı
  const kapakCarp = C.kutu(ax - 1.62, az + 0.8, 0.06, 0.68, 0, k.y + ust - 0.3, k.y + ust + 1.2, { gor: false, tur: 'kapi' }); kapakCarp.pasif = true;
  // yön masası (alidat): 36 bölmeli pirinç halka
  const mx = 0.7, mz = -1.7; k.boru('ahsap', 0.09, 0.14, 0.92, mx, ust + 0.46, mz, { carp: true }); k.boru('ahsap', 0.47, 0.47, 0.06, mx, ust + 0.94, mz, { yan: 36, carp: true });
  const kad = new MeshStandardMaterial({ roughness: 0.45, metalness: 0.3, map: yaziDokusu(1024, 1024, (g) => { g.fillStyle = '#6d5a2c'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); g.strokeStyle = g.fillStyle = '#120c04'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 72; i++) { g.save(); g.rotate((i * TAU) / 72); g.lineWidth = i % 2 ? 4 : 8; g.beginPath(); g.moveTo(0, -500); g.lineTo(0, i % 2 ? -470 : -440); g.stroke(); if (i % 2 === 0) { g.font = `700 52px ${DAR}`; g.fillText(i / 2, 0, -400); } g.restore(); } g.font = `700 84px ${DAR}`; for (const [t, a] of [['K', 0], ['D', 1], ['G', 2], ['B', 3]]) { g.save(); g.rotate((a * TAU) / 4); g.fillText(t, 0, -290); g.restore(); } }) });
  const hal = new Mesh(new CylinderGeometry(0.44, 0.44, 0.012, 48), [M.pirinc, kad, M.pirinc]); hal.rotation.y = Math.PI / 2; const hg = k.grup(mx, ust + 0.977, mz); hg.add(hal); const nisan = k.grup(mx, ust + 1.0, mz); { const a = new Mesh(new BoxGeometry(0.025, 0.02, 0.86), M.pirinc), b = new Mesh(new BoxGeometry(0.02, 0.14, 0.02), M.demir), c = b.clone(); b.position.set(0, 0.07, -0.4); c.position.set(0, 0.07, 0.4); nisan.add(a, b, c); }
  // kilitli dolap, siren, sandalye, telefon
  k.kutu('demir', 0.6, 1.2, 0.42, 2.3, ust + 0.6, -3.55); const dk = k.grup(2.01, ust + 0.6, -3.33); { const m = new Mesh(new BoxGeometry(0.56, 1.12, 0.03), M.beton); m.position.x = 0.28; m.castShadow = true; for (let i = 0; i < 3; i++) { const t = new Mesh(new CylinderGeometry(0.035, 0.035, 0.03, 16), M.pirinc); t.rotation.x = Math.PI / 2; t.position.set(0.18 + i * 0.09, 0.1, 0.025); dk.add(t); } dk.add(m); }
  k.kutu('ahsap', 0.7, 0.7, 0.5, -2.2, ust + 0.35, -3.5); k.boru('kirmizi', 0.17, 0.12, 0.36, -2.2, ust + 0.9, -3.45, { rx: Math.PI / 2 }); const sirenKol = k.grup(-2.0, ust + 0.9, -3.3); { const a = new Mesh(new BoxGeometry(0.02, 0.24, 0.02), M.demir), b = new Mesh(new CylinderGeometry(0.014, 0.014, 0.1, 8), M.koyu); a.position.y = 0.1; b.rotation.z = Math.PI / 2; b.position.set(0.05, 0.21, 0); sirenKol.add(a, b); }
  k.kutu('ahsap', 0.4, 0.05, 0.4, 1.6, ust + 0.45, -2.6, { carp: false }); for (const [x, z] of [[1.43, -2.77], [1.77, -2.77], [1.43, -2.43], [1.77, -2.43]]) k.kutu('ahsap', 0.04, 0.45, 0.04, x, ust + 0.22, z, { carp: false });
  yonTabelasi(k, -4.6, -2.8, [['Kulübe', -15], ['Mezarlık', 167]]); void RingGeometry;
  const lamba = D.lamba({ poz: k.v(0.7, ust + 2.0, -1.0), renk: 0xffb868, guc: 0.4, menzil: 9, hale: 0.4, titrek: 0.15 }), dip = D.lamba({ poz: k.v(-2.2, 2.12, -0.8), renk: 0xffa040, guc: 0.6, menzil: 11, hale: 0.55, titrek: 0.25 }), dip2 = D.lamba({ poz: k.v(2.2, 2.12, 0.8), renk: 0xffa040, guc: 0.6, menzil: 11, hale: 0.55, titrek: 0.25 }); k.boru('pas', 0.06, 0.07, 0.16, 2.2, 2.24, 0.8); k.boru('ampul', 0.05, 0.05, 0.1, 0.7, ust + 2.1, -1.0, { golge: false }); k.boru('pas', 0.06, 0.07, 0.16, -2.2, 2.24, -0.8);
  D.kuru(k.v(0, ust + 1.2, -1.1), 2.75, 1.4, 2.85, 0); k.bitir();
  return { ins: k, lamba, dip, dip2, kapak, kapakCarp, dolapKapi: dk, nisan, sirenKol, merdiven: merdiven.map(([x, y, z]) => k.v(x, y, z)), ust: k.y + ust,
    nok: { dip: k.v(-3.6, 0, -0.8), kabin: k.v(-0.6, ust, -1.2), masa: k.v(mx, ust + 1.0, mz), masaOn: k.v(mx - 0.8, ust, mz + 0.1), dolap: k.v(2.3, ust + 0.75, -3.3), dolapOn: k.v(1.75, ust, -3.2), kapak: k.v(-0.4, ust + 0.2, 0.55), kapakOn: k.v(-0.4, ust, -0.4), siren: k.v(-2.15, ust + 0.9, -3.35), sirenOn: k.v(-1.7, ust, -2.8) },
    saklan: [] };
}
