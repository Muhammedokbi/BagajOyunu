// Karaçam ormanı: gövdeler, iğneli dallar, genç ladinler, kuru ağaçlar ve alt bitki örtüsü.
import { BufferGeometry, BufferAttribute, InstancedMesh, MeshStandardMaterial, MeshLambertMaterial, MeshDepthMaterial, RGBADepthPacking, Group, Matrix4, Quaternion, Euler, Vector3, DoubleSide, Color } from 'three';
import { YOL, SAHNE, dunyaya, yukseklik, rotaUzak } from './yol.js';
import { dalDokusu, otDokusu } from './dokular.js';
import { dokuPisir, KABUK_GLSL } from '../yardimci/pisir.js';
import { ortak, KATMAN } from '../efekt/ortak.js';
import { rastgele, clamp, TAU, lerp, smoothstep, fbm2 } from '../yardimci/matematik.js';

class Yigin { // büyüyen geometri tamponu
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  tepe(x, y, z, nx, ny, nz, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); return this.p.length / 3 - 1; }
  bitir() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.u), 2)); g.setIndex(this.i); return g;
  }
}
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _t = new Vector3();

/** noktalar: [[x,y,z,r],...] boyunca boru */
function boru(yg, nokta, yan, vOlcek = 0.5) {
  let v = 0, onceki = -1;
  for (let k = 0; k < nokta.length; k++) {
    const [x, y, z, r] = nokta[k], o = nokta[Math.min(k + 1, nokta.length - 1)], b = nokta[Math.max(k - 1, 0)];
    _t.set(o[0] - b[0], o[1] - b[1], o[2] - b[2]).normalize();
    _a.set(Math.abs(_t.y) > 0.9 ? 1 : 0, Math.abs(_t.y) > 0.9 ? 0 : 1, 0).cross(_t).normalize(); _b.crossVectors(_t, _a);
    if (k) v += Math.hypot(x - nokta[k - 1][0], y - nokta[k - 1][1], z - nokta[k - 1][2]) * vOlcek;
    let ilk = -1;
    for (let j = 0; j <= yan; j++) {
      const a = (j / yan) * TAU, c = Math.cos(a), s = Math.sin(a), nx = _a.x * c + _b.x * s, ny = _a.y * c + _b.y * s, nz = _a.z * c + _b.z * s;
      const id = yg.tepe(x + nx * r, y + ny * r, z + nz * r, nx, ny, nz, (j / yan), v); if (j === 0) ilk = id;
    }
    if (onceki >= 0) for (let j = 0; j < yan; j++) { const p = onceki + j, q = ilk + j; yg.i.push(p, q, p + 1, p + 1, q, q + 1); }
    onceki = ilk;
  }
}
/** Dal kartı: kökten uca kıvrılan iki parçalı yüzey */
function kart(yg, kok, yon, boy, en, donus, sarkma, v0, v1) {
  _t.copy(yon).normalize(); _a.set(0, 1, 0).cross(_t).normalize(); _b.crossVectors(_t, _a);
  const c = Math.cos(donus), s = Math.sin(donus); _c.set(_a.x * c + _b.x * s, _a.y * c + _b.y * s, _a.z * c + _b.z * s);
  let on = -1;
  for (let i = 0; i <= 2; i++) {
    const t = i / 2, x = kok.x + _t.x * boy * t, y = kok.y + _t.y * boy * t - sarkma * t * t * boy, z = kok.z + _t.z * boy * t, e = en * 0.5;
    const l = Math.hypot(x, z) + 0.2, nx = (x / l) * 0.6, nz = (z / l) * 0.6;
    const p = yg.tepe(x - _c.x * e, y - _c.y * e, z - _c.z * e, nx - _c.x * 0.3, 0.62, nz - _c.z * 0.3, t, v0), q = yg.tepe(x + _c.x * e, y + _c.y * e, z + _c.z * e, nx + _c.x * 0.3, 0.62, nz + _c.z * 0.3, t, v1);
    if (on >= 0) yg.i.push(on, on + 1, p, on + 1, q, p);
    on = p;
  }
}

function cam(tohum) { // yetişkin karaçam
  const r = rastgele(tohum), g = new Yigin(), uz = new Yigin(), y = new Yigin(), H = 16 + r() * 5, r0 = 0.17 + r() * 0.07;
  const bx = (r() - 0.5) * 0.5, bz = (r() - 0.5) * 0.5, f = r() * 9, eks = (h) => [Math.sin(h * 0.23 + f) * 0.16 + bx * (h / H) ** 2 - Math.sin(f) * 0.16, Math.cos(h * 0.19 + f) * 0.14 + bz * (h / H) ** 2 - Math.cos(f) * 0.14];
  const n = []; for (const h of [-0.3, 0, 0.12, 0.35, 0.9, 2, 3.4, 5, 7, 9.5, 12, 14.5, H]) { const [x, z] = eks(Math.max(h, 0)); n.push([x, h, z, h < 0.4 ? r0 * (1.62 - clamp(h / 0.4) * 0.52) : r0 * (1.1 - 0.98 * (h / H))]); }
  boru(g, n, 8, 0.42); boru(uz, n.filter((_, i) => i % 2 === 0), 5, 0.42);
  for (let i = 0; i < 13; i++) { // kuru alt dallar
    const h = 1.7 + r() * 6.5, [x, z] = eks(h), a = r() * TAU, l = 0.35 + r() * r() * 2.1, e = (r() - 0.62) * 0.7, k = 0.012 + l * 0.009;
    const q = [[x, h, z, k]]; let px = x, py = h, pz = z, aa = a, ee = e;
    for (let j = 1; j <= 3; j++) { aa += (r() - 0.5) * 0.7; ee += (r() - 0.6) * 0.35; px += Math.cos(aa) * l / 3; pz += Math.sin(aa) * l / 3; py += ee * l / 3; q.push([px, py, pz, k * (1 - j / 3.15)]); }
    boru(g, q, 3, 1);
  }
  const alt = H * (0.42 + r() * 0.1), m = 46;
  for (let i = 0; i < m; i++) {
    const t = (i + r() * 0.8) / m, h = lerp(alt, H - 0.1, t), [x, z] = eks(h), a = i * 2.399 + r() * 0.5, l = lerp(3.3, 0.9, t ** 1.3) * (0.75 + r() * 0.45), e = lerp(-0.12, 0.75, t);
    kart(y, _c.clone().set(x, h, z), new Vector3(Math.cos(a), e, Math.sin(a)), l, l * 0.66, (r() - 0.5) * 1.5, 0.16, 0.5, 1);
  }
  return { govde: g.bitir(), uzak: uz.bitir(), yaprak: y.bitir() };
}
function ladin(tohum) { // yere kadar dallı genç ağaç
  const r = rastgele(tohum), g = new Yigin(), y = new Yigin(), H = 4.4 + r() * 3.6;
  boru(g, [[0, -0.2, 0, 0.09], [0, H * 0.4, 0, 0.055], [0, H, 0, 0.012]], 6, 0.8);
  const m = 58;
  for (let i = 0; i < m; i++) {
    const t = (i + r()) / m, h = lerp(0.18, H - 0.05, t ** 0.9), a = i * 2.399 + r() * 0.6, l = (0.34 * (H - h) + 0.16) * (0.8 + r() * 0.4);
    kart(y, new Vector3(0, h, 0), new Vector3(Math.cos(a), lerp(-0.1, 0.55, t), Math.sin(a)), l, l * 0.72, (r() - 0.5) * 1.1, 0.22, 0.5, 1);
  }
  return { govde: g.bitir(), yaprak: y.bitir() };
}
function kuru(tohum) { // çıplak, eğri büğrü ağaç
  const r = rastgele(tohum), g = new Yigin(), y = new Yigin(), H = 8 + r() * 5;
  const kol = (x, h, z, a, e, l, k, d) => {
    const q = [[x, h, z, k]], n = d > 1 ? 2 : d ? 4 : 8, dallar = [];
    for (let j = 1; j <= n; j++) {
      a += (r() - 0.5) * (d ? 0.75 : 0.5); e += (r() - 0.5) * (d ? 0.5 : 0.16); const c = Math.cos(e);
      x += Math.cos(a) * c * l / n; z += Math.sin(a) * c * l / n; h += Math.sin(e) * l / n; const kk = k * (1 - (j / n) * 0.82); q.push([x, h, z, kk]);
      if (d < 3 && j > (d ? 0 : 1) && r() < 0.86) dallar.push([x, h, z, a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.8), d ? e * 0.6 + (r() - 0.3) * 0.6 : 0.25 + r() * 0.75, l * (0.34 + r() * 0.24), kk * 0.72, d + 1]);
    }
    boru(g, q, d ? 3 : 7, 0.5); dallar.forEach((b) => kol(...b));
  };
  kol(0, -0.2, 0, r() * TAU, 1.45, H, 0.17 + r() * 0.06, 0);
  for (let i = 0; i < 10; i++) { const h = 2 + r() * (H - 3), a = r() * TAU; kart(y, new Vector3(0, h, 0), new Vector3(Math.cos(a), 0.25, Math.sin(a)), 1.7, 1.1, (r() - 0.5) * 2, 0.1, 0, 0.49); }
  return { govde: g.bitir(), yaprak: y.bitir() };
}
function otKarti(u0, u1, en, boy) {
  const y = new Yigin();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI, c = Math.cos(a) * en * 0.5, s = Math.sin(a) * en * 0.5;
    const p = [[-c, 0, -s, u0, 0], [c, 0, s, u1, 0], [c * 1.1, boy, s * 1.1, u1, 1], [-c * 1.1, boy, -s * 1.1, u0, 1]].map(([x, h, z, u, v]) => y.tepe(x, h, z, x * 0.4, 1, z * 0.4, u, v));
    y.i.push(p[0], p[1], p[2], p[0], p[2], p[3]);
  }
  return y.bitir();
}

const sallan = (kuvvet, taban) => `
  #ifdef USE_INSTANCING
  { vec3 ip = instanceMatrix[3].xyz; float ag = max(position.y-${taban}, 0.); float w = sin(uZaman*1.3 + ip.x*.21 + ip.z*.17) + .5*sin(uZaman*3.1 + ip.x + position.y*.7);
    transformed.xz += uRuzgar.xz * w * ag * ${kuvvet} + vec2(sin(uZaman*5.3+position.x*3.+ip.z), cos(uZaman*4.7+position.z*3.+ip.x))*uRuzgar.w*${kuvvet}*uv.x*ag*.35; }
  #endif`;

function yaprakMalzemesi(doku, { esik = 0.34, kuvvet = '.006', taban = '1.', boyut = 1024, renk = 0xffffff } = {}) {
  const m = new MeshLambertMaterial({ map: doku, alphaTest: esik, side: DoubleSide, color: renk });
  const vs = (s) => { s.uniforms.uZaman = ortak.uZaman; s.uniforms.uRuzgar = ortak.uRuzgar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZaman; uniform vec4 uRuzgar;').replace('#include <begin_vertex>', `#include <begin_vertex>${sallan(kuvvet, taban)}`); };
  const fs = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 dx = dFdx(vMapUv)*${boyut}., dy = dFdy(vMapUv)*${boyut}.; float mip = .5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6); diffuseColor.a *= 1. + clamp(mip,0.,5.)*.10; }`); };
  m.onBeforeCompile = (s) => {
    vs(s); fs(s);
    // kartın iki yüzü de aynı hacimsel normali kullansın; ışık arkadan biraz sızsın
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  const d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: doku, alphaTest: esik, side: DoubleSide });
  d.onBeforeCompile = (s) => { vs(s); fs(s); };
  return { m, d };
}

export function ormanKur(renderer, { yogunluk = 1 } = {}) {
  const kok = new Group();
  const kabuk = dokuPisir(renderer, [512, 512], KABUK_GLSL, { guc: 4 });
  const govdeM = new MeshStandardMaterial({ map: kabuk.renk, normalMap: kabuk.normal, roughness: 0.68, envMapIntensity: 0.5 });
  govdeM.normalScale.set(1.5, 1.5);
  govdeM.onBeforeCompile = (s) => { // ıslak kabukta dikey parıltı
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; roughnessFactor = mix(.86, .38, smoothstep(.35,.8,texture2D(normalMap, vNormalMapUv).a));');
  };
  govdeM.map.repeat.set(2, 1); govdeM.normalMap.repeat.set(2, 1);
  const dal = dalDokusu(), ot = otDokusu();
  const y1 = yaprakMalzemesi(dal), y2 = yaprakMalzemesi(ot, { esik: 0.3, kuvvet: '.03', taban: '.05' });

  const cesit = [cam(11), cam(29), cam(47), cam(83), ladin(5), ladin(17), kuru(3), kuru(41)];
  const r = rastgele(2024), p = {}, e = new Euler(), q = new Quaternion(), S = new Vector3(), T = new Vector3(), M = new Matrix4(), renk = new Color();
  const c = SAHNE.cukur;
  const uygun = (s, d, x, z, buyuk) => {
    if (Math.abs(d) < (buyuk ? 6.1 : 5.3)) return false;
    if (s > -50 && s < 45 && d > 0) {
      if (Math.hypot(x - c.x, z - c.z) < 4.4) return false;
      if (rotaUzak(x, z) < 1.05) return false;
      if (x > -26 && x < -5 && z < -9.2 && z > -18.5 && (!buyuk || r() < 0.6)) return false; // yanal takip kamerasının koridoru
      if (x > -36 && x < -25 && z < -9 && z > -18 && r() < 0.8) return false; // açıklığa bakan vinç
    }
    return true;
  };
  const PARCA = 36, HUCRE = 3.25 / Math.sqrt(yogunluk);
  kok.userData.sayi = 0; const parcalar = [], bitkiler = [];
  for (let s0 = YOL.bas; s0 < YOL.son; s0 += PARCA) for (const yan of [1, -1]) {
    const listeler = [0, 1].map(() => cesit.map(() => [])); // yakın şerit ve uzak şerit ayrı elenir
    for (let s = s0; s < s0 + PARCA; s += HUCRE) for (let a = 6; a < 74; a += HUCRE) {
      const ss = s + r() * HUCRE * 0.95, d = yan * (a + r() * HUCRE * 0.95), u = Math.abs(d);
      if (ss > YOL.son || ss < YOL.bas) continue;
      dunyaya(ss, d, p);
      const kum = fbm2(p.x * 0.045 + 9, p.z * 0.045, 2);
      if (r() > (0.60 + kum * 0.55) * lerp(1, 0.62, smoothstep(30, 70, u))) continue;
      const z = r(), kenar = smoothstep(16, 6, u);
      let k = z < 0.70 - kenar * 0.22 ? Math.floor(r() * 4) : z < 0.94 ? 4 + Math.floor(r() * 2) : 6 + Math.floor(r() * 2);
      if (u > 34 && k >= 4) k = Math.floor(r() * 4);
      if (ss > -40 && ss < 30 && d > 0 && k >= 4 && k < 6 && r() < 0.55) k = r() < 0.7 ? Math.floor(r() * 4) : 6 + Math.floor(r() * 2);
      if (!uygun(ss, d, p.x, p.z, k < 4)) continue;
      const o = k < 4 ? 0.82 + r() * 0.42 : 0.6 + r() * 0.75;
      e.set((r() - 0.5) * 0.07, r() * TAU, (r() - 0.5) * 0.07);
      T.set(p.x, yukseklik(ss, d) - 0.06, p.z); S.set(o * (0.9 + r() * 0.25), o, o * (0.9 + r() * 0.25));
      const v = 0.72 + r() * 0.5; renk.setRGB(v, v * (0.96 + r() * 0.08), v * (0.92 + r() * 0.1));
      listeler[u < 27 ? 0 : 1][k === 3 ? 0 : k].push([M.compose(T, q.setFromEuler(e), S).clone(), renk.clone()]);
    }
    for (const serit of listeler) serit.forEach((l, k) => {
      if (!l.length) return;
      kok.userData.sayi += l.length;
      const parca = {};
      for (const [ad, geo, mat, der, golge] of [['yakin', cesit[k].govde, govdeM, null, true], ['uzak', cesit[k].uzak, govdeM, null, false], ['yaprak', cesit[k].yaprak, y1.m, y1.d, k >= 4]]) {
        if (!geo) continue;
        const im = (parca[ad] = new InstancedMesh(geo, mat, l.length));
        if (ad === 'uzak') im.instanceMatrix = parca.yakin.instanceMatrix; else l.forEach(([m, cc], i) => { im.setMatrixAt(i, m); if (der) im.setColorAt(i, cc); });
        im.castShadow = golge; im.receiveShadow = true; if (der) im.customDepthMaterial = der;
        im.computeBoundingSphere(); im.matrixAutoUpdate = false; kok.add(im);
      }
      parcalar.push(parca);
    });
  }

  // alt bitki: eğrelti, kuru ot, çalı
  const bitki = [otKarti(0.0, 0.335, 1.15, 0.95), otKarti(0.385, 0.615, 0.72, 0.8), otKarti(0.655, 1, 1.35, 1.35)];
  for (let s0 = YOL.bas; s0 < YOL.son; s0 += PARCA) for (const yan of [1, -1]) {
    const l = [[], [], []]; const hik = s0 > -72 && s0 < 34 && yan > 0;
    const say = Math.round((hik ? 1150 : 230) * yogunluk);
    for (let i = 0; i < say; i++) {
      const s = s0 + r() * PARCA, u = hik ? 4.3 + r() * 52 : 3.9 + r() * r() * 17, d = u * yan; dunyaya(s, d, p);
      if (hik && ((p.x > -26 && p.x < -5 && p.z < -11.5 && p.z > -18) || rotaUzak(p.x, p.z) < 0.7 + r() * 1.1 || Math.hypot(p.x - c.x, p.z - c.z) < 2.9 + r())) continue;
      const m = fbm2(p.x * 0.16, p.z * 0.16, 2); const k = u < 6 ? 1 : m > 0.06 ? 0 : r() < 0.72 ? 1 : 2;
      if (r() > 0.62 + m) continue;
      const o = (0.4 + r() * r() * 0.85) * (k === 1 ? 1.15 : 1);
      e.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); T.set(p.x, yukseklik(s, d) - 0.05, p.z); S.setScalar(o);
      const v = 0.5 + r() * 0.65; l[k].push([M.compose(T, q.setFromEuler(e), S).clone(), renk.setRGB(v, v, v * 0.92).clone()]);
    }
    l.forEach((a, k) => {
      if (!a.length) return;
      const im = new InstancedMesh(bitki[k], y2.m, a.length); a.forEach(([m, cc], i) => { im.setMatrixAt(i, m); im.setColorAt(i, cc); });
      im.castShadow = hik; im.receiveShadow = true; im.customDepthMaterial = y2.d; im.computeBoundingSphere(); im.matrixAutoUpdate = false; kok.add(im); bitkiler.push(im);
    });
  }
  // Uzaktaki parçalar sisin içinde zaten kayboluyor: çizme, orta mesafede sade gövde kullan.
  const eleme = (kam, menzil, yansimaMenzil = 26) => {
    for (const p of parcalar) {
      const b = p.yakin.boundingSphere, u = b.center.distanceTo(kam) - b.radius, gor = u < menzil, yakin = u < 16 || !p.uzak;
      p.yaprak.visible = gor; p.yakin.visible = gor && yakin; if (p.uzak) p.uzak.visible = gor && !yakin;
      if (u < yansimaMenzil) p.yakin.layers.enable(KATMAN.YANSIMA); else p.yakin.layers.disable(KATMAN.YANSIMA);
    }
    for (const b of bitkiler) b.visible = b.boundingSphere.center.distanceTo(kam) - b.boundingSphere.radius < Math.min(menzil, 42);
  };
  return { kok, govdeM, kabuk, eleme };
}
export { MeshStandardMaterial, Vector3 };
