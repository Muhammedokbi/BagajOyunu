// Definecilerin kampı: iki çadır, tente altında masa, sönmekte olan ateş, kazı çukurları, dedektör.
import { Mesh, MeshStandardMaterial, BoxGeometry, TorusGeometry, CylinderGeometry, Group, BufferGeometry, BufferAttribute, DoubleSide, Vector3, TubeGeometry, CatmullRomCurve3, SphereGeometry } from 'three';
import { Insaat, yonTabelasi } from '../insaat.js';
import { YER, zeminY } from '../harita.js';
import { giydir, modelTak, aletYap } from '../model.js';
import { rastgele, gurultu3, TAU } from '../../yardimci/matematik.js';

/** Sarkan bez: iki kenarı sabit yüzey */
function bez(mat, en, boy, sark, tohum) { const N = 12, P = [], U = [], I = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N; P.push((u - 0.5) * en, -sark * 4 * u * (1 - u) * (0.6 + 0.4 * Math.sin(v * 3.1)) + gurultu3(u * 5 + tohum, v * 5, tohum) * 0.04, (v - 0.5) * boy); U.push(u * en * 0.5, v * boy * 0.5); if (i < N && j < N) { const a = i + j * (N + 1); I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); const m = new Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }

/** Metal dedektörü: oyuncunun elinde de kullanılır */
export function dedektorYap(M) {
  const g = new Group(), ek = (geo, mat, x, y, z, rx = 0, rz = 0, ust = g) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; ust.add(m); return m; };
  const celik = new MeshStandardMaterial({ color: 0x5a5d60, roughness: 0.36, metalness: 0.8 }), plastik = new MeshStandardMaterial({ color: 0x17191a, roughness: 0.5 });
  /* iki parça sap, bilezik ve üstüne sarılı kablo. Sap +y yönünde kullanana uzar, -z üst yandır */
  ek(new CylinderGeometry(0.0095, 0.0095, 0.62, 10), plastik, 0, -0.275, 0); ek(new CylinderGeometry(0.0125, 0.0125, 0.56, 12), celik, 0, 0.27, 0); ek(new CylinderGeometry(0.018, 0.018, 0.05, 12), M.koyu, 0, 0.0, 0);
  { const n = []; for (let i = 0; i <= 90; i++) { const u = i / 90, a = u * 34; n.push(new Vector3(Math.cos(a) * 0.0145, -0.56 + u * 0.62, Math.sin(a) * 0.0145)); } ek(new TubeGeometry(new CatmullRomCurve3(n), 180, 0.0028, 5), M.koyu, 0, 0, 0); }
  /* bobin: yassı halka, iki kol, göbek; menteşeli */
  const b = new Group(); b.position.set(0, -0.585, 0); b.rotation.x = Math.PI / 2 - 0.5; g.add(b); ek(new TorusGeometry(0.118, 0.018, 10, 40), plastik, 0, 0, 0, 0, 0, b).scale.z = 0.62; ek(new BoxGeometry(0.22, 0.024, 0.012), plastik, 0, 0, 0, 0, 0, b); ek(new BoxGeometry(0.024, 0.22, 0.012), plastik, 0, 0, 0, 0, 0, b); ek(new CylinderGeometry(0.026, 0.034, 0.03, 16), celik, 0, 0, 0.008, Math.PI / 2, 0, b);
  /* kumanda kutusu: ekranı kullanana bakar, yedi çubuk yaklaştıkça dolar */
  const k = new Group(); k.position.set(0.028, 0.1, -0.118); k.rotation.x = -0.34; g.add(k); ek(new BoxGeometry(0.128, 0.055, 0.078), M.sari, 0, 0, 0, 0, 0, k); ek(new BoxGeometry(0.112, 0.006, 0.062), M.koyu, 0, 0.0285, 0, 0, 0, k); ek(new BoxGeometry(0.03, 0.03, 0.09), plastik, -0.024, 0, 0.075, 0, 0, k);
  const seg = []; for (let i = 0; i < 7; i++) { const h = 0.014 + i * 0.0045, m = new MeshStandardMaterial({ color: 0x0a0503, emissive: i < 4 ? 0xff9a2a : 0xff3a18, emissiveIntensity: 0.05 }); ek(new BoxGeometry(0.0108, 0.004, h), m, -0.0405 + i * 0.0135, 0.0325, 0.0235 - h / 2, 0, 0, k); seg.push(m); }
  const lm = new MeshStandardMaterial({ color: 0x0a0503, emissive: 0xff8a20, emissiveIntensity: 1.5 }); ek(new SphereGeometry(0.0085, 12, 8), lm, 0.046, 0.008, -0.042, 0, 0, k);
  /* tutamak ve kol yatağı */
  ek(new CylinderGeometry(0.0165, 0.018, 0.13, 12), M.koyu, 0, 0.262, -0.062, -1.224); ek(new TorusGeometry(0.056, 0.007, 6, 22, Math.PI), plastik, 0, 0.5, -0.052, Math.PI / 2);
  { const h = aletYap('dedektor'), hb = aletYap('bobin'); if (h && hb) { /* ışıklı çubuklar ve gösterge kalır, gövde model olur */ const kal = new Set([...seg, lm]); for (const u of [g, k, b]) for (const m of [...u.children]) if (m.isMesh && !kal.has(m.material)) u.remove(m); g.add(h); b.add(hb); } }
  Object.assign(g.userData, { ibre: lm, seg, bobin: b }); return g;
}

export function kampKur(D, C) {
  const M = D.M, Y = YER.kamp, k = new Insaat(D.sahne, C, M, Y.x, Y.y - 0.03, Y.z, 0), r = rastgele(33);
  const cadir = (x, z, ry, ek = {}) => { const g = new Insaat(D.sahne, C, M, k.x + x, k.y, k.z + z, ry), h = ek.h ?? 1.5, w = 2.3, d = 2.8, a = Math.atan2(h, w / 2), L = Math.hypot(h, w / 2); for (const s of [1, -1]) g.kutu('bez', L, 0.025, d, (s * w) / 4, h / 2 + 0.03, 0, { rz: -s * a, carp: false }); g.ucgen('bez', w, h, 0.02, 0, 0.02, -d / 2); for (const zz of [-d / 2, d / 2]) g.boru('demir', 0.018, 0.018, h + 0.15, 0, (h + 0.15) / 2, zz); g.kutu('bez2', 0.75, 0.09, 1.9, -0.45, 0.06, -0.2, { carp: false }); g.kutu('kirmizi', 0.4, 0.14, 0.3, -0.45, 0.14, -0.95, { carp: false }); for (const s of [1, -1]) { const [px, pz] = g.d((s * w) / 2 - s * 0.12, 0); C.kutu(px, pz, 0.1, d / 2, ry, g.y - 0.2, g.y + 1.1); } const [ax, az] = g.d(0, -d / 2); C.kutu(ax, az, w / 2, 0.06, ry, g.y - 0.2, g.y + 1.2); giydir(D, 'kamp', g, {}, [], ek.ad || 'cadirA'); g.bitir(); return g; };
  const A = cadir(-4.8, 3.6, 2.2), B = cadir(-5.2, -3.6, 1.1, { h: 1.35, ad: 'cadirB' });
  // yırtılmış üçüncü çadır
  { const y = bez(M.bez, 2.6, 2.4, -0.28, 4); y.position.set(1.8, 0.12, 6.0); y.rotation.set(0.05, 0.7, 0.08); k.kok.add(y); k.boru('demir', 0.018, 0.018, 1.7, 1.6, 0.3, 5.8, { rz: 1.35, ry: 0.4 }); }
  // tente ve masa
  const tx = 4.4, tz = -3.0; for (const [x, z, h] of [[-1.7, -1.4, 2.25], [1.7, -1.4, 2.25], [-1.7, 1.4, 2.05], [1.7, 1.4, 1.95]]) k.boru('demir', 0.03, 0.03, h, tx + x, h / 2, tz + z, { carp: true }); { const t = bez(M.bez2, 3.7, 3.1, 0.32, 9); t.position.set(tx, 2.16, tz); t.rotation.x = 0.07; k.kok.add(t); }
  k.kutu('acik', 1.9, 0.05, 0.85, tx, 0.78, tz - 0.5); for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, -0.15], [0.85, -0.15]]) k.kutu('demir', 0.04, 0.76, 0.04, tx + x, 0.38, tz + z, { carp: false }); k.kutu('koyu', 0.7, 0.13, 0.32, tx - 0.5, 0.87, tz - 0.55, { carp: false, ry: 0.2 }); k.boru('kirmizi', 0.05, 0.065, 0.16, tx + 0.65, 0.88, tz - 0.7); k.boru('cam', 0.035, 0.04, 0.12, tx + 0.65, 1.02, tz - 0.7); for (let i = 0; i < 4; i++) k.boru('pas', 0.034, 0.034, 0.1, tx + 0.2 + i * 0.09, 0.855, tz - 0.25 - (i % 2) * 0.1);
  for (const [x, z, w, h] of [[2.6, -1.0, 0.7, 0.5], [2.0, -1.9, 0.55, 0.42], [2.5, -1.05, 0.5, 0.92]]) k.kutu('ahsap', w, h > 0.8 ? 0.4 : h, w * 0.8, tx + x - 0.4, h > 0.8 ? 0.72 : h / 2, tz + z, { ry: x });
  // ateş yeri
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; k.kure('tas', 0.13 + r() * 0.05, Math.cos(a) * 0.55, 0.07, Math.sin(a) * 0.55, { tas: true }); } for (let i = 0; i < 5; i++) k.boru('koyu', 0.045, 0.055, 0.7, 0, 0.1 + i * 0.02, 0, { rx: Math.PI / 2, ry: 0, rz: i * 1.25 }); k.kutu('koyu', 0.9, 0.3, 0.9, 0, 0.15, 0).visible = false;
  for (const [x, z, a] of [[-1.7, 0.4, 1.4], [0.6, 1.8, 0.2]]) k.boru('kutuk', 0.17, 0.18, 1.6, x, 0.17, z, { rz: Math.PI / 2, ry: a });
  // projektör (sönük), kazı çukurları ve kürekler
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.boru('demir', 0.015, 0.015, 1.9, 3.6 + Math.cos(a) * 0.3, 0.9, 4.0 + Math.sin(a) * 0.3, { rz: Math.cos(a) * 0.32, rx: -Math.sin(a) * 0.32 }); } k.kutu('sari', 0.42, 0.3, 0.16, 3.6, 1.95, 4.0, { rx: 0.2, carp: false }); k.kutu('cam', 0.36, 0.24, 0.02, 3.6, 1.94, 4.09, { rx: 0.2, carp: false });
  for (const [x, z] of [[-1.5, -6.4], [6.6, 1.6], [-7.6, 0.4]]) { k.kure('toprak', 0.8, x, 0, z, { yarim: true, olc: [1.1, 0.42, 0.9] }); k.kure('koyu', 0.55, x + 1.15, -0.02, z + 0.3, { yarim: true, olc: [1, 0.03, 1] }); }
  k.boru('ahsap', 0.017, 0.019, 1.0, -1.5, 0.75, -6.4, { rz: 0.25 }); k.kutu('demir', 0.2, 0.28, 0.02, -1.38, 0.24, -6.4, { rz: 0.25, carp: false });
  C.daire(k.x + 1.85, k.z + 5.75, 0.85, { y0: k.y - 0.2, y1: k.y + 0.7, gor: false, tur: 'nesne' }); C.daire(k.x + 3.6, k.z + 4.0, 0.32, { y0: k.y - 0.2, y1: k.y + 2.1, gor: false, tur: 'nesne' }); C.kutu(k.x + 6.0, k.z - 4.9, 0.3, 0.26, 2.0, k.y - 0.2, k.y + 0.7, { gor: false, tur: 'nesne' }); C.daire(k.x - 1.45, k.z - 6.4, 0.16, { y0: k.y - 0.2, y1: k.y + 1.2, gor: false, tur: 'nesne' });
  // çadırdan uzanan çizmeler
  for (const [x, o] of [[-0.12, 0.12], [0.16, -0.3]]) { const [px, pz] = B.d(x + 0.3, 1.6); const g = k.grup(px - k.x, 0.09, pz - k.z, 1.1 + o); const t = new Mesh(new BoxGeometry(0.11, 0.13, 0.3), M.koyu), b = new Mesh(new CylinderGeometry(0.055, 0.06, 0.34, 10), M.koyu); b.rotation.x = Math.PI / 2; b.position.set(0, 0.0, -0.28); g.add(t, b); if (D.model?.kamp) modelTak(D.model.kamp, 'cizme', g, D.MM); }
  yonTabelasi(k, 5.2, 8.2, [['Kulübe', 92], ['Değirmen', 180]]);
  const kor = D.lamba({ poz: k.v(0, 0.45, 0), renk: 0xff5a18, guc: 0.55, menzil: 9, hale: 0.35, titrek: 0.4 }), al = D.alev({ x: k.x, y: k.y + 0.16, z: k.z, boy: 0.2, guc: 0.45, kiv: 0.7, hiz: 0.8 }), fenM = new MeshStandardMaterial({ color: 0x2a1a0a, emissive: 0xffa24a, emissiveIntensity: 0, roughness: 0.3 }), fen = D.lamba({ poz: k.v(tx + 0.65, 1.15, tz - 0.7), renk: 0xffa040, guc: 0.5, menzil: 8, hale: 0.3, titrek: 0.2, malzeme: fenM, kor: 2.2 }); if (giydir(D, 'kamp', k)) k.boru(fenM, 0.044, 0.05, 0.115, tx + 0.65, 0.954, tz - 0.7, { golge: false });
  const ded = dedektorYap(M); ded.position.set(k.x + tx + 0.75, k.y + 0.62, k.z + tz + 0.35); ded.rotation.set(0.15, 0.4, 0.2); D.sahne.add(ded);
  D.kuru(k.v(tx, 1.1, tz), 1.7, 1.2, 1.4, 0); D.kuru(A.v(0, 0.7, 0), 0.9, 0.8, 1.35, A.yon); k.bitir();
  // gömülü kutu için dört aday yer: kampın çevresindeki açıklıklar
  const aday = [[12.5, 7.5], [-13.5, -8], [5.5, -15.5], [-10.5, 13]].map(([x, z]) => { const X = k.x + x, Z = k.z + z; return { x: X, z: Z, y: zeminY(X, Z) }; });
  return { ins: k, dedektor: ded, kor, alev: al, fener: fen, aday, A, B, nok: { orta: k.v(0.9, 0, -0.9), masa: k.v(tx + 0.1, 0.85, tz - 0.45), masaOn: k.v(tx, 0, tz + 0.55), dedektor: k.v(tx + 0.75, 0.8, tz + 0.3), kurek: k.v(-1.45, 0.7, -6.4), not2: A.v(-0.45, 0.25, -0.6), pil: B.v(-0.45, 0.25, -0.5), cizme: B.v(0.3, 0.2, 1.7), sandik: k.v(tx + 1.7, 0.6, tz - 1.9), kutuk: k.v(-1.7, 0.4, 0.4) },
    saklan: [{ ad: 'Çadır', poz: A.v(0.3, 0, -0.3), goz: A.v(0.25, 0.62, -0.3), yon: A.yon + Math.PI, cik: A.v(0.2, 0, 1.9), don: 0.7 }] };
}
