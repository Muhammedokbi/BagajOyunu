// Gidilen yerlerde bulunan kişiler: Devrim (kulübe), Alperen (kamp), Ömer (değirmen), Ozan (kule), Berk (mezarlık), Ahmet (trafo).
// Durdukları yer her girişte değişir. Bertuğ'un öldürdüğü kişi ceset olarak yerinde kalır (olum.js).
// Yanlarına varılınca seslenir, E ile konuşur, eşya uzatır; O yaklaşınca, şimşek çakınca, kapı vurulunca Yiğit'le birlikte korkarlar.
import { Group, Mesh, Vector3, CylinderGeometry, SphereGeometry, TorusGeometry, MeshStandardMaterial } from 'three';
import { Figur, kurekYap } from '../dunya/insan.js';
import { clamp, lerp, smoothstep, gurultu3, rastgele } from '../yardimci/matematik.js';
import { zeminY } from './harita.js';
import { AHMET_YER } from './yer/trafo.js';
import { durus } from './hizarcilar.js';
import { dedektorYap } from './yer/kamp.js';

/** yer: yapının yerel [x, z, dönüş]; kat: taban yüksekliği (yoksa arazi); ayak: 1 ayakta, 0 yerde; ses: SOZ konuşanı */
const TANIM = {
  devrim: { ad: 'Devrim', yapi: 'kulube', kat: 'F', yer: [-3.0, 1.42, Math.PI / 2], ayak: 0, ilk: null, korku: null, bos: ['dev5', 'dev6', 'dev12'] },
  alperen: { ad: 'Alperen', yapi: 'kamp', yer: [0.66, 1.5, -2.72], ayak: 0, ilk: 'alp1', uzak: 11, korku: 'alp6', bos: ['alp7'] },
  surucu: { ad: 'Ömer', tip: 'omer', yapi: 'degirmen', kat: 0.02, yer: [2.98, 1.2, -Math.PI / 2], ayak: 0, yarali: true, ilk: 'sur5', uzak: 6.5, korku: 'sur9', bos: ['sur10'], fener: [2.45, 0.72] },
  ozan: { ad: 'Ozan', yapi: 'kule', kat: 'ust', yer: [2.34, -0.5, -Math.PI / 2], ayak: 0, ilk: 'oz1', uzak: 5.5, korku: null, bos: ['oz8'] },
  berk: { ad: 'Berk', yapi: 'mezarlik', yer: [-6.98, -1.35, Math.PI / 2], ayak: 0, ilk: 'be1', uzak: 10, korku: 'be7', bos: ['be1'] },
  ahmet: { ad: 'Ahmet', yapi: 'trafo', kat: 0.13, yer: AHMET_YER[0], ayak: 1, ilk: 'ahm1', uzak: 13, korku: 'ahm9', bos: ['ahm8'], arazi: true },
};
export const KISILER = Object.keys(TANIM), KISI_AD = Object.fromEntries(Object.entries(TANIM).map(([k, v]) => [k, v.ad]));
const _a = new Vector3(), _b = new Vector3(), p0 = new Vector3();

export class Kisiler {
  constructor(D, carp) {
    this.D = D; this.carp = carp; this.q = {}; this.konusan = null; this.bagT = 0;
    KISILER.forEach((ad, i) => {
      const T = TANIM[ad], I = D.yer[T.yapi].ins, f = new Figur('adam', T.tip || ad), q = { ad, T, I, f, ayak: T.ayak, hAyak: T.ayak, sin: 0, bx: 0, by: 0, faz: 3.7 + i * 5.9, kafa: new Vector3(), uz: 0, hUz: 0, al: 0, gos: 0, hGos: 0, gosP: null, tut: 0, hTut: 0, irkil: 0, korku: 0, evre: 0, yol: null, gizli: false, yan: 0, yanT: 1, sessiz: 0 };
      f.kok.visible = false; D.sahne.add(f.kok); q.c = carp.kutu(0, 0, 0.3, 0.3, 0, -300, -298, { gor: false, tur: 'insan' }); this.q[ad] = q; this.koy(ad, ...T.yer);
    });
    // uzatılan eşyalar: figürün çerçevesinde, elin gittiği yerde durur
    const M = D.M, e1 = dedektorYap(M), e2 = kurekYap(); this.q.alperen.esya = e1; e1.userData.sap = 0.26; this.q.berk.esya = e2; e2.userData.sap = 0.34; for (const [ad, e] of [['alperen', e1], ['berk', e2]]) { e.visible = false; this.q[ad].f.kok.add(e); }
    // değirmende Ömer'in yanındaki gaz lambası
    const g = new Group(), cam = new MeshStandardMaterial({ color: 0x2a1a0a, emissive: 0xffa24a, emissiveIntensity: 0, roughness: 0.3 }), ek = (geo, mat, y) => { const m = new Mesh(geo, mat); m.position.y = y; g.add(m); return m; }; ek(new CylinderGeometry(0.075, 0.085, 0.07, 16), M.pas, 0.035); ek(new CylinderGeometry(0.045, 0.05, 0.13, 14), cam, 0.135); ek(new CylinderGeometry(0.022, 0.058, 0.05, 14), M.pas, 0.225); ek(new TorusGeometry(0.085, 0.005, 6, 20, Math.PI), M.demir, 0.16).scale.y = 1.25; ek(new SphereGeometry(0.012, 8, 6), M.demir, 0.255);
    const p = this.q.surucu.I.v(TANIM.surucu.fener[0], 0.02, TANIM.surucu.fener[1]); g.position.copy(p); D.sahne.add(g); this.lamba = g; this.lambaI = D.lamba({ poz: p.clone().add(new Vector3(0, 0.2, 0)), renk: 0xffa552, guc: 0, menzil: 6, hale: 0.25, titrek: 0.22, malzeme: cam, kor: 2.2 });
  }
  /** Yerel noktaya yerleştirir */
  koy(ad, x, z, don) { const q = this.q[ad], p = this.nokta(ad, x, z); q.f.kok.position.copy(p); q.f.kok.rotation.set(0, don, 0); q.kafa.set(p.x, p.y + lerp(0.95, 1.62, q.ayak), p.z); this.#carpYer(q); }
  /** Bu girişte durduğu yer: [x, z, dönüş]. Tohumdan seçilir, boş ve ulaşılır olmalıdır */
  #yerSec(ad, o) {
    const T = TANIM[ad], I = this.q[ad].I, t = o.d.rast?.yer?.[ad]; if (!t) return T.yer; const r = rastgele(t), bos = (x, z, q = 0.36) => { const p = this.nokta(ad, x, z); return this.carp.bos(p.x, p.z, q, p.y + 0.05, 1.5); };
    if (ad === 'ahmet') return AHMET_YER[Math.floor(r() * AHMET_YER.length)];
    if (ad === 'alperen') { for (let i = 0; i < 40; i++) { const a = r() * 6.283, m = 1.5 + r() * 0.55, x = Math.sin(a) * m, z = Math.cos(a) * m; if (bos(x, z, 0.4)) return [x, z, a + Math.PI]; } return T.yer; } /* ateşin çevresi */
    if (ad === 'berk') { for (let i = 0; i < 60; i++) { const a = r() * 6.283, m = 3 + r() * 8.5, x = Math.cos(a) * m, z = Math.sin(a) * m; if (x < -4 && Math.abs(z) < 3.4) continue; if (bos(x, z, 0.55) && Math.abs(zeminY(I.x + x + 0.5, I.z + z) - zeminY(I.x + x - 0.5, I.z + z)) < 0.3) return [x, z, Math.atan2(-x, -z) + (r() - 0.5)]; } return T.yer; }
    const l = { surucu: [T.yer, [2.98, 0.15, T.yer[2]], [2.98, -0.95, T.yer[2]], [2.98, -1.85, T.yer[2]]], ozan: [T.yer, [2.34, -1.55, T.yer[2]], [2.34, 0.75, T.yer[2]], [2.34, 1.9, T.yer[2]]] }[ad]; if (!l) return T.yer; const u = l.filter(([x, z], i) => !i || bos(x - 0.12, z, 0.3)); return u[Math.floor(r() * u.length)];
  }
  nokta(ad, x, z) { const { T, I } = this.q[ad], p = I.v(x, 0, z); p.y = T.kat === undefined ? zeminY(p.x, p.z) : T.kat === 'ust' ? this.D.yer.kule.ust : I.y + (T.kat === 'F' ? this.D.yer.kulube.F : T.kat); return p; }
  #carpYer(q) { const p = q.f.kok.position; q.c.x = p.x; q.c.z = p.z; const a = q.acik && !q.gizli && !q.yol && !q.olu; q.c.y0 = a ? p.y - 0.2 : -300; q.c.y1 = a ? p.y + 1.7 : -298; if (a) this.carp.tasi?.(q.c); }
  /** Baştan kurar: kayıt yüklenince, bölüm değişince */
  sifirla(o) { this.o = o; for (const ad of KISILER) { const q = this.q[ad], T = q.T; Object.assign(q, { yol: null, gizli: false, hTut: 0, tut: 0, hGos: 0, gos: 0, sin: 0, irkil: 0, hAyak: T.ayak, ayak: T.ayak, duydu: false, olu: !!o.d.bayrak['olu_' + ad], hDon: undefined, cek: null, yer0: null }); q.yer = this.#yerSec(ad, o); this.koy(ad, ...q.yer); } this.konusan = null; { const [x, z] = this.q.surucu.yer, f = TANIM.surucu.fener, p = this.q.surucu.I.v(x + f[0] - TANIM.surucu.yer[0], 0.02, z + f[1] - TANIM.surucu.yer[1]); this.lamba.position.copy(p); this.lambaI.poz.copy(p).y += 0.2; } }
  /** Hikâyede ortada mı */
  acikMi(ad, o) { const d = o.d, B = d.bayrak; if (B['olu_' + ad]) return B['olu_' + ad].x !== undefined || d.bolum === 3; if (ad === 'ahmet' && B.ahmet_gitti) return false; return ad === 'devrim' ? d.bolum < 5 && (d.bolum > 1 || !!B.cukur) : !!B.fisek; }
  hazir(ad) { const q = this.q[ad]; return !!q.acik && !q.gizli && !q.yol && !q.olu; }
  kafa(ad) { return this.q[ad].kafa; }
  agiz(tur) { const q = this.q[tur]; return q?.acik && !q.olu ? q.kafa : undefined; }
  esyaYeri(ad) { const q = this.q[ad]; return q.uz > 0.4 ? _b.set(-0.1, lerp(0.8, 1.2, q.ayak), 0.52).applyMatrix4(q.f.kok.matrixWorld).clone() : q.kafa.clone(); }
  /** Yürüme: yerel noktalar; varınca `son` */
  yuru(ad, noktalar, hiz, son) { const q = this.q[ad]; q.yol = noktalar.map(([x, z]) => this.nokta(ad, x, z)); q.hiz = hiz; q.son = son; q.hAyak = 1; q.hTut = 0; this.#carpYer(q); }
  irkilt(ad, g = 1) { this.q[ad].irkil = Math.max(this.q[ad].irkil, g); }
  /** Korkunca bağırır; peş peşe olmaz */
  bagir(ad, id, o) { if (this.bagT > 0 || o.kon || this.konusan?.son > o.t) return false; this.bagT = 26; o.soyle(id); return true; }

  adim(dt, o) {
    this.o = o; this.bagT -= dt; const P = o.oyuncu.p, c = o.canavar;
    for (const ad of KISILER) {
      const q = this.q[ad], T = q.T, a = this.acikMi(ad, o); if (q.acik !== a) { q.acik = a; this.#carpYer(q); o.yolbul.temizle(); } { const b = o.olum.olu(ad); if (b?.x !== undefined && !(o.olum.av?.ad === ad)) p0.copy(b), q.f.kok.position.copy(p0); const l = !!b; if (l !== q.olu) { q.olu = l; q.yol = null; this.#carpYer(q); } } if (!a) continue; const p = q.f.kok.position, u = Math.hypot(P.x - p.x, P.z - p.z) + Math.abs(P.y - p.y) * 1.5; q.u = u; if (q.olu || o.olum.av?.ad === ad) continue; if (u > 60) { if (q.yol) { const h = q.yol[q.yol.length - 1], s = q.son; p.x = h.x; p.z = h.z; q.yol = q.son = null; q.hAyak = q.ayak = T.ayak; this.#carpYer(q); s?.(); } continue; }
      // yanına ilk varılınca seslenir
      if (T.ilk && !q.duydu && !o.d.bayrak['k_' + ad] && u < T.uzak && o.durum === 'oyun' && !o.kon && !(this.konusan?.son > o.t)) { q.duydu = true; q.irkil = 1; if (!T.yarali) q.hAyak = 1; o.soyle(T.ilk); }
      const cd = c.var && c.gorunur && !(c.sahnede && c.sahne?.poz === 'sahne') ? Math.hypot(c.p.x - p.x, c.p.z - p.z) + Math.abs(c.p.y - p.y) * 1.5 : 99; q.cd = cd; { const y = (a2, b, h) => lerp(a2, b, 1 - Math.exp(-dt * h)); q.irkil *= Math.exp(-dt * 3.2); q.korku = y(q.korku, clamp(cd < 9 ? 1 : cd < 22 ? 0.55 : 0.14 + o.yonetmen.gerilim * 0.5), 3); const sin = !q.hTut && !q.yol && cd < 7.5 ? 1 : 0; q.sin = y(q.sin, Math.max(sin, q.irkil * 0.45 * (q.hTut ? 0 : 1)), sin ? 6 : 3.5); q.ayak = y(q.ayak, sin ? Math.min(q.hAyak, 0.25) : q.hAyak, q.yol ? 4.2 : 2.6); q.uz = y(q.uz, q.sin > 0.5 ? 0 : q.hUz, 4); q.tut = y(q.tut, q.hTut, 4); q.gos = y(q.gos, q.hGos, 5); q.al = Math.max(0, q.al - dt * 1.5); }
      if (T.korku && cd < 15 && u < 18 && ['kovala', 'suphe', 'ara', 'dolas'].includes(c.durum) && !o.oyuncu.sak && this.bagir(ad, T.korku, o)) q.irkil = 1;
      if (q.yol) { if (q.ayak > 0.86) { const h = q.yol[0], dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz), v = q.hiz * dt; if (d <= v) { p.x = h.x; p.z = h.z; q.yol.shift(); if (!q.yol.length) { q.yol = null; const s = q.son; q.son = null; q.hAyak = T.ayak; this.#carpYer(q); s?.(); o.yolbul.temizle(); } } else { p.x += (dx / d) * v; p.z += (dz / d) * v; q.evre += (v / 0.5) * Math.PI; q.adimS = (q.adimS || 0) + v / 0.75; if (q.adimS > 1) { q.adimS = 0; o.sesler.o(T.kat === undefined || T.arazi ? 'adim_orman' : 'adim_ahsap', p, 0.8); } const a2 = Math.atan2(dx, dz) - q.f.kok.rotation.y; q.f.kok.rotation.y += Math.atan2(Math.sin(a2), Math.cos(a2)) * (1 - Math.exp(-dt * 9)); } p.y = T.kat === undefined ? zeminY(p.x, p.z) : T.arazi ? this.carp.zemin(p.x, p.z, p.y + 0.1, zeminY(p.x, p.z)).y : p.y; } }
      else if (q.hDon !== undefined) { const a2 = q.hDon - q.f.kok.rotation.y, e = Math.atan2(Math.sin(a2), Math.cos(a2)); q.f.kok.rotation.y += e * (1 - Math.exp(-dt * 6)); if (Math.abs(e) < 0.02) q.hDon = undefined; }
    }
  }

  gorunum(dt, o) {
    const kam = this.D.kam.position, c = o.canavar, y = (a, b, h) => lerp(a, b, 1 - Math.exp(-dt * h)); if (this.konusan && this.konusan.son < o.t) this.konusan = null; const sim = this.D.yildirim > 0.4 && !this.sim; this.sim = this.D.yildirim > 0.4; const om = this.q.surucu, la = this.D.yer.degirmen && !!o.d.bayrak.fisek && Math.hypot(kam.x - this.lamba.position.x, kam.z - this.lamba.position.z) < 40; this.lamba.visible = la; this.lambaI.guc = la ? 0.42 : 0; void om;
    for (const ad of KISILER) {
      const q = this.q[ad], f = q.f, p = f.kok.position, bj = o.olum.olu(ad)?.bagaj, cr = o.olum.carkta(ad), g = !!q.acik && !q.gizli && (cr ? Math.hypot(kam.x - cr.x, kam.z - cr.z) < 60 : bj ? Math.hypot(kam.x - 1.5, kam.z) < 40 && kam.y > -10 : Math.hypot(kam.x - p.x, kam.z - p.z) < 44 && Math.abs(kam.y - p.y) < 22); if (!bj && !cr && f.kok.parent !== this.D.sahne) this.D.sahne.add(f.kok); f.kok.visible = g; if (!g) continue; if (o.olum.av?.ad === ad) { o.olum.kurban(f, o.t); if (q.esya) q.esya.visible = false; continue; } if (q.olu) { if (q.esya) q.esya.visible = false; o.olum.ceset(f, ad); continue; } const t = o.t + q.faz, kon = this.konusan?.tur === ad ? 1 : 0, cd = q.cd ?? 99; if (sim) q.irkil = Math.max(q.irkil, 0.7);
      const uy = q.f.kok.rotation.y; if (f.kafa) { f.kafa.olu = 0; f.kafa.korku = clamp(q.korku * 0.7 + q.irkil + q.sin * 0.6); }
      // bakış: yakındaki O, konuşulan ya da yaklaşan Yiğit; yoksa ürkek ürkek çevreyi yoklar
      q.yanT -= dt; if (q.yanT < 0) { q.yanT = (0.8 + Math.random() * 2.6) / (1 + q.korku * 1.6); q.yan = (Math.random() - 0.5) * 2.1; } let yon, by = 0; const h = cd < 22 && c.gorunur ? c.p : (q.u ?? 99) < 9 || kon ? kam : null; if (h) { const dx = h.x - p.x, dz = h.z - p.z; yon = Math.atan2(dx, dz) - uy; yon = Math.atan2(Math.sin(yon), Math.cos(yon)); by = clamp(-Math.atan2((h === kam ? kam.y : h.y + 1.5) - q.kafa.y, Math.max(0.4, Math.hypot(dx, dz))), -0.5, 0.4); if (h === kam && !kon && q.korku > 0.3 && Math.sin(t * 0.9) > 0.55) yon = q.yan; } else yon = q.yan; q.by = y(q.by, clamp(yon, -1.25, 1.25), 5 + q.irkil * 8); q.bx = y(q.bx, by - q.irkil * 0.25, 5);
      if (q.yol && q.ayak > 0.8) { f.sifirla(); f.yuru(q.evre, 1, { adim: q.hiz > 1.7 ? 0.62 : 0.42, sendele: 0.12 }); f.don('gogus', 0.2, 0, 0); f.don('bas', -0.1, q.by * 0.5, 0); f.kok.updateMatrixWorld(true); q.kafa.set(0, 0.1, 0.02).applyMatrix4(f.kemik.bas.matrixWorld); continue; }
      durus(f, q, t, kon, q.korku * 0.9 + q.irkil); const a = q.ayak * q.ayak * (3 - 2 * q.ayak), K = f.kemik, w = (1 - q.sin);
      if (q.T.yarali && w > 0.1) { f.don('bas', q.bx * 0.6 - 0.12 + Math.sin(t * 0.9) * 0.05, q.by * 0.46, 0.16); }
      if (q.tut > 0.02) { // kapağın üstüne diz çöküp iki eliyle bastırır
        const u = q.tut, v = this.kapakIt || 0; K.kalca.position.y = lerp(K.kalca.position.y, 0.5 + v * 0.09, u); K.kalca.position.z = lerp(K.kalca.position.z, 0, u); f.don('kalca', 0.55 * u, 0, 0); for (const [s, i] of [['S', 1], ['R', -1]]) { f.don('bacak' + s, lerp(-0.05, -1.15 - i * 0.2, u), 0, i * 0.12); f.don('diz' + s, lerp(0.07, 1.95, u), 0, 0); f.don('ayak' + s, 0.5 * u, 0, 0); } f.don('bel', 0.3 * u, 0, 0); f.don('gogus', 0.35 * u - v * 0.2, 0, gurultu3(t * 14, 2, 1) * 0.05); f.don('boyun', -0.3 * u, q.by * 0.3, 0); f.don('bas', -0.35 * u - v * 0.2, q.by * 0.5, gurultu3(t * 12, 5, 1) * 0.08); for (const [s, i] of [['S', 1], ['R', -1]]) f.uzan(s, i * 0.17, 0.1 + v * 0.1, 0.5, [i * 0.9, 0.1, -0.5], u);
      } else if (q.uz > 0.02) { // eşyayı uzatır
        const oy = lerp(0.8, 1.2, a) + Math.sin(t * 9) * 0.004 * (1 + q.korku * 3); f.don('gogus', 0.12 + q.al * 0.5, q.by * 0.1, 0); f.uzan('R', -0.1, lerp(oy, 0.35, q.al), 0.5, [-0.7, -0.8, -0.2], q.uz * w);
      } else if (q.gos > 0.02 && q.gosP) { _a.copy(q.gosP); f.kok.worldToLocal(_a); _a.y -= 1.35; _a.normalize().multiplyScalar(0.62); f.uzan(_a.x > 0 ? 'S' : 'R', _a.x + (_a.x > 0 ? 0.12 : -0.12), 1.35 + _a.y, _a.z, [_a.x > 0 ? 0.6 : -0.6, -0.8, 0], q.gos * w * smoothstep(0.3, 0.8, a + 0.4)); }
      else if (kon && q.sin < 0.35) { const n = gurultu3(t * 1.7, 4, 2), m = gurultu3(t * 2.3, 9, 1); q.jest = y(q.jest || 0, 1, 5); f.uzan('R', -0.17 + n * 0.07, lerp(0.66, 1.16, a) + m * 0.09, lerp(0.46, 0.38, a) + n * 0.05, [-0.8, -0.8, 0], q.jest * 0.85 * w); } else q.jest = 0;
      if (q.esya) { const e = q.esya, s = q.uz > 0.12; e.visible = s; if (s) { const oy = lerp(lerp(0.8, 1.2, a), 0.35, q.al); e.position.set(-0.1, oy - e.userData.sap * 0.97, 0.52 + e.userData.sap * 0.2); e.rotation.set(-0.2, 0, 0.05); } }
      if (q.cek) { /* delikten aşağı çekilir: yeri çizim için kaydırılır, asıl yeri değişmez */ const b = (q.yer0 ??= p.clone()), c2 = q.cek; p.set(lerp(b.x, c2.x, c2.u), b.y + c2.y, lerp(b.z, c2.z, c2.u)); for (const [s, i] of [['S', 1], ['R', -1]]) { f.uzan(s, i * 0.42, 1.55 - c2.y * 0.5, 0.4, [i, -0.3, 0], 1); f.don('bacak' + s, -0.25 * i, 0, i * 0.1); } f.don('bas', -0.4, Math.sin(o.t * 19) * 0.4, 0); }
      f.kok.updateMatrixWorld(true); q.kafa.set(0, 0.1, 0.02).applyMatrix4(K.bas.matrixWorld);
    }
  }
}
