// Yiğit'in sürdüğü araba: hazır gövde, ayrılan kapak ve kapı, tekerler, lambalar, camlar, göstergeler, orta ekran, silecekler.
import {
  Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, BoxGeometry, CylinderGeometry, TubeGeometry, Shape, CurvePath, LineCurve3, ExtrudeGeometry,
  Vector3, Matrix4, Color, SpotLight, PointLight, Object3D, DoubleSide,
} from 'three';
import { OLCU, KABIN, camNokta } from './devriyeModel.js';
import { modelMalzemesi, siyahMalzeme, camMalzemesi } from './malzeme.js';
import { plakaDokusu, sayisalGosterge, ekranDokusu, aynaDokusu } from './dokular.js';
import { KATMAN } from '../efekt/ortak.js';
import { kaynastir } from '../yardimci/sdf.js';
import { clamp, lerp, TAU } from '../yardimci/matematik.js';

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

// Kabin çerçevesinde: direksiyonun ortası ve ses düğmelerinin sırası
export const DIREKSIYON = { x: 0.36, y: 0.875, z: 0.315, egim: 0.42 };
export const RADYO = { x: 0, y: 0.79, z: 0.502, egim: 0.16 };

export class Devriye {
  /** m: devriyeYukle() sonucu */
  constructor(m) {
    this.kok = new Group(); this.sasi = new Group(); this.kok.add(this.sasi);
    this.kabin = new Group(); this.kabin.position.y = KABIN; this.sasi.add(this.kabin);
    const boya = (this.boya = modelMalzemesi()), siyah = siyahMalzeme();
    const ekle = (geo, mat, ust = this.sasi, x = 0, y = 0, z = 0) => { const o = new Mesh(geo, mat); o.position.set(x, y, z); o.receiveShadow = true; ust.add(o); return o; };
    const H = OLCU.mentese, Q = OLCU.kapi;

    // --- gövde, bagaj kapağı, sürücü kapısı ---
    ekle(m.govde, boya); ekle(m.ic, boya); ekle(m.mobilya, boya); ekle(m.bagaj, boya);
    this.kapak = new Group(); this.kapak.position.set(0, H.y, H.z); this.sasi.add(this.kapak);
    this.kapi = new Group(); this.kapi.position.set(Q.x, 0, Q.z); this.sasi.add(this.kapi);
    const kapakta = (g, mat) => ekle(g, mat, this.kapak, 0, -H.y, -H.z), kapida = (g, mat) => ekle(g, mat, this.kapi, -Q.x, 0, -Q.z);
    kapakta(m.kapak, boya); kapakta(m.kapak_ic, boya); kapida(m.kapi, boya); kapida(m.kapi_ic, boya);

    // --- tekerlekler ---
    this.tekerler = []; const silindir = new CylinderGeometry(OLCU.tekerR - 0.012, OLCU.tekerR - 0.012, 0.27, 22).rotateZ(Math.PI / 2), golgeMat = new MeshBasicMaterial({ color: 0x020202, side: DoubleSide }), yansiyan = [], golgeciler = (this.golgeciler = []);
    const golgeci = (g, ust, x = 0, y = 0, z = 0) => { const o = new Mesh(g, golgeMat); o.position.set(x, y, z); o.castShadow = true; ust.add(o); golgeciler.push(o); return o; };
    for (const [sx, z, on] of [[1, OLCU.onAks, 1], [-1, OLCU.onAks, 1], [1, OLCU.arkaAks, 0], [-1, OLCU.arkaAks, 0]]) {
      const yon = new Group(), ters = new Group(), don = new Group(); yon.position.set(sx * OLCU.tekerX, OLCU.tekerR, z); ters.rotation.y = sx > 0 ? 0 : Math.PI; yon.add(ters); ters.add(don); ekle(m.teker, boya, don); // sağdakiler soldakinin arkadan görünüşü
      this.kok.add(yon); this.tekerler.push({ yon, don, on, sx }); golgeci(silindir, yon); yansiyan.push(ekle(silindir, siyah, yon));
    }

    // --- lambalar ---
    this.farMat = new MeshStandardMaterial({ color: 0x2a3340, roughness: 0.1, metalness: 0.4, emissive: 0xfff0d8, emissiveIntensity: 0, envMapIntensity: 2 });
    this.gunduzMat = new MeshStandardMaterial({ color: 0xc9d2dc, roughness: 0.2, metalness: 0.1, emissive: 0xf1ecff, emissiveIntensity: 0, envMapIntensity: 1.4 });
    this.stopMat = new MeshStandardMaterial({ color: 0x7c0508, roughness: 0.2, metalness: 0.05, emissive: 0xff0d08, emissiveIntensity: 0, envMapIntensity: 1.4 });
    this.sinyalMat = new MeshStandardMaterial({ color: 0x5e1c0a, roughness: 0.22, emissive: 0xff7a14, emissiveIntensity: 0 });
    const lamba = [ekle(m.mercek, this.farMat), ekle(m.gunduz, this.gunduzMat), ekle(m.stop, this.stopMat), kapakta(m.stopK, this.stopMat), ekle(m.sinyal, this.sinyalMat), ekle(m.cubuk, this.sinyalMat), kapakta(m.cubukK, this.sinyalMat)];
    const nokta = (x, y, z) => { const o = new Object3D(); o.position.set(x, y, z); this.sasi.add(o); return o; };
    this.farYeri = [1, -1].map((s) => nokta(s * OLCU.farX, OLCU.farY, OLCU.farZ + 0.04)); this.stopYeri = [1, -1].map((s) => nokta(s * OLCU.stopX, OLCU.stopY, OLCU.stopZ - 0.03)); this.egzoz = nokta(-0.58, 0.2, -2.86);

    // --- plakalar ---
    const plakaT = plakaDokusu('82  OR  061'); this.plakaMat = new MeshStandardMaterial({ map: plakaT, roughness: 0.4, emissiveMap: plakaT, emissive: 0xfff0d0, emissiveIntensity: 0 });
    const plaka = new PlaneGeometry(0.52, 0.118), pa = ekle(plaka, this.plakaMat, this.sasi, 0, 0.472, -2.808), po = ekle(plaka, new MeshStandardMaterial({ map: plakaT, roughness: 0.4 }), this.sasi, 0, 0.47, 2.302); pa.rotation.y = Math.PI; lamba.push(pa, po);

    // --- camlar (saydam geçiş) ---
    const cam = (this.camMat = camMalzemesi()); this.camlar = [];
    const camEkle = (g, ust, ...p) => { const o = new Mesh(g, cam); o.position.set(...p); o.layers.set(KATMAN.SAYDAM); o.renderOrder = 1; ust.add(o); this.camlar.push(o); return o; };
    this.onCamDis = camEkle(m.cam_on, this.sasi, 0, 0, 0); camEkle(m.cam_solOn, this.kapi, -Q.x, 0, -Q.z); for (const k of ['arka', 'solArka', 'solKelebek', 'sagOn', 'sagArka', 'sagKelebek']) camEkle(m['cam_' + k], this.sasi, 0, 0, 0);

    // --- silecekler: camın bükümünü izler, dipten uca her karede yeniden yatırılır ---
    this.silecekler = SILECEK.kol.map(([x, v]) => { const g = new Group(), L = SILECEK.dis; g.matrixAutoUpdate = false; this.sasi.add(g); ekle(new BoxGeometry(0.0085, 0.005, L * 0.6), siyah, g, 0, 0.011, L * 0.3); ekle(new BoxGeometry(0.0055, 0.009, L - SILECEK.ic), siyah, g, 0, 0.004, (L + SILECEK.ic) / 2); return { g, x, v }; });
    this.sv = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Matrix4()];

    this.#icMekan(m, ekle, siyah); this.#isiklar();
    kaynastir(this.radyo, Mesh);
    // Yansımada ve gölgede hafif gövde durur; ayrıntılı gövde yalnız ekranda çizilir. Gölge kabuğu aynı zamanda
    // dış sac ile iç kaplama arasını karartır: direk kenarından bakınca dışarısı sızmaz.
    yansiyan.push(ekle(m.kaba, boya)); for (const o of yansiyan) o.layers.set(KATMAN.YANSIMA); for (const o of lamba) o.layers.enable(KATMAN.YANSIMA);
    golgeci(m.golge_govde, this.sasi); golgeci(m.golge_kapak, this.kapak, 0, -H.y, -H.z); golgeci(m.golge_kapi, this.kapi, -Q.x, 0, -Q.z);
    /** Işık veren malzemeler: kontağı kapalı kopyada hepsi söner */
    this.isikli = [this.farMat, this.gunduzMat, this.stopMat, this.sinyalMat, this.plakaMat, this.radyoMat, this.gostergeMat]; this.#sil(0);
  }

  #icMekan(m, ekle, siyah) {
    const K = this.kabin;
    // direksiyon
    const dg = new Group(); dg.position.set(DIREKSIYON.x, DIREKSIYON.y, DIREKSIYON.z); dg.rotation.x = DIREKSIYON.egim; K.add(dg); this.direksiyon = new Group(); dg.add(this.direksiyon); ekle(m.direksiyon, this.boya, this.direksiyon);

    // gösterge paneli
    const gt = sayisalGosterge(); this.gostergeMat = new MeshStandardMaterial({ color: 0x020203, roughness: 0.55, emissiveMap: gt, emissive: 0xffffff, emissiveIntensity: 0 });
    const gp = new Group(); gp.position.set(DIREKSIYON.x, 0.926, 0.5); gp.rotation.y = Math.PI; gp.rotation.x = -0.12; K.add(gp); ekle(new PlaneGeometry(0.335, 0.094), this.gostergeMat, gp);
    this.ibreMat = new MeshBasicMaterial({ color: new Color(2.2, 0.16, 0.05) }); const ibreG = new BoxGeometry(0.036, 0.0015, 0.001).translate(0.016, 0, 0), ibre = (x) => { const o = new Mesh(ibreG, this.ibreMat); o.position.set(x, 0, 0.003); gp.add(o); return o; };
    this.hizIbre = ibre(-0.0693); this.yakitIbre = ibre(0.0693); this.yakitIbre.rotation.z = Math.PI * 0.86;

    // orta ekran ve ses düğmeleri; çerçevenin sıfırı düğme sırasıdır
    const r = (this.radyo = new Group()); r.position.set(RADYO.x, RADYO.y, RADYO.z); r.rotation.order = 'YXZ'; r.rotation.y = Math.PI; r.rotation.x = -RADYO.egim; K.add(r);
    const piyano = new MeshStandardMaterial({ color: 0x050506, roughness: 0.46, metalness: 0, envMapIntensity: 0.8 }), celik = new MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.3, metalness: 1, envMapIntensity: 1.5 }), lastik = new MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.6 });
    ekle(yuvarlakKutu(0.244, 0.2, 0.012, 0.011), piyano, r, 0, 0.045, -0.006);
    const rt = ekranDokusu(); this.radyoMat = new MeshStandardMaterial({ color: 0x030304, roughness: 0.62, emissiveMap: rt, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: 0.5 });
    ekle(new PlaneGeometry(0.216, 0.112), this.radyoMat, r, 0, 0.083, 0.0024);
    this.radyoIbre = new Mesh(new BoxGeometry(0.0011, 0.0215, 0.0006), new MeshBasicMaterial({ color: new Color(3, 0.2, 0.06) })); this.radyoIbre.position.set(0.0135, 0.0515, 0.0032); r.add(this.radyoIbre);
    for (let i = 0; i < 5; i++) ekle(yuvarlakKutu(0.0195, 0.0095, 0.009, 0.0022), lastik, r, -0.047 + i * 0.0235, 0.001, 0.003); ekle(yuvarlakKutu(0.118, 0.0016, 0.004, 0.0007), celik, r, 0, 0.0105, 0.002); ekle(yuvarlakKutu(0.118, 0.0016, 0.004, 0.0007), celik, r, 0, -0.0085, 0.002);
    const s = new Shape(), n = 44; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * TAU, q = i % 2 ? 0.0122 : 0.0131; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } // tırtıklı düğme
    const dgG = new ExtrudeGeometry(s, { depth: 0.013, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0014, bevelSegments: 2, curveSegments: 1 });
    this.dugmeler = [-0.083, 0.083].map((x) => {
      ekle(new CylinderGeometry(0.0165, 0.0172, 0.004, 36).rotateX(Math.PI / 2), celik, r, x, 0.001, 0.0035); const d = new Group(); d.position.set(x, 0.001, 0.0055); r.add(d); ekle(dgG, lastik, d);
      ekle(new CylinderGeometry(0.0105, 0.0112, 0.0016, 36).rotateX(Math.PI / 2), celik, d, 0, 0, 0.0148); ekle(new BoxGeometry(0.0013, 0.0075, 0.0008), siyah, d, 0, 0.0055, 0.0158); return d;
    });
    // iç dikiz aynası
    const a = (this.ayna = new Group()); a.position.set(0.025, 1.172, 0.305); a.rotation.y = 0.2; a.rotation.x = 0.05; K.add(a); ekle(yuvarlakKutu(0.232, 0.062, 0.022, 0.014), siyah, a);
    this.aynaMat = new MeshStandardMaterial({ color: 0x050607, roughness: 0.12, metalness: 0.4, emissive: 0xffffff, emissiveMap: aynaDokusu(), emissiveIntensity: 0 }); this.aynaTemiz = this.aynaMat.emissiveMap; this.aynaYuz = aynaDokusu(true);
    ekle(new PlaneGeometry(0.214, 0.048), this.aynaMat, a, 0, 0, -0.0125).rotation.y = Math.PI; ekle(boru([[0.025, 1.189, 0.315], [0.018, 1.236, 0.34]], 0.0075), siyah, K);
  }

  #isiklar() {
    const f = (this.farIsigi = new SpotLight(0xffe9cb, 0, 95, 0.62, 0.75, 1.55));
    f.position.set(0, OLCU.farY + 0.03, OLCU.farZ + 0.16); f.target.position.set(0, -0.35, OLCU.farZ + 22);
    f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.camera.near = 0.25; f.shadow.camera.far = 95; f.shadow.bias = -0.0006; f.shadow.normalBias = 0.02; f.shadow.radius = 1.4;
    this.sasi.add(f, f.target);
    this.stopIsigi = new PointLight(0xff1a0a, 0, 11, 1.7); this.stopIsigi.position.set(0, 0.84, OLCU.stopZ - 0.42); this.sasi.add(this.stopIsigi);
    this.icIsik = new PointLight(0xffb98a, 0, 2.6, 1.6); this.icIsik.position.set(0.02, 0.955, 0.16); this.kabin.add(this.icIsik);
    for (const l of [f, this.stopIsigi, this.icIsik]) l.layers.enableAll();
  }

  /** Araba yalnızca el feneri yanarken gölge düşürür; farlar zaten önünde */
  golge(acik) { if (this.golgeAcik === acik) return; this.golgeAcik = acik; for (const o of this.golgeciler) o.castShadow = acik; }

  #sil(evre) {
    const a = silecekAcisi(evre), [p, u, x, n, M] = this.sv, c = OLCU.cam; n.set(0, c.ny, c.nz);
    for (const s of this.silecekler) { p.set(...camNokta(s.x, s.v, 0.012)); u.set(...camNokta(s.x - Math.cos(a) * SILECEK.dis, s.v + Math.sin(a) * SILECEK.dis, 0.004)).sub(p).normalize(); x.crossVectors(n, u).normalize(); M.makeBasis(x, this.sv[3].crossVectors(u, x), u).setPosition(p); s.g.matrix.copy(M); s.g.matrixWorldNeedsUpdate = true; n.set(0, c.ny, c.nz); }
  }

  /** d: Theatre.js nesnesinden gelen değerler + sürüş durumu */
  guncelle(d, t) {
    const { kapak = 0, kapi = 0, far = 0, stop = 0, fren = 0, icAydinlatma = 0, radyo = 0, dugme = 0, silecek = 0, hiz = 0, mesafe = 0, direksiyon = 0, yatis = 0, dalis = 0, zipla = 0, motor = 0 } = d;
    const titre = motor * 0.0011 * Math.sin(t * 74) + hiz * 0.00022 * Math.sin(mesafe * 5.3) + hiz * 0.00016 * Math.sin(mesafe * 11.7 + 1);
    this.sasi.position.y = -0.018 + titre + Math.sin(mesafe * 0.61) * 0.006 * clamp(hiz / 10);
    this.sasi.rotation.set(dalis + Math.sin(mesafe * 0.43) * 0.003 * clamp(hiz / 10), 0, yatis + Math.sin(mesafe * 0.77 + 2) * 0.004 * clamp(hiz / 10));
    this.kapak.rotation.x = kapak * 1.28 + zipla * 0.055;
    this.kapi.rotation.y = -kapi * 1.05;
    for (const w of this.tekerler) { w.don.rotation.x = (w.sx * mesafe) / OLCU.tekerR; if (w.on) w.yon.rotation.y = direksiyon * 0.09; }
    this.direksiyon.rotation.z = -direksiyon * 1.1 + Math.sin(mesafe * 0.31) * 0.018 * clamp(hiz / 10);
    this.farMat.emissiveIntensity = far * 9; this.gunduzMat.emissiveIntensity = far * 2.6; this.farIsigi.intensity = far * 1050;
    const s = Math.max(stop * 0.42, fren);
    this.stopMat.emissiveIntensity = s * 5.2; this.stopIsigi.intensity = s * 3;
    this.plakaMat.emissiveIntensity = stop * 0.085;
    this.icIsik.intensity = icAydinlatma * 0.85 + radyo * 0.045;
    this.radyoMat.emissiveIntensity = radyo * 0.95; this.gostergeMat.emissiveIntensity = radyo * 0.62;
    this.radyoIbre.visible = this.hizIbre.visible = this.yakitIbre.visible = radyo > 0.02;
    this.aynaMat.emissiveIntensity = s * (d.aynadaki > 0.5 ? 1.7 : 1.1); this.aynaMat.emissiveMap = d.aynadaki > 0.5 ? this.aynaYuz : this.aynaTemiz;
    this.dugmeler[0].rotation.z = -dugme * 2.6;
    this.hizIbre.rotation.z = lerp(-0.75, -2.25, clamp((hiz * 3.6) / 240)) * Math.PI + Math.sin(t * 9) * 0.004;
    this.#sil(silecek);
  }
}

/** Silecekler: açı aralığı (radyan), dönme noktaları (x,v) ve sildiği halkanın iç, dış yarıçapı */
export const SILECEK = { min: 0.07, max: 1.72, kol: [[0.56, 0.005], [-0.07, 0.005]], ic: 0.13, dis: 0.66 };
/** evre 0..1 tam gidiş dönüş */
export const silecekAcisi = (evre) => lerp(SILECEK.min, SILECEK.max, 0.5 - 0.5 * Math.cos(evre * TAU));
