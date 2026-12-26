// Arabanın montajı: gövde, kapak, kapı, tekerlek, lamba, cam, radyo, silecek.
import {
  Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, BoxGeometry, CylinderGeometry, TorusGeometry,
  SphereGeometry, LatheGeometry, TubeGeometry, ShapeGeometry, Shape, CurvePath, LineCurve3, ExtrudeGeometry, CircleGeometry,
  BufferGeometry, BufferAttribute, Vector2, Vector3, Color, SpotLight, PointLight, Object3D, DoubleSide,
} from 'three';
import { govdeUret, OLCU, altYariEn, ustYariEn, YAN_ON, YAN_ARKA, KAPI_CIZGI } from './arabaGovde.js';
import { boyaMalzemesi, kromMalzemesi, lastikMalzemesi, siyahMalzeme, camMalzemesi } from './malzeme.js';
import { plakaDokusu, stopDokusu, farDokusu, gostergeDokusu, radyoDokusu, aynaDokusu } from './dokular.js';
import { KATMAN } from '../efekt/ortak.js';
import { kaynastir } from '../yardimci/sdf.js';
import { clamp, lerp, smoothstep, TAU } from '../yardimci/matematik.js';

const boru = (noktalar, r, yan = 6) => {
  const yol = new CurvePath();
  for (let i = 1; i < noktalar.length; i++) yol.add(new LineCurve3(new Vector3(...noktalar[i - 1]), new Vector3(...noktalar[i])));
  return new TubeGeometry(yol, (noktalar.length - 1) * 5, r, yan, false);
};
const yuvarlakKutu = (w, h, d, r = 0.006, p = 2) => {
  const s = new Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(w / 2, b); s.absarc(a, b, r, 0, Math.PI / 2);
  s.lineTo(-a, h / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
  const derin = Math.max(d - r, 0.001);
  const g = new ExtrudeGeometry(s, { depth: derin, bevelEnabled: true, bevelSize: r * 0.4, bevelThickness: r * 0.5, bevelSegments: p, curveSegments: 5 });
  g.translate(0, 0, -derin / 2); return g;
};

export const DIREKSIYON = { x: 0.36, y: 0.875, z: 0.315, egim: 0.42 };
export const RADYO = { x: 0, y: 0.79, z: 0.502, egim: 0.16 };

export class Araba {
  constructor({ cozunurluk = 0.02 } = {}) {
    this.kok = new Group();
    this.sasi = new Group();
    this.kok.add(this.sasi);
    const g = govdeUret(cozunurluk);
    const boya = (this.boya = boyaMalzemesi());
    const kapakBoya = boyaMalzemesi({ cizgi: false });
    const krom = (this.krom = kromMalzemesi()), siyah = siyahMalzeme(), lastik = lastikMalzemesi();
    const ic = new MeshStandardMaterial({ color: 0x1c1411, roughness: 0.72 });
    const ekle = (geo, mat, ust = this.sasi, golge = true) => {
      const m = new Mesh(geo, mat); m.castShadow = golge; m.receiveShadow = true; ust.add(m); return m;
    };
    this.disParcalar = [];

    const dis = ekle(g.govde, boya);
    this.kapak = new Group(); this.kapak.position.set(0, OLCU.mentese.y, OLCU.mentese.z); this.sasi.add(this.kapak);
    g.kapak.translate(0, -OLCU.mentese.y, -OLCU.mentese.z);
    // boya gölgelendiricisi yerel koordinata bakıyor; kapağınkini gövdeyle hizala
    ekle(g.kapak, kapakBoya, this.kapak);
    this.kapi = new Group(); this.kapi.position.set(OLCU.kapi.x, 0, OLCU.kapi.z); this.sasi.add(this.kapi);
    g.kapi.translate(-OLCU.kapi.x, 0, -OLCU.kapi.z);
    ekle(g.kapi, kapakBoya, this.kapi);
    ekle(g.tampon, krom);
    ekle(g.torpido, new MeshStandardMaterial({ color: 0x17110e, roughness: 0.62 }));
    ekle(g.koltuk, ic);

    // --- bagajın içi: halı kaplama ---
    const hali = new MeshStandardMaterial({ color: 0x1a1613, roughness: 1 });
    const taban = ekle(new PlaneGeometry(1.3, 0.86), hali); taban.rotation.x = -Math.PI / 2; taban.position.set(0, 0.378, -1.6);

    // --- tekerlekler ---
    this.tekerler = [];
    const profil = [[0.15, -0.07], [0.19, -0.08], [0.24, -0.084], [0.285, -0.08], [0.3, -0.066], [0.305, -0.04], [0.305, -0.022], [0.298, -0.018], [0.298, -0.012], [0.305, -0.008], [0.305, 0.008], [0.298, 0.012], [0.298, 0.018], [0.305, 0.022], [0.305, 0.04], [0.3, 0.066], [0.285, 0.08], [0.24, 0.084], [0.19, 0.08], [0.15, 0.07]].map(([r, y]) => new Vector2(r, y));
    const lastikG = new LatheGeometry(profil, 40);
    const jantG = new LatheGeometry([[0, 0.052], [0.045, 0.056], [0.052, 0.04], [0.07, 0.034], [0.115, 0.052], [0.15, 0.05], [0.172, 0.062], [0.186, 0.078], [0.192, 0.07], [0.192, -0.07]].map(([r, y]) => new Vector2(r, y)), 36);
    const jant = new MeshStandardMaterial({ color: 0x8b8a84, roughness: 0.42, metalness: 0.85 });
    const kapakG = new SphereGeometry(0.062, 20, 8, 0, TAU, 0, 1.2); kapakG.scale(1, 0.42, 1); kapakG.translate(0, 0.048, 0);
    const delikG = new CylinderGeometry(0.016, 0.016, 0.012, 10);
    for (const [sx, z, on] of [[1, OLCU.onAks, 1], [-1, OLCU.onAks, 1], [1, OLCU.arkaAks, 0], [-1, OLCU.arkaAks, 0]]) {
      const yon = new Group(); yon.position.set(sx * OLCU.tekerX, OLCU.tekerR, z);
      const don = new Group(); yon.add(don);
      const dik = new Group(); dik.rotation.z = -sx * Math.PI / 2; don.add(dik);
      ekle(lastikG, lastik, dik); ekle(jantG, jant, dik); ekle(kapakG, krom, dik, false);
      for (let i = 0; i < 8; i++) { const d = ekle(delikG, siyah, dik, false); const a = (i / 8) * TAU; d.position.set(Math.cos(a) * 0.128, 0.049, Math.sin(a) * 0.128); }
      this.kok.add(yon); this.tekerler.push({ yon, don, on });
    }

    // --- ızgara ---
    const arka = ekle(new PlaneGeometry(1.4, 0.2), siyahMalzeme(0.8, 0x060606)); arka.position.set(0, OLCU.farY, 2.052);
    for (let i = 0; i < 7; i++) { const b = ekle(new BoxGeometry(0.82, 0.006, 0.02), krom, this.sasi, false); b.position.set(0, OLCU.farY - 0.078 + i * 0.026, 2.074); }
    for (const x of [-0.41, 0, 0.41]) { const b = ekle(new BoxGeometry(0.012, 0.17, 0.024), krom, this.sasi, false); b.position.set(x, OLCU.farY, 2.076); }

    // --- farlar ---
    this.farMat = new MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.12, metalness: 0.1, emissive: 0xffe2b0, emissiveMap: farDokusu(), emissiveIntensity: 0, envMapIntensity: 2 });
    const mercek = new SphereGeometry(0.17, 28, 10, 0, TAU, 0, 0.53); mercek.rotateX(Math.PI / 2); mercek.translate(0, 0, -0.147);
    { const u = mercek.attributes.uv, p = mercek.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i) / 0.175, 0.5 + p.getY(i) / 0.175); }
    const sinyal = new MeshStandardMaterial({ color: 0x9c4a08, roughness: 0.25, emissive: 0xff7a14, emissiveIntensity: 0 });
    this.sinyalMat = sinyal;
    this.farYeri = [];
    for (const s of [1, -1]) {
      const h = ekle(new TorusGeometry(0.09, 0.011, 10, 36), krom, this.sasi, false); h.position.set(s * OLCU.farX, OLCU.farY, OLCU.farZ - 0.012);
      const f = ekle(mercek, this.farMat, this.sasi, false); f.position.set(s * OLCU.farX, OLCU.farY, OLCU.farZ - 0.018);
      const k = ekle(new CylinderGeometry(0.09, 0.09, 0.05, 28, 1, true), krom, this.sasi, false); k.rotation.x = Math.PI / 2; k.position.set(s * OLCU.farX, OLCU.farY, 2.072);
      const o = new Object3D(); o.position.set(s * OLCU.farX, OLCU.farY, OLCU.farZ + 0.04); this.sasi.add(o); this.farYeri.push(o);
      const y = ekle(yuvarlakKutu(0.13, 0.05, 0.02, 0.01), sinyal, this.sasi, false); y.position.set(s * 0.56, 0.5, 2.1);
    }

    // --- stop lambaları ---
    this.stopMat = new MeshStandardMaterial({ map: stopDokusu(false), roughness: 0.16, emissive: 0xff1408, emissiveMap: stopDokusu(true), emissiveIntensity: 0, envMapIntensity: 1.4 });
    this.stopYeri = [];
    for (const s of [1, -1]) {
      const c = ekle(yuvarlakKutu(0.302, 0.152, 0.03, 0.02), krom, this.sasi, false); c.position.set(s * OLCU.stopX, OLCU.stopY, OLCU.stopZ + 0.012);
      const l = yuvarlakKutu(0.28, 0.13, 0.034, 0.016); l.rotateY(Math.PI);
      const p = l.attributes.position, u = l.attributes.uv;
      for (let i = 0; i < p.count; i++) { const dis = (p.getX(i) * s) / 0.28 + 0.5; u.setXY(i, 1 - dis, 0.5 + p.getY(i) / 0.13); }
      const m = ekle(l, this.stopMat, this.sasi, false); m.position.set(s * OLCU.stopX, OLCU.stopY, OLCU.stopZ);
      const o = new Object3D(); o.position.set(s * OLCU.stopX, OLCU.stopY, OLCU.stopZ - 0.03); this.sasi.add(o); this.stopYeri.push(o);
    }

    // --- plakalar ve arka ayrıntılar ---
    const plakaT = plakaDokusu();
    this.plakaMat = new MeshStandardMaterial({ map: plakaT, roughness: 0.4, emissiveMap: plakaT, emissive: 0xfff0d0, emissiveIntensity: 0 });
    const pa = ekle(new PlaneGeometry(0.52, 0.118), this.plakaMat, this.sasi, false); pa.rotation.y = Math.PI; pa.position.set(0, 0.612, -2.124);
    const po = ekle(new PlaneGeometry(0.52, 0.118), new MeshStandardMaterial({ map: plakaT, roughness: 0.4 }), this.sasi, false); po.position.set(0, 0.415, 2.213);
    const pl = ekle(yuvarlakKutu(0.2, 0.022, 0.04, 0.006), krom, this.sasi, false); pl.position.set(0, 0.69, -2.128);
    const kilit = ekle(new CylinderGeometry(0.017, 0.019, 0.016, 20), siyahMalzeme(0.7, 0x1c1b1a), this.sasi, false); kilit.rotation.x = Math.PI / 2; kilit.position.set(0, 0.752, -2.118);
    const egz = ekle(new CylinderGeometry(0.02, 0.02, 0.16, 14, 1, true), new MeshStandardMaterial({ color: 0x2b2622, roughness: 0.7, metalness: 0.7, side: DoubleSide }), this.sasi, false);
    egz.rotation.x = Math.PI / 2; egz.position.set(-0.46, 0.262, -2.06);
    this.egzoz = new Object3D(); this.egzoz.position.set(-0.46, 0.262, -2.18); this.sasi.add(this.egzoz);

    // --- krom çizgiler, pencere fitilleri, kollar, ayna, anten ---
    const fitil = siyahMalzeme(0.5, 0x070708);
    for (const s of [1, -1]) {
      const serit = []; for (let z = -0.76; z <= 0.88; z += 0.2) serit.push([s * (altYariEn(0.545, z) + 0.004), 0.545, z]);
      ekle(boru(serit, 0.0075), krom, this.sasi, false);
      for (const [poli, ust] of [[YAN_ON, s > 0 ? this.kapi : this.sasi], [YAN_ARKA, this.sasi]]) {
        const n = []; for (let i = 0; i <= poli.length; i += 2) { const z = poli[i % poli.length], y = poli[(i + 1) % poli.length]; n.push([s * (ustYariEn(y, z) + 0.004), y, z]); }
        const b = ekle(boru(n, 0.0085, 5), fitil, ust, false);
        if (ust === this.kapi) b.position.set(-OLCU.kapi.x, 0, -OLCU.kapi.z);
      }
      const oluk = [[0.86, 0.905], [0.29, 1.348], [0.1, 1.376], [-0.35, 1.386], [-0.68, 1.362], [-0.79, 1.318], [-1.14, 0.925]].map(([z, y]) => [s * (ustYariEn(y, z) - 0.018), y - 0.004, z]);
      ekle(boru(oluk, 0.008, 5), boya, this.sasi, false);
      for (const z of [0.03, -0.78]) {
        const k = ekle(yuvarlakKutu(0.13, 0.022, 0.022, 0.007), krom, z > 0 && s > 0 ? this.kapi : this.sasi, false);
        k.rotation.y = s * Math.PI / 2; k.position.set(s * (altYariEn(0.815, z) + 0.012), 0.815, z);
        if (z > 0 && s > 0) k.position.sub(new Vector3(OLCU.kapi.x, 0, OLCU.kapi.z));
      }
    }
    const ayna = ekle(yuvarlakKutu(0.15, 0.09, 0.05, 0.02), krom, this.kapi); ayna.position.set(0.86 - OLCU.kapi.x, 0.99, 0.5 - OLCU.kapi.z); ayna.rotation.y = 0.2;
    ekle(boru([[0.775 - OLCU.kapi.x, 0.92, 0.5 - OLCU.kapi.z], [0.83 - OLCU.kapi.x, 0.97, 0.5 - OLCU.kapi.z]], 0.009), krom, this.kapi, false);
    const anten = ekle(new CylinderGeometry(0.0016, 0.0028, 0.95, 6), krom, this.sasi, false); anten.position.set(-0.68, 1.31, 0.86); anten.rotation.x = -0.16; this.anten = anten;

    // --- kauçuk fitiller: cam ağızları, kapı kasası ve bagaj kapağı çevresi ---
    const c0 = OLCU.cam, onP = (x, v, t) => [x, c0.y + v * c0.uy + t * c0.ny, c0.z + v * c0.uz + t * c0.nz], arP = (x, v, t) => [x, 0.915 + v * 0.743 + t * 0.67, -1.13 + v * 0.67 - t * 0.743];
    const yamuk = (v0, v1, en, dar, r) => { // köşeleri yuvarlatılmış yamuk çerçeve
      const k = [[-(en - v0 * dar), v0], [en - v0 * dar, v0], [en - v1 * dar, v1], [-(en - v1 * dar), v1]], n = [];
      k.forEach((p, i) => { const a = k[(i + 3) % 4], b = k[(i + 1) % 4], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), s = [p[0] + ((a[0] - p[0]) * r) / la, p[1] + ((a[1] - p[1]) * r) / la], e = [p[0] + ((b[0] - p[0]) * r) / lb, p[1] + ((b[1] - p[1]) * r) / lb]; for (let j = 0; j <= 5; j++) { const t = j / 5, u = 1 - t; n.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]); } });
      n.push(n[0]); return n;
    };
    for (const [t, r] of [[-0.004, 0.012], [-0.045, 0.016]]) { ekle(boru(yamuk(0.047, 0.603, 0.668, 0.2, 0.06).map(([x, v]) => onP(x, v, t)), r, 7), fitil, this.sasi, false); ekle(boru(yamuk(0.053, 0.483, 0.63, 0.22, 0.06).map(([x, v]) => arP(x, v, t)), r, 7), fitil, this.sasi, false); }
    const guverte = (z) => 0.845 + ((z + 2.105) / 1.005) * 0.08, kap = []; for (const [cx, cz, a0] of [[0.555, -1.242, 0], [-0.555, -1.242, 1], [-0.555, -1.982, 2], [0.555, -1.982, 3]]) for (let j = 0; j <= 5; j++) { const a = (a0 + j / 5) * Math.PI / 2, z = cz + Math.sin(a) * 0.072; kap.push([cx + Math.cos(a) * 0.072, guverte(z) - 0.0015, z]); } kap.push(kap[0]);
    ekle(boru(kap, 0.0095, 6), fitil, this.sasi, false);
    const yanN = (poli, s, ic) => { const n = []; for (let i = 0; i <= poli.length; i += 2) { const z = poli[i % poli.length], y = poli[(i + 1) % poli.length]; n.push([s * ((y > 0.93 ? ustYariEn(y, z) : altYariEn(y, z)) - ic), y, z]); } return n; };
    for (const s of [1, -1]) { // ön direk kaplaması
      ekle(boru([[0.66, 0.9], [0.6, 0.952], [0.4, 1.135], [0.21, 1.308], [0.02, 1.335]].map(([z, y]) => [s * (ustYariEn(y, z) - 0.05), y, z]), 0.03, 9), fitil, this.sasi, false);
      ekle(boru(yanN(KAPI_CIZGI, s, 0.058), 0.017, 7), fitil, this.sasi, false); ekle(boru(yanN(YAN_ARKA, s, 0.05), 0.013, 6), fitil, this.sasi, false); if (s < 0) ekle(boru(yanN(YAN_ON, s, 0.05), 0.013, 6), fitil, this.sasi, false); else { const m = ekle(boru(yanN(YAN_ON, s, 0.06), 0.013, 6), fitil, this.kapi, false); m.position.set(-OLCU.kapi.x, 0, -OLCU.kapi.z); } }

    // --- camlar (saydam geçiş) ---
    const cam = (this.camMat = camMalzemesi());
    this.camlar = [];
    const camEkle = (geo, ust = this.sasi) => { const m = new Mesh(geo, cam); m.layers.set(KATMAN.SAYDAM); m.renderOrder = 1; ust.add(m); this.camlar.push(m); return m; };
    const duzlem = (kose) => { const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(new Float32Array(kose.flat()), 3)); b.setIndex([0, 1, 2, 0, 2, 3]); b.computeVertexNormals(); return b; };
    const c = OLCU.cam, on = (x, v, t = -0.012) => [x, c.y + v * c.uy + t * c.ny, c.z + v * c.uz + t * c.nz];
    this.onCamDis = camEkle(duzlem([on(-0.67, 0.02), on(0.67, 0.02), on(0.56, 0.63), on(-0.56, 0.63)]));
    const ar = (x, v) => [x, 0.915 + v * 0.743 - 0.01, -1.13 + v * 0.67 + 0.01];
    camEkle(duzlem([ar(0.63, 0.03), ar(-0.63, 0.03), ar(-0.53, 0.51), ar(0.53, 0.51)]));
    for (const s of [1, -1]) for (const poli of [YAN_ON, YAN_ARKA]) {
      const k = []; for (let i = 0; i < poli.length; i += 2) k.push([s * (ustYariEn(poli[i + 1], poli[i]) - 0.03), poli[i + 1], poli[i]]);
      if (s > 0) k.reverse();
      const m = camEkle(duzlem(k), poli === YAN_ON && s > 0 ? this.kapi : this.sasi);
      if (m.parent === this.kapi) m.position.set(-OLCU.kapi.x, 0, -OLCU.kapi.z);
    }

    // --- silecekler ---
    this.silecekler = [];
    for (const px of [0.5, -0.08]) {
      const p = new Group(); p.position.set(...on(px, 0.015, 0.018)); p.rotation.x = -(Math.PI / 2 - Math.atan2(c.ny, c.nz)); this.sasi.add(p);
      const d = new Group(); p.add(d);
      const kol = ekle(new BoxGeometry(0.34, 0.012, 0.006), siyah, d); kol.position.set(-0.17, 0, 0.012);
      const sup = ekle(new BoxGeometry(0.4, 0.007, 0.012), siyah, d); sup.position.set(-0.3, 0, 0.002);
      this.silecekler.push(d);
    }

    this.#icMekan(g, ekle, krom, siyah, ic);
    this.#isiklar();
    kaynastir(this.sasi, Mesh); kaynastir(this.kapi, Mesh); kaynastir(this.radyo, Mesh); for (const w of this.tekerler) kaynastir(w.don.children[0], Mesh);
    this.kok.traverse((o) => { if (o.isMesh && !o.layers.isEnabled(KATMAN.SAYDAM)) o.layers.enable(KATMAN.YANSIMA); });
    dis.layers.set(KATMAN.OPAK); ekle(g.kaba, boya, this.sasi, false).layers.set(KATMAN.YANSIMA);
    this.golgeciler = []; this.kok.traverse((o) => { if (o.isMesh && o.castShadow) this.golgeciler.push(o); });
  }

  #icMekan(g, ekle, krom, siyah, ic) {
    // direksiyon
    const dg = new Group(); dg.position.set(DIREKSIYON.x, DIREKSIYON.y, DIREKSIYON.z); dg.rotation.x = DIREKSIYON.egim; this.sasi.add(dg);
    this.direksiyon = new Group(); dg.add(this.direksiyon);
    ekle(g.direksiyon, new MeshStandardMaterial({ color: 0x0c0b0b, roughness: 0.42 }), this.direksiyon);

    // gösterge paneli
    const gt = gostergeDokusu();
    this.gostergeMat = new MeshStandardMaterial({ color: 0x030303, roughness: 0.3, emissiveMap: gt, emissive: 0xbfe6a0, emissiveIntensity: 0.0 });
    const gp = new Group(); gp.position.set(DIREKSIYON.x, 0.916, 0.5); gp.rotation.y = Math.PI; gp.rotation.x = -0.12; this.sasi.add(gp);
    ekle(new PlaneGeometry(0.335, 0.084), this.gostergeMat, gp, false);
    this.ibreMat = new MeshBasicMaterial({ color: new Color(1.4, 0.32, 0.08) });
    const ibreG = new BoxGeometry(0.032, 0.0014, 0.001); ibreG.translate(0.014, 0, 0);
    this.hizIbre = new Mesh(ibreG, this.ibreMat); this.hizIbre.position.set(-0.0693, 0, 0.003); gp.add(this.hizIbre);
    this.yakitIbre = new Mesh(ibreG, this.ibreMat); this.yakitIbre.position.set(0.0693, 0, 0.003); this.yakitIbre.rotation.z = Math.PI * 0.86; gp.add(this.yakitIbre);

    // radyo
    const r = (this.radyo = new Group()); r.position.set(RADYO.x, RADYO.y, RADYO.z); r.rotation.order = 'YXZ'; r.rotation.y = Math.PI; r.rotation.x = -RADYO.egim; this.sasi.add(r);
    const on = new MeshStandardMaterial({ color: 0x0b0a0a, roughness: 0.38, metalness: 0.3 });
    ekle(yuvarlakKutu(0.204, 0.064, 0.012, 0.004), on, r).position.z = -0.004;
    const cerceve = new MeshStandardMaterial({ color: 0xa9a49a, roughness: 0.3, metalness: 1, envMapIntensity: 1.5 });
    const cubuk = (w, h, x, y) => ekle(yuvarlakKutu(w, h, 0.006, 0.0012), cerceve, r, false).position.set(x, y, 0.004);
    cubuk(0.124, 0.0032, 0, 0.0265); cubuk(0.124, 0.0032, 0, -0.0075); cubuk(0.0032, 0.037, -0.0605, 0.0095); cubuk(0.0032, 0.037, 0.0605, 0.0095);
    const rt = radyoDokusu();
    this.radyoMat = new MeshStandardMaterial({ color: 0x120a04, roughness: 0.7, emissiveMap: rt, emissive: 0xffb050, emissiveIntensity: 0, envMapIntensity: 1 });
    ekle(new PlaneGeometry(0.118, 0.031), this.radyoMat, r, false).position.set(0, 0.0095, 0.0028);
    this.radyoIbre = new Mesh(new BoxGeometry(0.0011, 0.029, 0.0012), new MeshBasicMaterial({ color: new Color(2.6, 0.24, 0.06) })); this.radyoIbre.position.set(0, 0.0095, 0.004); r.add(this.radyoIbre);
    for (let i = 0; i < 5; i++) ekle(yuvarlakKutu(0.0195, 0.0085, 0.011, 0.0018), cerceve, r, false).position.set(-0.047 + i * 0.0235, -0.0195, 0.006);
    // tırtıklı düğme
    const s = new Shape(), n = 44;
    for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * TAU, q = i % 2 ? 0.0122 : 0.0131; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); }
    const dgG = new ExtrudeGeometry(s, { depth: 0.013, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0014, bevelSegments: 2, curveSegments: 1 });
    this.dugmeler = [];
    for (const x of [-0.083, 0.083]) {
      { const h = ekle(new CylinderGeometry(0.0165, 0.0172, 0.004, 36), cerceve, r, false); h.rotation.x = Math.PI / 2; h.position.set(x, 0.001, 0.0035); }
      const d = new Group(); d.position.set(x, 0.001, 0.0055); r.add(d);
      ekle(dgG, on, d);
      const kap = ekle(new CylinderGeometry(0.0105, 0.0112, 0.0016, 36), cerceve, d, false); kap.rotation.x = Math.PI / 2; kap.position.z = 0.0148;
      ekle(new BoxGeometry(0.0013, 0.0075, 0.0008), siyah, d, false).position.set(0, 0.0055, 0.0158);
      this.dugmeler.push(d);
    }
    // iç dikiz aynası
    const a = new Group(); a.position.set(0, 1.205, 0.3); a.rotation.y = 0.18; a.rotation.x = 0.05; this.sasi.add(a);
    ekle(yuvarlakKutu(0.23, 0.062, 0.022, 0.012), siyah, a);
    this.aynaMat = new MeshStandardMaterial({ color: 0x050607, roughness: 0.12, metalness: 0.4, emissive: 0xffffff, emissiveMap: aynaDokusu(), emissiveIntensity: 0 });
    this.aynaTemiz = this.aynaMat.emissiveMap; this.aynaYuz = aynaDokusu(true);
    const y = ekle(new PlaneGeometry(0.21, 0.046), this.aynaMat, a, false); y.rotation.y = Math.PI; y.position.z = -0.0125;
    ekle(boru([[0, 1.22, 0.31], [0, 1.325, 0.32]], 0.006), siyah, this.sasi, false);
    // tavan döşemesi ve direk içleri zaten gövde kabuğundan geliyor
    void ic;
  }

  #isiklar() {
    const f = (this.farIsigi = new SpotLight(0xffe0b4, 0, 95, 0.62, 0.75, 1.55));
    f.position.set(0, OLCU.farY + 0.03, OLCU.farZ + 0.12); f.target.position.set(0, -0.35, OLCU.farZ + 22);
    f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.camera.near = 0.25; f.shadow.camera.far = 95; f.shadow.bias = -0.0006; f.shadow.normalBias = 0.02; f.shadow.radius = 1.4;
    this.sasi.add(f, f.target);
    this.stopIsigi = new PointLight(0xff1a0a, 0, 11, 1.7); this.stopIsigi.position.set(0, 0.7, OLCU.stopZ - 0.42); this.sasi.add(this.stopIsigi);
    this.icIsik = new PointLight(0xffb56a, 0, 2.4, 1.6); this.icIsik.position.set(0.02, 0.93, 0.2); this.sasi.add(this.icIsik);
    for (const l of [f, this.stopIsigi, this.icIsik]) l.layers.enableAll();
  }

  /** Araba yalnızca el feneri yanarken gölge düşürür; farlar zaten önünde */
  golge(acik) { if (this.golgeAcik === acik) return; this.golgeAcik = acik; for (const o of this.golgeciler) o.castShadow = acik; }

  /** d: Theatre.js nesnesinden gelen değerler + sürüş durumu */
  guncelle(d, t) {
    const { kapak = 0, kapi = 0, far = 0, stop = 0, fren = 0, icAydinlatma = 0, radyo = 0, dugme = 0, silecek = 0, hiz = 0, mesafe = 0, direksiyon = 0, yatis = 0, dalis = 0, zipla = 0, motor = 0 } = d;
    const titre = motor * 0.0011 * Math.sin(t * 74) + hiz * 0.00022 * Math.sin(mesafe * 5.3) + hiz * 0.00016 * Math.sin(mesafe * 11.7 + 1);
    this.sasi.position.y = -0.018 + titre + Math.sin(mesafe * 0.61) * 0.006 * clamp(hiz / 10);
    this.sasi.rotation.set(dalis + Math.sin(mesafe * 0.43) * 0.003 * clamp(hiz / 10), 0, yatis + Math.sin(mesafe * 0.77 + 2) * 0.004 * clamp(hiz / 10));
    this.kapak.rotation.x = kapak * 1.28 + zipla * 0.055;
    this.kapi.rotation.y = -kapi * 1.05;
    for (const w of this.tekerler) { w.don.rotation.x = mesafe / OLCU.tekerR; if (w.on) w.yon.rotation.y = direksiyon * 0.09; }
    this.direksiyon.rotation.z = direksiyon * 1.1 + Math.sin(mesafe * 0.31) * 0.018 * clamp(hiz / 10);
    this.farMat.emissiveIntensity = far * 9;
    this.farIsigi.intensity = far * 1050;
    const s = Math.max(stop * 0.42, fren);
    this.stopMat.emissiveIntensity = s * 6.5; this.stopIsigi.intensity = s * 2.7;
    this.plakaMat.emissiveIntensity = stop * 0.085;
    this.icIsik.intensity = icAydinlatma * 0.75 + radyo * 0.035;
    this.radyoMat.emissiveIntensity = radyo * 1.5; this.gostergeMat.emissiveIntensity = radyo * 0.55;
    this.radyoIbre.visible = this.hizIbre.visible = this.yakitIbre.visible = radyo > 0.02;
    this.aynaMat.emissiveIntensity = s * (d.aynadaki > 0.5 ? 1.7 : 1.1); this.aynaMat.emissiveMap = d.aynadaki > 0.5 ? this.aynaYuz : this.aynaTemiz;
    this.dugmeler[0].rotation.z = -dugme * 2.6;
    this.hizIbre.rotation.z = lerp(-0.75, -2.25, clamp((hiz * 3.6) / 160)) * Math.PI + Math.sin(t * 9) * 0.004;
    const a = silecekAcisi(silecek);
    for (const w of this.silecekler) w.rotation.z = -a;
    this.anten.rotation.z = Math.sin(t * 7.3) * 0.012 * clamp(hiz / 8);
  }
}

/** Silecek açısı (radyan); evre 0..1 tam gidiş dönüş */
export const SILECEK = { min: 0.07, max: 1.72 };
export const silecekAcisi = (evre) => lerp(SILECEK.min, SILECEK.max, 0.5 - 0.5 * Math.cos(evre * TAU));
export { smoothstep, CircleGeometry, ShapeGeometry };
