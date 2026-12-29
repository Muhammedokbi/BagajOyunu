// Oyun dünyasının çizim katmanı: ışık havuzu, el feneri, hava, kuru hacimler, görüntü hattı.
// Oyun mantığı buradan bağımsızdır; burası yalnız verilen durumu ekrana döker.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, SpotLight, PointLight, Color, Vector3, Matrix4, Quaternion, Euler,
  PMREMGenerator, Mesh, SphereGeometry, ShaderMaterial, BackSide, PCFShadowMap, BasicShadowMap, NoToneMapping, LinearSRGBColorSpace, CanvasTexture, DataTexture, RedFormat, FloatType, NearestFilter,
} from 'three';
import { ortak, KATMAN } from '../efekt/ortak.js';
import { BoruHatti, KALITE } from '../efekt/boruhatti.js';
import { Yagmur, Parilti } from '../efekt/yagmur.js';
import { Ates, Kivilcim } from '../efekt/ates.js';
import { Gokyuzu } from '../efekt/gokyuzu.js';
import { Araba } from '../dunya/araba.js';
import { Devriye } from '../dunya/devriye.js';
import { devriyeYukle } from '../dunya/devriyeModel.js';
import { cukurKur, izleriKur, bagajEsyasi } from '../dunya/cukur.js';
import { araziKur } from './arazi.js';
import { NX, NZ, X0, Z0, IZ, izgaraY, zeminY } from './harita.js';
import { yapiMalzemeleri, Insaat } from './insaat.js';
import { mekanlariKur } from './mekanlar.js';
import { dehlizKur } from './dehliz.js';
import { modelleriYukle, modelMalzemeleri, modelTak, HAZIR } from './model.js';
import { yuzleriOynat } from './kafa.js';
import { duzeltmeleriOku, duzeltmeleriUygula } from './duzeltme.js';
import { clamp, lerp, DEG, gurultu3, TAU } from '../yardimci/matematik.js';

const nefes = () => new Promise((r) => setTimeout(r, 0));
const LAMBA = 4, PARILTI = 14;

function fenerCerezi() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 126);
  for (const [d, v] of [[0, 1], [0.09, 0.97], [0.18, 0.74], [0.28, 0.52], [0.36, 0.55], [0.42, 0.4], [0.5, 0.26], [0.62, 0.17], [0.8, 0.10], [0.93, 0.045], [1, 0]]) q.addColorStop(d, `rgb(${v * 255},${v * 255},${v * 255})`);
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.globalAlpha = 0.07; g.fillStyle = '#000';
  for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(128 + Math.cos(i * 2.4) * i * 4, 128 + Math.sin(i * 2.4) * i * 4, 22, 13, i, 0, TAU); g.fill(); } return new CanvasTexture(c);
}

/** Yumuşak geçen hava değerleri: her mekân kendi hedefini yazar */
export const HAVA = {
  orman: { sis: 0.034, tavan: 7.5, kalin: 0.95, ortam: 3.4, yagmur: 0.55, poz: 1.9, doygun: 0.86, huzme: 1, ruzgar: 1 },
  yol: { sis: 0.028, tavan: 8, kalin: 0.85, ortam: 3.8, yagmur: 0.9, poz: 1.85, doygun: 0.88, huzme: 1, ruzgar: 1.1 },
  ic: { sis: 0.012, tavan: 9, kalin: 0.4, ortam: 2.6, yagmur: 0.9, poz: 2.0, doygun: 0.86, huzme: 0.7, ruzgar: 0.5 },
  mezar: { sis: 0.052, tavan: 3.6, kalin: 1, ortam: 4.2, yagmur: 0.12, poz: 1.9, doygun: 0.74, huzme: 1, ruzgar: 0.5 },
  dere: { sis: 0.042, tavan: 5, kalin: 1, ortam: 3.6, yagmur: 0.6, poz: 1.9, doygun: 0.82, huzme: 1, ruzgar: 0.9 },
  kule: { sis: 0.020, tavan: 7, kalin: 0.9, ortam: 4.4, yagmur: 0.7, poz: 1.9, doygun: 0.84, huzme: 1, ruzgar: 2.2 },
  dehliz: { sis: 0.040, tavan: 60, kalin: 0.75, ortam: 0.62, yagmur: 0, poz: 2.05, doygun: 0.72, huzme: 0.8, ruzgar: 0.1 },
  hizar: { sis: 0.026, tavan: 8, kalin: 0.8, ortam: 4.2, yagmur: 0.9, poz: 1.9, doygun: 0.9, huzme: 0.9, ruzgar: 1 },
  safak: { sis: 0.030, tavan: 9, kalin: 0.7, ortam: 16, yagmur: 0, poz: 1.7, doygun: 0.8, huzme: 0.6, ruzgar: 0.6 },
};

export class Dunya {
  constructor(tuval, { kalite = 'yuksek' } = {}) {
    const r = (this.r = new WebGLRenderer({ canvas: tuval, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false }));
    r.toneMapping = NoToneMapping; r.outputColorSpace = LinearSRGBColorSpace; r.shadowMap.enabled = true; r.info.autoReset = false; r.setPixelRatio(1);
    this.sahne = new Scene(); this.kam = new PerspectiveCamera(68, 16 / 9, 0.05, 420); this.kaliteAd = kalite; this.hat = new BoruHatti(r, this.sahne, this.kam); this.olcekEk = 1; this.parlaklik = 1;
    this.lambalar = []; this.kurular = []; this.atesler = []; this.isiltilar = []; this.a = new Vector3(); this.b = new Vector3(); this.q = new Quaternion(); this.e = new Euler();
    this.hava = { ...HAVA.yol }; this.fener = { guc: 0, poz: new Vector3(), yon: new Vector3(0, 0, -1) }; this.simsek = 0; this.yildirim = 0; this.karart = 0; this.gerilim = 0; this.kan = 0; this.damla = 0; this.beyaz = 0; this.diyafram = 0; this.odak = 3; this.bulanik = 0.6; this.arabaD = { stop: 0, far: 0, dortlu: 1, kapak: 0, kapi: 0 };
  }

  async kur(carp, ilerle = () => {}) {
    const { sahne, r } = this, k = KALITE[this.kaliteAd]; r.shadowMap.type = this.kaliteAd === 'dusuk' ? BasicShadowMap : PCFShadowMap; this.carp = carp;
    this.arazi = await araziKur(r, carp, { yogunluk: { dusuk: 0.7, orta: 0.85 }[this.kaliteAd] ?? 1, ilerle: (o) => ilerle(o * 0.45) }); sahne.add(this.arazi.kok);
    this.M = yapiMalzemeleri(r); this.MM = modelMalzemeleri(r, this.kaliteAd === 'dusuk'); this.model = await modelleriYukle((o) => ilerle(0.45 + o * 0.08)); Insaat.model = HAZIR.model = this.model; Insaat.MM = HAZIR.MM = this.MM; this.arazi.kopruler.forEach((g, i) => modelTak(this.model.kopru, `k${i}`, g, this.MM)); /* köprüler kıyıya oturan modelleriyle değişir */ await nefes(); this.yer = mekanlariKur(this, carp); ilerle(0.6); await nefes();
    this.dehliz = dehlizKur(this, carp); ilerle(0.68); await nefes();
    const a = (this.araba = new Araba({ cozunurluk: { dusuk: 0.029, orta: 0.025 }[this.kaliteAd] ?? 0.021 })); a.kok.position.set(1.55, 0, 0); a.sasi.remove(a.farIsigi, a.farIsigi.target, a.stopIsigi, a.icIsik); sahne.add(a.kok); this.esya = bagajEsyasi(); a.sasi.add(this.esya); a.kok.updateMatrixWorld(true);
    carp.kutu(1.55, 0, 0.84, 2.1, 0, 0, 0.95, { gor: false, tur: 'araba' }); carp.kutu(1.55, -0.2, 0.7, 1.0, 0, 0.9, 1.4, { tur: 'araba' }); ilerle(0.76); await nefes();
    const b = (this.devriye = new Devriye(await devriyeYukle(this.kaliteAd === 'dusuk'))); b.kok.position.set(1.45, 0, 30.5); b.kok.rotation.y = Math.PI; b.sasi.remove(b.farIsigi, b.farIsigi.target, b.stopIsigi); b.kabin.remove(b.icIsik); b.guncelle({}, 0); sahne.add(b.kok); b.kok.updateMatrixWorld(true); // Yiğit'inki: arkasına çam devrilince orada kalır
    carp.kutu(1.45, 30.75, 1.0, 2.58, 0, 0, 1.4, { gor: false, tur: 'araba' }); ilerle(0.8); await nefes();
    sahne.add(cukurKur(this.arazi.zeminDoku), izleriKur());

    this.gok = new Gokyuzu(); sahne.add(this.gok.ag, this.gok.bolt); this.kurulanYagmur = k.yagmur; this.yagmurKat = 1; this.yagmur = new Yagmur(Math.round(13000 * k.yagmur)); sahne.add(this.yagmur.cizgi, this.yagmur.sicra);
    const v = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) v[i + j * NX] = izgaraY(i, j); const t = new DataTexture(v, NX, NZ, RedFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; this.yagmur.u.tArazi.value = t; this.yagmur.u.uArazi.value.set(X0, Z0, IZ, 1);
    this.yagmur.u.uArabaTers.value = new Matrix4().copy(a.sasi.matrixWorld).invert();
    this.ates = new Ates(28); this.kivilcim = new Kivilcim(96); this.parilti = new Parilti(PARILTI); sahne.add(this.ates.ag, this.kivilcim.ag, this.parilti.ag);

    this.yari = new HemisphereLight(0x8fa6c8, 0x1a1510, 0.12); this.yon = new DirectionalLight(0xbdd0ff, 0); this.yon.position.set(-40, 62, -26); this.ay = new DirectionalLight(0x8fb0e0, 0.05); this.ay.position.set(30, 50, -40);
    const f = (this.fenerIsik = new SpotLight(0xfff0d2, 0, 60, 0.78, 0.5, 1.2)); f.castShadow = true; f.shadow.mapSize.set(k.golge, k.golge); f.shadow.camera.near = 0.15; f.shadow.camera.far = 60; f.shadow.bias = -0.0009; f.shadow.normalBias = 0.014; f.shadow.radius = 1.6; f.map = fenerCerezi(); ortak.uFenerKoni.value.set(0.875, 0.972);
    this.havuz = Array.from({ length: LAMBA }, () => { const l = new PointLight(0xffffff, 0, 12, 1.7); sahne.add(l); return l; });
    for (const l of [this.yari, this.yon, this.ay, f, ...this.havuz]) l.layers.enableAll(); sahne.add(this.yari, this.yon, this.yon.target, this.ay, this.ay.target, f, f.target);
    // araba lambaları havuza katılır
    this.dortluL = [this.lamba({ poz: new Vector3(1.55, 0.66, -3.3), renk: 0xff7a14, guc: 0, menzil: 12, hale: 0.5 }), this.lamba({ poz: new Vector3(1.55, 0.6, 3.3), renk: 0xff7a14, guc: 0, menzil: 12, hale: 0.5 })];
    this.icLamba = this.lamba({ poz: new Vector3(1.62, 0.95, 0.12), renk: 0xffb56a, guc: 0, menzil: 3.2, hale: 0.12 });
    this.#ortamHaritasi(); this.duzeltilen = duzeltmeleriUygula(this, await duzeltmeleriOku()); ilerle(0.95); await nefes();
  }
  #ortamHaritasi() {
    const s = new Scene(), m = new Mesh(new SphereGeometry(10, 48, 24), new ShaderMaterial({ side: BackSide, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 v; float h(float n){return fract(sin(n)*43758.5);} void main(){ vec3 d=normalize(v); float a=atan(d.x,d.z)*9.; float i=floor(a),f=fract(a); float t=mix(h(i),h(i+1.),f*f*(3.-2.*f))*.16+.05+.03*sin(a*7.);
        vec3 g=mix(vec3(.052,.066,.090),vec3(.018,.025,.042),smoothstep(.0,.8,d.y)); g=mix(vec3(.006,.007,.008),g,smoothstep(t-.03,t+.05,d.y)); if(d.y<0.) g=vec3(.004); gl_FragColor=vec4(g,1.); }` }));
    s.add(m); const p = new PMREMGenerator(this.r); this.sahne.environment = p.fromScene(s, 0.02).texture; p.dispose();
  }

  // --- kayıtlar ---
  /** o: {poz, renk, guc, menzil, hale, titrek, malzeme} */
  lamba(o) { const l = { hale: 0.4, titrek: 0, menzil: 12, guc: 1, ...o, c: new Color(o.renk ?? 0xffb060), ev: this.lambalar.length * 3.7 }; this.lambalar.push(l); return l; }
  /** Yağmur almayan hacim (yapı içi) */
  kuru(poz, hx, hy, hz, yon) { const m = new Matrix4().makeRotationY(yon).setPosition(poz); this.kurular.push({ poz: poz.clone(), ters: m.invert(), boy: new Vector3(hx, hy, hz), r: Math.hypot(hx, hz) }); }
  /** Alev: {x,y,z,boy,guc,dar,hiz} */
  alev(o) { const a = { boy: 0.2, guc: 1, dar: 1, hiz: 1, ...o }; this.atesler.push(a); return a; }
  /** Uzaktan görünen ışıltı: {poz, renk:{r,g,b}, guc, boy} */
  isilti(o) { const a = { guc: 1, boy: 0.35, ...o }; this.isiltilar.push(a); return a; }

  boyutla(w, h, dpr = 1) { const k = KALITE[this.kaliteAd], o = Math.min(dpr, Math.sqrt(k.piksel / (w * h))) * this.olcekEk, W = Math.max(16, Math.round(w * o)), H = Math.max(16, Math.round(h * o)); this.r.setSize(W, H, false); this.hat.kur(W, H, k); this.en = w / h; this.kam.aspect = this.en; this.kam.updateProjectionMatrix(); }
  kalite(ad) { if (ad === this.kaliteAd) return; this.kaliteAd = ad; const k = KALITE[ad], s = this.fenerIsik.shadow; s.mapSize.set(k.golge, k.golge); s.map?.dispose(); s.map = null; this.yagmurKat = k.yagmur / this.kurulanYagmur; }

  /** Kamerayı bakış açılarıyla kur */
  bak(poz, yaw, pitch, roll = 0, fov = 68) { const c = this.kam; c.position.copy(poz); c.quaternion.setFromEuler(this.e.set(pitch, yaw, roll, 'YXZ')); const tan = Math.tan((fov * DEG) / 2) * (this.en < 1.2 ? Math.min(1.32, Math.pow(1.2 / this.en, 0.5)) : 1); c.fov = (Math.atan(tan) * 2) / DEG; c.updateProjectionMatrix(); c.updateMatrixWorld(); }

  guncelle(t, dt, hedefHava) {
    const { hat, hava: H, araba, a, b } = this, c = this.kam; ortak.uZaman.value = t; const yer = c.position.y < -20;
    if (hedefHava) { const k = dt > 0 ? 1 - Math.exp(-dt * 1.4) : 1; for (const i in H) H[i] = lerp(H[i], hedefHava[i], k); }
    // araba: dörtlüler ve kapak
    const A = this.arabaD, y = A.dortlu * (((t * 1.35) % 1) < 0.5 ? 1 : 0); araba.guncelle({ ...A, zipla: A.zipla || 0 }, t); araba.sinyalMat.emissiveIntensity = y * 5; this.dortluL[0].guc = this.dortluL[1].guc = y * 1.1; this.icLamba.guc = (A.radyo || 0) * 0.3; ortak.uStopPoz.value.set(1.55, 0.672, -2.16); ortak.uStopSag.value.set(0.585, 0, 0); ortak.uStopRenk.value.setRGB(1, 0.055, 0.02).multiplyScalar(A.stop * 0.26);
    araba.kok.visible = this.devriye.kok.visible = !yer && Math.abs(c.position.x) < 75; ortak.uFarRenk.value.setRGB(0, 0, 0);

    // sis, gök, şimşek
    const S = this.simsek * (this.flasAz ? 0.4 : 1), or = H.ortam * this.parlaklik; hat.sis.yogunluk = H.sis; hat.sis.tavan = H.tavan; hat.sis.kalin = H.kalin; hat.sis.zeminY = yer ? c.position.y - 1.6 : zeminY(c.position.x, c.position.z) - (H.zeminEk || 0);
    hat.sis.ortam.setRGB(0.020 * or, 0.028 * or, 0.040 * or); hat.sis.ufuk.setRGB(0.012 * or, 0.018 * or, 0.029 * or); hat.sis.simsek.setRGB(0.42 * S, 0.52 * S, 0.72 * S); if (yer) { hat.sis.ortam.multiplyScalar(0.8); hat.sis.ufuk.copy(hat.sis.ortam); }
    this.yari.intensity = 0.10 * or + S * 0.28; this.ay.intensity = yer ? 0 : 0.055 * or; this.yon.intensity = yer ? 0 : S * 1.5; this.sahne.environmentIntensity = 0.55 * or + S * 3; const G = this.gok.u; G.uSimsek.value = S; G.uAlt.value.setRGB(0.013 * or, 0.018 * or, 0.027 * or); G.uUst.value.setRGB(0.007 * or, 0.010 * or, 0.017 * or); this.gok.ag.visible = !yer;
    this.gok.bolt.visible = this.yildirim > 0.01 && !yer; this.gok.bolt.material.uniforms.uGuc.value = this.yildirim * (this.flasAz ? 0.4 : 1); this.gok.bolt.position.set(c.position.x, 0, c.position.z); ortak.uRuzgar.value.set(0.5 * H.ruzgar, 0, 0.35 * H.ruzgar, H.ruzgar);

    // el feneri
    const F = this.fener, f = this.fenerIsik; f.position.copy(F.poz); f.target.position.copy(F.poz).add(F.yon); f.updateMatrixWorld(); f.target.updateMatrixWorld(); f.intensity = F.guc * 74 * (F.uyum ?? 1); ortak.uFenerPoz.value.copy(F.poz); ortak.uFenerYon.value.copy(F.yon); ortak.uFenerRenk.value.setRGB(1, 0.92, 0.78).multiplyScalar(F.guc * H.huzme * 13 * (0.35 + 0.65 * (F.uyum ?? 1))); this.fenerAcik = F.guc > 0.004; f.shadow.autoUpdate = this.fenerAcik; hat.fenerBas = 1;

    // ışık havuzu: kameraya katkısı en yüksek lambalar
    const l = this.lambalar; for (const i of l) { const d = i.poz.distanceTo(c.position), tit = i.titrek ? 1 - i.titrek * (0.5 + 0.5 * gurultu3(t * 9 + i.ev, 1, i.ev)) : 1; i.simdi = i.guc * tit; i.d = d; i.w = i.simdi > 0.002 && Math.abs(i.poz.y - c.position.y) < 25 ? (i.simdi * i.menzil * (i.oncelik || 1)) / (d * d + 6) : 0; if (i.malzeme) i.malzeme.emissiveIntensity = i.simdi * (i.kor ?? 3); }
    const s = l.slice().sort((p, q) => q.w - p.w); this.havuz.forEach((p, i) => { const o = s[i]; if (!o || !o.w) { p.intensity = 0; return; } p.position.copy(o.poz); p.color.copy(o.c); p.distance = o.menzil; p.intensity = o.simdi * 6 * clamp((52 - o.d) / 10); });
    for (let i = 0; i < 3; i++) { const o = s[i], R = ortak.uNoktaRenk.value[i]; if (!o || !o.w) { R.setRGB(0, 0, 0); ortak.uNoktaPoz.value[i].set(0, -99, 0); continue; } ortak.uNoktaPoz.value[i].copy(o.poz); R.copy(o.c).multiplyScalar(o.simdi * o.hale * 0.55); }

    // alev, kıvılcım, parıltı
    const at = this.ates; at.basla(); const ya = this.atesler.filter((o) => o.guc > 0.01 && Math.abs(o.y - c.position.y) < 25).map((o) => [o, (o.x - c.position.x) ** 2 + (o.z - c.position.z) ** 2]).sort((p, q) => p[1] - q[1]); let kv = 0; for (const [o] of ya) at.koy(o.x, o.y, o.z, o.boy, o.guc, o.dar, o.hiz); at.bitir(); for (const [o] of ya) if (o.kiv && kv < 3) this.kivilcim.kaynak(kv++, o.x, o.y + o.boy * 0.5, o.z, o.boy, o.guc * o.kiv); for (; kv < 3; kv++) this.kivilcim.kaynak(kv, 0, -99, 0, 0, 0);
    const P = this.parilti; let n = 0; const ile = b.set(0, 0, 1); for (let i = 0; i < 2 && !yer; i++) { a.set(1.55 + (i ? -0.585 : 0.585), 0.672, -2.16); P.yaz(n++, a, ile.set(0, 0, -1), { r: 1, g: 0.42, b: 0.05 }, y * 0.7, 0.34, 1); a.z = 2.12; a.y = 0.5; P.yaz(n++, a, ile.set(0, 0, 1), { r: 1, g: 0.42, b: 0.05 }, y * 0.7, 0.34, 1); }
    for (const o of this.isiltilar) { if (n >= PARILTI) break; if (o.guc < 0.01 || Math.abs(o.poz.y - c.position.y) > 45) continue; ile.subVectors(c.position, o.poz).normalize(); P.yaz(n++, o.poz, ile, o.renk, o.guc, o.boy, 0); } for (; n < PARILTI; n++) P.yaz(n, a, ile, { r: 0, g: 0, b: 0 }, 0, 0); P.bitir();

    // yağmur ve kuru hacimler
    const Y = this.yagmur; Y.yogunluk(Math.min(1, this.yagmurKat), yer ? 0 : H.yagmur); Y.u.uHiz.value.set(0.9 * H.ruzgar + 0.3, -10.5, 0.5 * H.ruzgar); Y.u.uOrtamR.value.copy(hat.sis.ortam); Y.u.uSimsekR.value.copy(hat.sis.simsek); Y.u.uZeminY.value = hat.sis.zeminY - 3; Y.u.uMerkez.value.copy(c.position).addScaledVector(b.set(0, 0, -1).transformDirection(c.matrixWorld), 5);
    const ku = this.kurular.slice().sort((p, q) => p.poz.distanceTo(c.position) - p.r - q.poz.distanceTo(c.position) + q.r); for (let i = 0; i < 2; i++) if (ku[i]) { ortak.uKuruTers.value[i].copy(ku[i].ters); ortak.uKuruBoy.value[i].copy(ku[i].boy); }

    this.arazi.kok.visible = !yer; if (!yer) this.arazi.eleme(c.position, clamp(2.1 / H.sis, 46, 92)); this.yer.eleme(c.position, yer); this.dehliz.kok.visible = yer; this.yansimaGerek = !yer && Math.abs(c.position.x) < 24 && c.position.y < 6; { const s = this.dehliz.su, h = this.hat; if (yer && s && Math.abs(c.position.x - s.p.x) < s.hx + 8 && Math.abs(c.position.z - s.p.z) < s.hz + 8) { /* sarnıç suyu */ this.yansimaGerek = true; h.aynaY = s.p.y; h.aynaKat = KATMAN.OPAK; h.aynaGizle = s.ag; } else { h.aynaY = 0; h.aynaKat = KATMAN.YANSIMA; h.aynaGizle = null; } }
    // film
    const o = hat.film, g = this.gerilim; o.poz = H.poz * (1 - g * 0.06); o.bloom = 1; o.cizgi = 0.3; o.kroma = 0.0022 + g * 0.0075; o.vinyet = 0.72 + g * 0.26; o.gren = 0.04 + g * 0.075; o.doygun = H.doygun * (1 - g * 0.3); o.kontrast = 0.3 + g * 0.15; o.karar = this.karart; o.beyaz = this.beyaz * (this.flasAz ? 0.4 : 1); o.damla = this.damla; o.kan = this.kan; o.bukul = 0.02 + g * 0.05; o.titrek = 0.03 + g * 0.16; hat.odak.mesafe = this.odak; hat.odak.diyafram = this.diyafram; hat.hareketGucu = this.bulanik; hat.arabaMat.copy(araba.kok.matrixWorld); yuzleriOynat(t, dt, this.kam.position);
  }
  kesmeVar() { this.kesme = true; }
  ciz(dt = 0, hedef = null) { this.r.info.reset(); if (this.kesme) { dt = 0; this.kesme = false; } this.hat.ciz({ dt, yansima: this.yansimaGerek, far: null, fener: this.fenerIsik, fenerVar: this.fenerAcik, son: hedef }); }
}
export { KALITE, KATMAN };
