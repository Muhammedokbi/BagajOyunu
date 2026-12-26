// Bütün sahneyi kurar ve Theatre.js'ten gelen değerleri uygular.
// Kural: ekrandaki her şey yalnızca sekans zamanının fonksiyonu. Geri sarınca film birebir geri gelir.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, SpotLight, Color, Vector3, Matrix4, Quaternion,
  PMREMGenerator, Mesh, SphereGeometry, ShaderMaterial, BackSide, PCFShadowMap, BasicShadowMap, NoToneMapping, LinearSRGBColorSpace, CanvasTexture, Object3D,
} from 'three';
import { ortak, KATMAN } from '../efekt/ortak.js';
import { BoruHatti, KALITE } from '../efekt/boruhatti.js';
import { Yagmur, Buhar, Parilti } from '../efekt/yagmur.js';
import { Gokyuzu } from '../efekt/gokyuzu.js';
import { Araba } from './araba.js';
import { zeminKur } from './zemin.js';
import { ormanKur } from './orman.js';
import { dunyaya, yukseklik, zeminY, SAHNE } from './yol.js';
import { cukurKur, izleriKur, bagajEsyasi } from './cukur.js';
import { Oyuncular } from './oyuncular.js';
import { OnCam } from '../efekt/onCam.js';
import { VARSAYILAN } from '../film/varsayilan.js';
import { CEKIM } from '../film/zaman.js';
import { filmAdi } from './ad.js';
import { clamp, lerp, DEG, gurultu3, TAU } from '../yardimci/matematik.js';

const nefes = () => new Promise((r) => setTimeout(r, 0));
const KESMELER = Object.values(CEKIM).map((c) => c.bas);

/** Farın yere düşen deseni: iki lob, üstte kesim */
function farCerezi() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter';
  const leke = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.35, `rgba(255,255,255,${a * 0.55})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  leke(112, 124, 58, 30, 0.8); leke(146, 121, 58, 30, 0.8); leke(128, 142, 126, 62, 0.5); leke(128, 118, 122, 96, 0.17);
  return new CanvasTexture(c);
}
function fenerCerezi() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const q = g.createRadialGradient(128, 128, 0, 128, 128, 126);
  for (const [d, v] of [[0, 1], [0.16, 0.98], [0.3, 0.7], [0.42, 0.52], [0.5, 0.6], [0.56, 0.42], [0.72, 0.24], [0.86, 0.13], [0.95, 0.05], [1, 0]]) q.addColorStop(d, `rgb(${v * 255},${v * 255},${v * 255})`);
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.09; g.fillStyle = '#000'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(128 + Math.cos(i * 2.4) * i * 4, 128 + Math.sin(i * 2.4) * i * 4, 22, 13, i, 0, TAU); g.fill(); }
  return new CanvasTexture(c);
}

export class Dunya {
  constructor(tuval, { kalite = 'yuksek' } = {}) {
    const r = (this.r = new WebGLRenderer({ canvas: tuval, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false }));
    r.toneMapping = NoToneMapping; r.outputColorSpace = LinearSRGBColorSpace; r.shadowMap.enabled = true; r.info.autoReset = false;
    r.setPixelRatio(1);
    this.sahne = new Scene(); this.kam = new PerspectiveCamera(38, 2.39, 0.05, 420); this.kaliteAd = kalite;
    this.hat = new BoruHatti(r, this.sahne, this.kam);
    this.olcekEk = 1; this.v = { a: new Vector3(), b: new Vector3(), c: new Vector3() }; this.m = new Matrix4(); this.q = new Quaternion();
  }

  async kur(ilerle = () => {}) {
    const { sahne, r } = this; const k = KALITE[this.kaliteAd];
    r.shadowMap.type = this.kaliteAd === 'dusuk' ? BasicShadowMap : PCFShadowMap;
    ilerle(0.05, 'yol'); await nefes();
    const z = (this.zemin = zeminKur(r)); sahne.add(z.kok); ilerle(0.25, 'orman'); await nefes();
    this.orman = ormanKur(r, { yogunluk: { dusuk: 0.72, orta: 0.86 }[this.kaliteAd] ?? 1 }); sahne.add(this.orman.kok); ilerle(0.5, 'araba'); await nefes();
    this.araba = new Araba({ cozunurluk: { dusuk: 0.029, orta: 0.025 }[this.kaliteAd] ?? 0.021 }); sahne.add(this.araba.kok); ilerle(0.66, 'oyuncular'); await nefes();
    sahne.add(cukurKur(z.zeminDoku), izleriKur()); this.esya = bagajEsyasi(); this.araba.sasi.add(this.esya);
    this.oyuncular = new Oyuncular(sahne, this.araba); this.ad = filmAdi(); this.araba.kok.add(this.ad); ilerle(0.8, 'hava'); await nefes();

    this.gok = new Gokyuzu(); sahne.add(this.gok.ag, this.gok.bolt);
    this.kurulanYagmur = k.yagmur; this.yagmurKat = 1; this.yagmur = new Yagmur(Math.round(15000 * k.yagmur)); sahne.add(this.yagmur.cizgi, this.yagmur.sicra);
    this.yagmur.u.uArabaTers.value = new Matrix4();
    this.buhar = new Buhar(); this.buhar.u.uYakinUzak.value = this.hat.yakinUzak; sahne.add(this.buhar.ag);
    this.onCam = new OnCam(); this.araba.sasi.add(this.onCam.mesh); this.hat.onCam = this.onCam;
    this.parilti = new Parilti(5); sahne.add(this.parilti.ag);

    this.yari = new HemisphereLight(0x8fa6c8, 0x1a1510, 0.12); this.yon = new DirectionalLight(0xbdd0ff, 0); this.yon.position.set(-40, 62, -26);
    this.ay = new DirectionalLight(0x8fb0e0, 0.05); this.ay.position.set(30, 50, -40);
    const f = (this.fener = new SpotLight(0xfff0d2, 0, 60, 0.36, 0.55, 1.7)); f.castShadow = true; f.shadow.mapSize.set(k.golge, k.golge); f.shadow.camera.near = 0.12; f.shadow.camera.far = 60; f.shadow.bias = -0.0009; f.shadow.normalBias = 0.012; f.shadow.radius = 1.6; f.map = fenerCerezi();
    this.araba.farIsigi.map = farCerezi(); this.araba.farIsigi.shadow.mapSize.set(k.golge, k.golge);
    for (const l of [this.yari, this.yon, this.ay, f]) l.layers.enableAll();
    sahne.add(this.yari, this.yon, this.yon.target, this.ay, this.ay.target, f, f.target);
    this.#ortamHaritasi(); ilerle(0.9, 'ışık'); await nefes();
  }

  #ortamHaritasi() { // boya ve kromda gecenin yansıması
    const s = new Scene(); const m = new Mesh(new SphereGeometry(10, 48, 24), new ShaderMaterial({ side: BackSide, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 v; float h(float n){return fract(sin(n)*43758.5);} void main(){ vec3 d=normalize(v); float a=atan(d.x,d.z)*9.; float i=floor(a),f=fract(a); float t=mix(h(i),h(i+1.),f*f*(3.-2.*f))*.16+.05+.03*sin(a*7.);
        vec3 g=mix(vec3(.052,.066,.090),vec3(.018,.025,.042),smoothstep(.0,.8,d.y)); g=mix(vec3(.006,.007,.008),g,smoothstep(t-.03,t+.05,d.y)); if(d.y<0.) g=vec3(.004); gl_FragColor=vec4(g,1.); }` }));
    s.add(m); const p = new PMREMGenerator(this.r); this.sahne.environment = p.fromScene(s, 0.02).texture; p.dispose();
  }

  /** Çözünürlük piksel bütçesinden gelir: küçük kadraj keskin, büyük kadraj akıcı kalır. sabit: olcekEk aynen uygulanır */
  boyutla(w, h, dpr = 1, sabit = false) {
    const k = KALITE[this.kaliteAd], o = sabit ? this.olcekEk : Math.min(dpr, Math.sqrt(k.piksel / (w * h))) * this.olcekEk;
    const W = Math.round(w * o), H = Math.round(h * o); this.r.setSize(W, H, false); this.hat.kur(W, H, k);
    this.kam.aspect = w / h; this.en = w / h;
  }

  /** Çalışırken kalite değiştirme: gölge haritaları ve yağmur sayısı da uyarlanır */
  kalite(ad) {
    if (ad === this.kaliteAd) return; this.kaliteAd = ad; const k = KALITE[ad];
    for (const l of [this.araba.farIsigi, this.fener]) { l.shadow.mapSize.set(k.golge, k.golge); l.shadow.map?.dispose(); l.shadow.map = null; }
    this.yagmurKat = k.yagmur / this.kurulanYagmur;
  }
  /** Stop lambalarının ekrandaki yeri (yükleme ekranıyla eşleştirmek için) */
  stopEkranda() {
    const d = this.r.domElement.getBoundingClientRect(); return this.araba.stopYeri.map((o) => { const p = new Vector3().setFromMatrixPosition(o.matrixWorld).project(this.kam); return { x: d.left + (p.x * 0.5 + 0.5) * d.width, y: d.top + (0.5 - p.y * 0.5) * d.height }; });
  }

  // --- çerçeveler: kameranın hangi koordinat sisteminde konuştuğu ---
  cerceve(ad, x, y, z, hedef) {
    if (ad === 'araba') return hedef.set(x, y, z).applyMatrix4(this.araba.kok.matrixWorld);
    if (ad === 'kabin') return hedef.set(x, y, z).applyMatrix4(this.araba.sasi.matrixWorld);
    if (ad === 'yol') { const p = dunyaya(this.yolS + z, x); return hedef.set(p.x, y, p.z); }
    if (ad === 'yer') { const p = dunyaya(z, x); return hedef.set(p.x, y, p.z); } // yolun üstünde sabit nokta: x sağa, z metre taşı
    return hedef.set(x, y, z);
  }

  /** d: { kamera, araba, hava, fener, renk } ; t: sekans saniyesi ; dt: son kareden bu yana */
  uygula(d, t, dt = 0) {
    const { araba, hat, v } = this; const once = this.t ?? t; this.kesme = KESMELER.some((b) => (once < b) !== (t < b)); this.t = t; // kesmede bulanıklık önceki çekime taşmasın
    ortak.uZaman.value = t; const A = d.araba, H = d.hava, F = d.fener, R = d.renk, K = d.kamera;
    // araba
    this.yolS = A.yol; const p = dunyaya(A.yol, A.serit); araba.kok.position.set(p.x, 0, p.z); araba.kok.rotation.y = p.a + A.yon;
    const titrek = A.farTitreme > 0 ? (gurultu3(t * 23, 1, 2) > lerp(-1, 0.25, A.farTitreme) ? 1 : 0.06 + 0.25 * Math.abs(gurultu3(t * 61, 4, 1))) : 1;
    const far = A.far * titrek;
    araba.guncelle({ ...A, far, mesafe: A.yol }, t); araba.kok.updateMatrixWorld(true);
    ortak.uFarPoz.value[0].setFromMatrixPosition(araba.farYeri[0].matrixWorld); ortak.uFarPoz.value[1].setFromMatrixPosition(araba.farYeri[1].matrixWorld);
    ortak.uFarYon.value.set(0, -0.045, 1).normalize().transformDirection(araba.sasi.matrixWorld);
    ortak.uFarRenk.value.setRGB(1.0, 0.83, 0.60).multiplyScalar(far * H.huzme * 26);
    const stop = Math.max(A.stop * 0.42, A.fren);
    ortak.uStopPoz.value.set(0, 0.672, -2.16).applyMatrix4(araba.sasi.matrixWorld); ortak.uStopSag.value.set(0.585, 0, 0).transformDirection(araba.sasi.matrixWorld).multiplyScalar(0.585);
    ortak.uStopRenk.value.setRGB(1, 0.055, 0.02).multiplyScalar(stop * 0.62);

    // kamera
    const c = this.kam; c.near = K.yakin || 0.06; this.cerceve(K.cerceve, K.x, K.y, K.z, v.a); this.cerceve(K.hedefCerceve || K.cerceve, K.hx, K.hy, K.hz, v.b);
    const s = K.sarsinti * (this.sakin ? 0.3 : 1); if (s > 0) { const f = 0.9; v.a.x += gurultu3(t * f, 3, 1) * 0.05 * s; v.a.y += gurultu3(t * f * 1.2, 7, 1) * 0.045 * s; v.a.z += gurultu3(t * f, 11, 1) * 0.05 * s; const u = v.a.distanceTo(v.b); v.b.x += (gurultu3(t * 1.1, 21, 1) * 0.016 + gurultu3(t * 3.7, 5, 1) * 0.005) * s * u; v.b.y += (gurultu3(t * 1.2, 31, 1) * 0.014 + gurultu3(t * 4.1, 8, 1) * 0.005) * s * u; v.b.z += gurultu3(t * 1.1, 41, 1) * 0.016 * s * u; }
    c.position.copy(v.a); c.up.set(0, 1, 0); if (K.cerceve === 'kabin') c.up.transformDirection(araba.sasi.matrixWorld);
    c.lookAt(v.b); c.rotateZ((K.egim + (s ? gurultu3(t * 0.8, 51, 1) * 0.9 * s : 0)) * DEG);
    // kadraj 2.39:1 için kuruldu; dar ekranda dikey açı genişler
    const tan = Math.tan((K.fov * DEG) / 2) * Math.pow(clamp(2.39 / this.en, 1, 3), 0.52); c.fov = (Math.atan(tan) * 2) / DEG; c.updateProjectionMatrix(); c.updateMatrixWorld();
    hat.odak.mesafe = K.odak; hat.odak.diyafram = K.diyafram; hat.arabaMat.copy(araba.kok.matrixWorld); hat.hareketGucu = K.hareket ?? 1;

    this.orman.eleme(c.position, K.menzil || 66);
    // yol görünmüyorsa yansımayı, araba durduysa far gölgesini yeniden çizme
    this.yansimaGerek = K.menzil > 5 && !(K.cerceve === 'dunya' && K.x < -15);
    const imza = `${A.yol.toFixed(3)}|${A.yon.toFixed(3)}|${A.serit}|${K.cerceve}`, fg = araba.farIsigi.shadow; fg.autoUpdate = false; if (imza !== this.farImza || !fg.map || Math.abs(t - (this.farT ?? -9)) > 1.5) { fg.needsUpdate = far > 0.01; this.farImza = imza; this.farT = t; }

    // hava
    const sim = H.simsek * (this.flasAz ? 0.45 : 1);
    ortak.uYagmur.value = 1; hat.sis.yogunluk = H.sis; hat.sis.tavan = H.sisTavan; hat.sis.kalin = H.sisKalin; const or = H.ortam;
    hat.sis.ortam.setRGB(0.020 * or, 0.028 * or, 0.040 * or); hat.sis.ufuk.setRGB(0.012 * or, 0.018 * or, 0.029 * or); hat.sis.simsek.setRGB(0.42 * sim, 0.52 * sim, 0.72 * sim);
    hat.sis.zeminY = 0; this.yari.intensity = 0.10 * or + sim * 0.28; this.ay.intensity = 0.055 * or; this.yon.intensity = sim * 1.5; this.sahne.environmentIntensity = 0.55 * or + sim * 3;
    this.gok.u.uSimsek.value = sim; this.gok.u.uAlt.value.setRGB(0.013 * or, 0.018 * or, 0.027 * or); this.gok.u.uUst.value.setRGB(0.007 * or, 0.010 * or, 0.017 * or);
    this.gok.bolt.visible = H.yildirim > 0.01; this.gok.bolt.material.uniforms.uGuc.value = H.yildirim * (this.flasAz ? 0.5 : 1);
    ortak.uRuzgar.value.set(0.5 * H.ruzgar, 0, 0.35 * H.ruzgar, H.ruzgar);

    this.oyuncular.guncelle(d, t, F); this.esya.visible = A.kapak > 0.01 || K.cerceve === 'kabin';

    // film adı: dar ekranda kadraja sığacak kadar küçülür
    const ad = this.ad, dA = d.ad; ad.visible = dA.acik > 0.5; if (ad.visible) { const gor = 2 * Math.tan((c.fov * DEG) / 2) * this.en * (dA.uzaklik - K.z), w = Math.min(dA.en, gor * 0.84); ad.scale.set(w / 2, w / 2, 1); ad.position.set(0, dA.yukseklik, dA.uzaklik); ad.rotation.y = Math.PI; ad.userData.mat.emissiveIntensity = dA.isik; }

    // fener
    const f = this.fener; let acik = F.guc; if (F.titreme > 0) acik *= gurultu3(t * 19, 9, 2) > lerp(-1, 0.4, F.titreme) ? 1 : 0.04;
    if (F.mod === 'kamera') { v.a.set(F.x, F.y, F.z).applyMatrix4(c.matrixWorld); v.b.set(F.hx, F.hy, F.hz); } else if (F.mod === 'el' && this.oyuncular.fenerElde) { v.a.copy(this.oyuncular.fenerKok); this.cerceve(F.cerceve || 'dunya', F.hx, F.hy, F.hz, v.b); v.b.x += gurultu3(t * 1.3, 61, 1) * 0.12; v.b.y += gurultu3(t * 1.6, 71, 1) * 0.1; } else { this.cerceve(F.cerceve || 'dunya', F.x, F.y, F.z, v.a); this.cerceve(F.cerceve || 'dunya', F.hx, F.hy, F.hz, v.b); }
    const fn = this.oyuncular.fenerNesne; fn.position.copy(v.a); fn.lookAt(v.b); if (F.mod === 'el') v.a.addScaledVector(v.c.subVectors(v.b, v.a).normalize(), 0.11);
    f.position.copy(v.a); f.target.position.copy(v.b); f.updateMatrixWorld(); f.target.updateMatrixWorld(); f.intensity = acik * 210;
    ortak.uFenerPoz.value.copy(v.a); ortak.uFenerYon.value.subVectors(v.b, v.a).normalize(); ortak.uFenerRenk.value.setRGB(1, 0.92, 0.78).multiplyScalar(acik * H.huzme * 15);
    this.fenerAcik = acik > 0.0008; f.shadow.autoUpdate = this.fenerAcik; araba.golge(this.fenerAcik); hat.fenerBas = F.mod === 'kamera' ? 1 : 0;

    // yağmur ve buhar
    const y = this.yagmur; y.yogunluk(Math.min(1, this.yagmurKat), H.yagmur); y.u.uArabaTers.value.copy(araba.sasi.matrixWorld).invert(); const hz = this.v.c.set(Math.sin(p.a + A.yon), 0, Math.cos(p.a + A.yon)).multiplyScalar(A.hiz);
    y.u.uKamHiz.value.copy(K.cerceve === 'dunya' || K.cerceve === 'yer' ? this.v.b.set(0, 0, 0) : hz); y.u.uHiz.value.set(0.9 * H.ruzgar + 0.3, -10.5, 0.5 * H.ruzgar); y.u.uOrtamR.value.copy(hat.sis.ortam); y.u.uSimsekR.value.copy(hat.sis.simsek); y.u.uMerkez.value.set(c.position.x, 0, c.position.z).addScaledVector(this.v.b.set(0, 0, -1).transformDirection(c.matrixWorld), 5.5);
    const b = this.buhar.u; b.uKaynak.value[0].set(0.66, 0.04, -1.42).applyMatrix4(araba.kok.matrixWorld); b.uKaynak.value[1].set(-0.66, 0.04, -1.42).applyMatrix4(araba.kok.matrixWorld); b.uKaynak.value[2].setFromMatrixPosition(araba.egzoz.matrixWorld);
    b.uYon.value.set(Math.sin(p.a + A.yon), 0, Math.cos(p.a + A.yon)); b.uHiz.value = A.hiz; b.uSerpinti.value = clamp(A.hiz / 13) * H.yagmur; b.uEgzoz.value = A.motor * clamp(1 - A.hiz / 25); b.uOrtamR.value.copy(hat.sis.ortam);

    const oc = this.onCam; oc.mesh.visible = K.cerceve === 'kabin' && K.z < 0.75 && K.y > 0.95; araba.onCamDis.visible = !oc.mesh.visible; oc.u.uYagmur.value = H.yagmur; oc.u.uEvre.value = A.silecek; oc.u.uCalis.value = A.silecekAcik; oc.u.uHiz.value = A.hiz; oc.u.uIc.value = A.radyo;

    // parıltılar
    const g = this.parilti, fy = ortak.uFarYon.value; g.yaz(0, ortak.uFarPoz.value[0], fy, { r: 1, g: 0.84, b: 0.62 }, far * 1.7, 0.62, 5); g.yaz(1, ortak.uFarPoz.value[1], fy, { r: 1, g: 0.84, b: 0.62 }, far * 1.7, 0.62, 5);
    v.c.copy(fy).negate(); for (let i = 0; i < 2; i++) { v.b.setFromMatrixPosition(araba.stopYeri[i].matrixWorld); g.yaz(2 + i, v.b, v.c, { r: 1, g: 0.07, b: 0.03 }, stop * 0.85, 0.3, 1.5); }
    g.yaz(4, ortak.uFenerPoz.value, ortak.uFenerYon.value, { r: 1, g: 0.93, b: 0.8 }, F.mod === 'kamera' ? 0 : Math.min(2.2, acik * 9), 0.55, 4); g.bitir();

    // renk ve film
    const o = hat.film; o.poz = R.pozlama; o.bloom = R.bloom; o.cizgi = R.cizgi; o.kroma = R.kroma; o.vinyet = R.vinyet; o.gren = R.gren; o.doygun = R.doygunluk; o.kontrast = R.kontrast; o.karar = R.karartma; o.beyaz = R.beyaz * (this.flasAz ? 0.4 : 1); o.damla = R.damla; o.kan = R.kan; o.bukul = R.bukulme; o.titrek = R.titreklik;
  }

  ciz(dt = 0, hedef = null) {
    this.r.info.reset(); if (this.kesme) dt = 0;
    this.hat.ciz({ dt, yansima: this.yansimaGerek, far: this.araba.farIsigi, fener: this.fener, fenerVar: this.fenerAcik, son: hedef });
  }
}

export { SAHNE, yukseklik, zeminY, Color, Object3D, KATMAN, VARSAYILAN };
