// Sürüş bölümünün görüntüsü: ayrı bir sahne, oyunun çizim hattı ve arabasıyla. Kamera direksiyondaki muhafızın gözünde.
import { Scene, Group, HemisphereLight, DirectionalLight, Vector3, Matrix4, CanvasTexture, DataTexture, RedFormat, FloatType, NearestFilter, HalfFloatType, LinearFilter, SRGBColorSpace, WebGLRenderTarget, PerspectiveCamera, Mesh, PlaneGeometry, BoxGeometry, CylinderGeometry, MeshStandardMaterial, DoubleSide, Euler } from 'three';
import { Yol, YolAgi, SON } from './yol.js';
import { asfaltMalzemesi, zeminMalzemesi } from '../dunya/zemin.js';
import { direksiyonEli, Figur } from '../dunya/insan.js';
import { Yagmur, Parilti } from '../efekt/yagmur.js';
import { Gokyuzu } from '../efekt/gokyuzu.js';
import { OnCam } from '../efekt/onCam.js';
import { OLCU } from '../dunya/devriyeModel.js';
import { ortak, KATMAN } from '../efekt/ortak.js';
import { KALITE } from '../efekt/boruhatti.js';
import { clamp, lerp, gurultu3, smoothstep, rastgele, DEG } from '../yardimci/matematik.js';

export const HAVA = { sis: 0.0165, tavan: 9.5, kalin: 0.8, ortam: 5.4, yagmur: 1, poz: 2.2, doygun: 0.92, huzme: 0.75, ruzgar: 1 };
const DAR = '"Barlow Condensed","Arial Narrow",sans-serif', PAR = 12;

function farCerezi() { // iki lob, üstte kesim
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter';
  const leke = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.35, `rgba(255,255,255,${a * 0.55})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  leke(112, 124, 58, 30, 0.8); leke(146, 121, 58, 30, 0.8); leke(128, 142, 126, 62, 0.5); leke(128, 118, 122, 96, 0.17); return new CanvasTexture(c);
}
function tabelaDokusu(sol, sag, kanli) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384; const t = c.getContext('2d'), r = rastgele(kanli ? 9 : 4); t.fillStyle = '#103a7c'; t.fillRect(0, 0, 1024, 384); t.strokeStyle = '#d9dcdc'; t.lineWidth = 14; t.beginPath(); t.roundRect(20, 20, 984, 344, 34); t.stroke();
  t.fillStyle = '#dcdfdf'; t.font = `700 190px ${DAR}`; t.textBaseline = 'middle'; t.textAlign = 'left'; t.fillText(sol, 76, 204); t.textAlign = 'right'; t.fillText(sag, 946, 204);
  for (let i = 0; i < 700; i++) { const x = r() * 1024, y = Math.pow(r(), 0.6) * 384, b = 2 + r() * 9; t.fillStyle = `rgba(${60 + r() * 50},${32 + r() * 16},14,${0.1 + r() * 0.3})`; t.beginPath(); t.ellipse(x, y, b, b * (0.5 + r()), r() * 3, 0, 7); t.fill(); }
  if (kanli) { t.fillStyle = 'rgba(70,6,4,.9)'; t.save(); t.translate(520, 190); t.beginPath(); t.ellipse(0, 20, 52, 60, 0, 0, 7); t.fill(); for (const [a, l] of [[-0.55, 105], [-0.24, 132], [0.02, 138], [0.28, 124], [1.05, 90]]) { t.save(); t.rotate(a); t.beginPath(); t.ellipse(0, -l * 0.72, 13, l * 0.55, 0, 0, 7); t.fill(); t.restore(); } for (let i = 0; i < 7; i++) t.fillRect(-60 + i * 19 + r() * 8, 50, 4 + r() * 5, 60 + r() * 130); t.restore(); }
  const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; x.anisotropy = 6; return x;
}
function kimlikDokusu() { // göğüste değil torpidoda: oyuncunun kim olduğu hep göz önünde
  const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#ded7c2'; g.fillRect(0, 0, 640, 400); g.fillStyle = '#1f4a2c'; g.fillRect(0, 0, 640, 92); g.fillStyle = '#f0ead8'; g.font = `700 52px ${DAR}`; g.textBaseline = 'middle'; g.fillText('ORMAN MUHAFAZA', 28, 50);
  g.fillStyle = '#8d8672'; g.fillRect(28, 122, 176, 226); const q = g.createLinearGradient(0, 122, 0, 348); q.addColorStop(0, '#6f7a86'); q.addColorStop(1, '#4b535c'); g.fillStyle = q; g.fillRect(34, 128, 164, 214); g.fillStyle = '#2a2320'; g.beginPath(); g.ellipse(116, 196, 47, 56, 0, 0, 7); g.fill(); g.fillStyle = '#a77f62'; g.beginPath(); g.ellipse(116, 212, 38, 50, 0, 0, 7); g.fill(); g.fillStyle = '#26352a'; g.beginPath(); g.ellipse(116, 344, 88, 66, 0, Math.PI, 0); g.fill(); g.fillStyle = '#1d1512'; g.fillRect(80, 200, 28, 5); g.fillRect(124, 200, 28, 5); g.fillRect(92, 236, 48, 9);
  g.fillStyle = '#2b2820'; g.font = `700 62px ${DAR}`; g.fillText('YİĞİT', 236, 160); g.font = `500 40px ${DAR}`; g.fillText('Orman muhafızı', 236, 218); g.fillText('Karaçam bölgesi', 236, 268); g.fillText('Sicil 82-061', 236, 318); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}

export class SurusSahne {
  constructor(D) { this.D = D; this.t = 0; this.e = new Euler(0, 0, 0, 'YXZ'); this.a = new Vector3(); this.b = new Vector3(); this.c = new Vector3(); this.p = {}; this.icinde = false; }
  kur() {
    const D = this.D, S = (this.S = new Scene()), k = KALITE[D.kaliteAd], A = D.arazi; S.environment = D.sahne.environment; this.yol = new Yol(); this.ag = new YolAgi(this.yol, { asfalt: asfaltMalzemesi(A.asfaltDoku), zemin: zeminMalzemesi(A.zeminDoku), ...A.malzeme }, { dusuk: 0.62, orta: 0.8 }[D.kaliteAd] ?? 0.95); S.add(this.ag.kok);
    this.gok = new Gokyuzu(); S.add(this.gok.ag, this.gok.bolt); this.yagmur = new Yagmur(Math.round(9500 * k.yagmur)); S.add(this.yagmur.cizgi, this.yagmur.sicra); const bos = new DataTexture(new Float32Array(4), 2, 2, RedFormat, FloatType); bos.minFilter = bos.magFilter = NearestFilter; bos.needsUpdate = true; this.yagmur.u.tArazi.value = bos; this.yagmur.u.uArazi.value.set(-5e5, -5e5, 1e6, 1); this.yagmur.u.uArabaTers.value = new Matrix4(); this.yagmur.u.uKasa.value.set(0.98, 2.5, -0.26, 1.03); this.yagmur.u.uTavan.value.set(-0.6, 1.15, 1.44);
    this.parilti = new Parilti(PAR); S.add(this.parilti.ag); this.yari = new HemisphereLight(0x8fa6c8, 0x1a1510, 0.4); this.ay = new DirectionalLight(0x8fb0e0, 0.05); this.ay.position.set(30, 50, -40); this.yon = new DirectionalLight(0xbdd0ff, 0); this.yon.position.set(-40, 62, -26); for (const l of [this.yari, this.ay, this.yon]) l.layers.enableAll(); S.add(this.yari, this.ay, this.ay.target, this.yon, this.yon.target);
    // arabaya takılanlar: camdaki yağmur, eller, kimlik, ayna görüntüsü
    this.onCam = new OnCam(); this.eller = new Group(); this.eller.add(direksiyonEli(0.5, 1), direksiyonEli(Math.PI - 0.36, -1)); this.kimlik = new Mesh(new PlaneGeometry(0.115, 0.072), new MeshStandardMaterial({ map: kimlikDokusu(), color: 0x9a9a9a, roughness: 0.6, emissive: 0xffffff, emissiveMap: kimlikDokusu(), emissiveIntensity: 0.05 })); this.kimlik.position.set(0.0, 0.986, 0.605); this.kimlik.rotation.set(-0.62, Math.PI - 0.12, 0, 'YXZ');
    this.kadir = new Figur('adam', 'kadir'); this.kadir.ag.castShadow = false; this.kadir.kok.visible = false; S.add(this.kadir.kok); this.kv = new Vector3();
    this.farCerez = farCerezi(); const w = { dusuk: 0, orta: 288, yuksek: 416 }[D.kaliteAd] ?? 288; this.aynaRT = new WebGLRenderTarget(w || 160, Math.round((w || 160) * 0.3), { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter }); this.aynaRT.texture.repeat.x = -1; this.aynaRT.texture.offset.x = 1; this.aynaRT.texture.wrapS = 1000; this.aynaKam = new PerspectiveCamera(11, 3.33, 0.25, 90);
    // yol eşyası
    const dik = new MeshStandardMaterial({ color: 0x6d6b65, roughness: 0.6 }), L = (m) => { const g = new Group(), l = new Mesh(new PlaneGeometry(2.0, 0.75), new MeshStandardMaterial({ map: m, color: 0x4a4a4a, roughness: 0.6, side: DoubleSide })); l.position.y = 2.05; l.castShadow = true; g.add(l); for (const x of [-0.6, 0.6]) { const d = new Mesh(new CylinderGeometry(0.035, 0.035, 2.6, 8), dik); d.position.set(x, 1.1, -0.05); d.castShadow = true; g.add(d); } g.children.forEach((o) => o.layers.enable(KATMAN.YANSIMA)); g.visible = false; S.add(g); return g; };
    this.tabela = [L(tabelaDokusu('Karaçam', '3')), L(tabelaDokusu('Karaçam', '3', true))]; this.tomruk = Array.from({ length: 3 }, () => { const g = new Group(), b = new Mesh(new CylinderGeometry(0.24, 0.33, 6.4, 14).rotateZ(Math.PI / 2), D.M.kutuk || A.malzeme.govde); b.castShadow = b.receiveShadow = true; g.add(b); for (const x of [-2.1, -0.7, 0.9, 2.3]) { const d = new Mesh(new CylinderGeometry(0.03, 0.06, 1.0 + Math.abs(x) * 0.2, 6), D.M.kutuk || A.malzeme.govde); d.position.set(x, 0.42, x > 0 ? 0.22 : -0.22); d.rotation.set(x > 0 ? 0.7 : -0.6, 0, x * 0.2); d.castShadow = true; g.add(d); } g.visible = false; S.add(g); return g; });
  }
  /** Arabayı ve O'nu bu sahneye alır */
  gir(canavar) {
    if (this.icinde) return; this.icinde = true; const D = this.D, A = D.devriye, k = KALITE[D.kaliteAd]; this.eski = { poz: A.kok.position.clone(), yon: A.kok.rotation.y, arabaTers: null }; this.S.add(A.kok); A.sasi.add(A.farIsigi, A.farIsigi.target, A.stopIsigi, this.onCam.mesh); A.kabin.add(A.icIsik, this.kimlik); A.direksiyon.add(this.eller); A.farIsigi.map = this.farCerez; A.farIsigi.shadow.mapSize.set(k.golge, k.golge); for (const l of [A.farIsigi, A.stopIsigi, A.icIsik]) l.layers.enableAll(); this.F = canavar.fig; this.S.add(this.F.kok); D.hat.onCam = this.onCam; D.hat.sahne = this.S;
  }
  cik() { if (!this.icinde) return; this.icinde = false; const D = this.D, A = D.devriye; A.sasi.remove(A.farIsigi, A.farIsigi.target, A.stopIsigi, this.onCam.mesh); A.kabin.remove(A.icIsik, this.kimlik); A.direksiyon.remove(this.eller); A.kok.position.copy(this.eski.poz); A.kok.rotation.set(0, this.eski.yon, 0); D.sahne.add(A.kok); D.sahne.add(this.F.kok); this.F.kok.visible = false; A.onCamDis.visible = true; D.hat.onCam = null; D.hat.sahne = D.sahne; A.guncelle({}, 0); A.kok.updateMatrixWorld(true); }

  /** Kadir: yan koltukta, elleri dizinde, hiç kıpırdamadan önüne bakar */
  kadirPoz(var_) {
    const F = this.kadir, A = this.D.devriye; F.kok.visible = var_; if (!var_) return; F.sifirla(); F.kok.position.copy(this.kv.set(-0.335, -0.485, -0.13).applyMatrix4(A.kabin.matrixWorld)); F.kok.rotation.set(0, A.kok.rotation.y, 0); F.don('kalca', -0.12, 0, 0); F.don('bel', 0.04, 0, 0); F.don('gogus', 0.1, 0, 0.02); F.don('boyun', 0.06, -0.05, -0.05); F.don('bas', 0.1, -0.06, -0.09);
    for (const [y, i] of [['S', 1], ['R', -1]]) { F.don('bacak' + y, -1.34, i * 0.1, 0); F.don('diz' + y, 1.3, 0, 0); F.uzan(y, i * 0.1, 0.99, 0.31, [i * 0.8, -0.5, -0.5], 1); } F.kok.updateMatrixWorld(true);
  }

  /** v: Surus durumu */
  guncelle(v, t, dt) {
    const D = this.D, { hat, devriye: A, kam: c } = D, { a, b } = this, H = HAVA; this.t = t; ortak.uZaman.value = t; this.ag.guncelle(v.s);
    const p = this.yol.nokta(v.s, v.d, this.p), y = p.a + v.psi; A.kok.position.set(p.x, 0, p.z); A.kok.rotation.set(0, y, 0); const tit = v.farTitre > 0 ? (gurultu3(t * 23, 1, 2) > lerp(-1, 0.3, v.farTitre) ? 1 : 0.05 + 0.25 * Math.abs(gurultu3(t * 61, 4, 1))) : 1, far = v.far * tit, stop = Math.max(v.far * 0.5, v.fren);
    A.guncelle({ kapak: 0, kapi: 0, far, stop: v.far * 0.6, fren: v.fren, icAydinlatma: 0.11 + v.ic, radyo: v.gosterge, silecek: v.silecek, hiz: v.v, mesafe: v.s, direksiyon: -v.yon * 1.3, yatis: v.yatis, dalis: v.dalis, motor: v.motor }, t); { const r = A.direksiyon.rotation.z; this.eller.rotation.z = clamp(r, -0.36, 0.36) - r; } A.farIsigi.intensity = far * (v.uzun ? 5200 : 3300) * (v.uyum ?? 1); this.aynaMat(v); A.kok.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) ortak.uFarPoz.value[i].setFromMatrixPosition(A.farYeri[i].matrixWorld); ortak.uFarYon.value.set(0, v.uzun ? -0.01 : -0.045, 1).normalize().transformDirection(A.sasi.matrixWorld); ortak.uFarRenk.value.setRGB(1.0, 0.83, 0.60).multiplyScalar(far * H.huzme * (v.uzun ? 24 : 17));
    ortak.uStopPoz.value.set(0, OLCU.stopY, OLCU.stopZ - 0.05).applyMatrix4(A.sasi.matrixWorld); ortak.uStopSag.value.set(1, 0, 0).transformDirection(A.sasi.matrixWorld).multiplyScalar(OLCU.stopX); ortak.uStopRenk.value.setRGB(1, 0.055, 0.02).multiplyScalar(Math.max(stop * 0.42, v.fren) * 0.62);
    // göz
    c.position.set(0.34 + v.goz.x, 1.142 + v.goz.y, -0.09 + v.goz.z).applyMatrix4(A.kabin.matrixWorld); A.sasi.getWorldQuaternion(c.quaternion); D.q.setFromEuler(this.e.set(v.bak.y - 0.075, Math.PI - 0.085 + v.bak.x, v.goz.r || 0)); c.quaternion.multiply(D.q); c.near = 0.05; const en = D.en || 1.78, tan = Math.tan((v.fov * DEG) / 2) * (en < 1.2 ? Math.min(1.35, Math.pow(1.2 / en, 0.6)) : 1); c.fov = (Math.atan(tan) * 2) / DEG; c.updateProjectionMatrix(); c.updateMatrixWorld();
    // hava
    const sim = v.simsek * (D.flasAz ? 0.4 : 1), or = H.ortam * D.parlaklik * (v.karanlik ?? 1); hat.sis.yogunluk = H.sis * (v.sis || 1); hat.sis.tavan = H.tavan; hat.sis.kalin = H.kalin; hat.sis.zeminY = 0; hat.sis.ortam.setRGB(0.020 * or, 0.028 * or, 0.040 * or); hat.sis.ufuk.setRGB(0.012 * or, 0.018 * or, 0.029 * or); hat.sis.simsek.setRGB(0.42 * sim, 0.52 * sim, 0.72 * sim); this.yari.intensity = 0.10 * or + sim * 0.28; this.ay.intensity = 0.055 * or; this.yon.intensity = sim * 1.5; this.yon.position.set(c.position.x - 40, 62, c.position.z - 26); this.yon.target.position.copy(c.position); this.ay.position.set(c.position.x + 30, 50, c.position.z - 40); this.ay.target.position.copy(c.position); this.S.environmentIntensity = 0.55 * or + sim * 3;
    const G = this.gok.u; G.uSimsek.value = sim; G.uAlt.value.setRGB(0.013 * or, 0.018 * or, 0.027 * or); G.uUst.value.setRGB(0.007 * or, 0.010 * or, 0.017 * or); this.gok.ag.position.copy(c.position).setY(0); this.gok.bolt.visible = v.simsek > 0.5; this.gok.bolt.material.uniforms.uGuc.value = v.simsek * (D.flasAz ? 0.4 : 1); this.gok.bolt.position.set(c.position.x, 0, c.position.z); this.gok.bolt.rotation.y = y + Math.PI; ortak.uRuzgar.value.set(0.5, 0, 0.35, 1); ortak.uFenerRenk.value.setRGB(0, 0, 0); for (let i = 0; i < 3; i++) { const n = v.nokta?.[i]; if (n) { ortak.uNoktaPoz.value[i].copy(n.p); ortak.uNoktaRenk.value[i].setRGB(...n.r); } else { ortak.uNoktaRenk.value[i].setRGB(0, 0, 0); ortak.uNoktaPoz.value[i].set(0, -99, 0); } } for (let i = 0; i < 2; i++) ortak.uKuruBoy.value[i].set(0, 0, 0);
    const Y = this.yagmur; Y.yogunluk(Math.min(1, D.yagmurKat), v.yagmur); Y.u.uArabaTers.value.copy(A.sasi.matrixWorld).invert(); Y.u.uKamHiz.value.set(Math.sin(y) * v.v, 0, Math.cos(y) * v.v); Y.u.uHiz.value.set(1.2, -10.5, 0.5); Y.u.uOrtamR.value.copy(hat.sis.ortam); Y.u.uSimsekR.value.copy(hat.sis.simsek); Y.u.uZeminY.value = 0; Y.u.uMerkez.value.set(c.position.x, 0, c.position.z).addScaledVector(b.set(Math.sin(y), 0, Math.cos(y)), 6);
    const o = this.onCam; o.mesh.visible = true; A.onCamDis.visible = false; o.u.uYagmur.value = v.yagmur; o.u.uEvre.value = v.silecek; o.u.uCalis.value = v.silecekAcik; o.u.uHiz.value = v.v; o.u.uIc.value = v.gosterge;
    const g = this.parilti, fy = ortak.uFarYon.value; g.yaz(0, ortak.uFarPoz.value[0], fy, { r: 1, g: 0.84, b: 0.62 }, 0, 0); let n = 1; for (const q of v.isilti || []) if (n < PAR) g.yaz(n++, q.p, a.subVectors(c.position, q.p).normalize(), q.r, q.g, q.b, 0); for (; n < PAR; n++) g.yaz(n, a, fy, { r: 0, g: 0, b: 0 }, 0, 0); g.bitir();
    this.yon.shadow.autoUpdate = false; A.farIsigi.shadow.autoUpdate = true;
    const f = hat.film, ge = v.gerilim; f.poz = H.poz * (1 - ge * 0.05); f.bloom = 1; f.cizgi = 0.35; f.kroma = 0.0022 + ge * 0.006; f.vinyet = 0.8 + ge * 0.2; f.gren = 0.045 + ge * 0.06; f.doygun = H.doygun * (1 - ge * 0.25); f.kontrast = 0.3 + ge * 0.12; f.karar = v.karart; f.beyaz = v.beyaz * (D.flasAz ? 0.4 : 1); f.damla = 0; f.kan = v.kan || 0; f.bukul = 0.02 + ge * 0.03; f.titrek = 0.03 + ge * 0.12; hat.odak.mesafe = 9; hat.odak.diyafram = 0; hat.hareketGucu = D.bulanik * 0.8; hat.arabaMat.copy(A.kok.matrixWorld);
  }
  /** Dikiz aynası: gerçekten arkayı gösterir */
  aynaMat(v) { const m = this.D.devriye.aynaMat; m.emissiveMap = this.aynaRT.texture; m.emissiveIntensity = 1.35; this.aynaCiz = v.ayna; }
  ciz(dt) {
    const D = this.D, r = D.r, A = D.devriye; r.info.reset(); this.kare = (this.kare || 0) + 1;
    if (this.aynaCiz && (this.kare % (D.kaliteAd === 'yuksek' ? 1 : 2) === 0)) { const k = this.aynaKam; k.position.set(0.02, 1.17, 0.40).applyMatrix4(A.kabin.matrixWorld); A.sasi.getWorldQuaternion(k.quaternion); D.q.setFromEuler(this.e.set(-0.02, 0.0, 0)); k.quaternion.multiply(D.q); k.fov = 15; k.updateProjectionMatrix(); k.updateMatrixWorld(); const g = [this.eller, this.onCam.mesh].map((o) => [o, o.visible]); g.forEach(([o]) => { o.visible = false; }); k.layers.set(KATMAN.OPAK); const e = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(this.aynaRT); r.setClearColor(0x020304, 1); r.clear(); r.render(this.S, k); r.setRenderTarget(null); r.shadowMap.autoUpdate = e; g.forEach(([o, y]) => { o.visible = y; }); }
    D.hat.ciz({ dt, yansima: true, far: A.farIsigi, fener: null, fenerVar: false });
  }
}
export { SON, clamp, smoothstep };
