// Karaçam ormanı: gövdeler, iğneli dallar, genç ladinler, kuru ağaçlar ve alt bitki örtüsü.
import { BufferGeometry, BufferAttribute, MeshStandardMaterial, MeshLambertMaterial, MeshDepthMaterial, RGBADepthPacking, Vector3, DoubleSide } from 'three';
import { dalDokusu, otDokusu } from './dokular.js';
import { dokuPisir, KABUK_GLSL } from '../yardimci/pisir.js';
import { ortak } from '../efekt/ortak.js';
import { rastgele, clamp, TAU, lerp } from '../yardimci/matematik.js';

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

/** Mezarlık servisi: ince uzun, koyu */
function servi(tohum) {
  const r = rastgele(tohum), g = new Yigin(), y = new Yigin(), H = 9 + r() * 4; boru(g, [[0, -0.2, 0, 0.13], [0, H * 0.5, 0, 0.08], [0, H, 0, 0.015]], 6, 0.6);
  for (let i = 0; i < 64; i++) { const t = (i + r()) / 64, h = lerp(0.5, H - 0.3, t), a = i * 2.399 + r(), l = (0.75 * Math.sin(Math.min(1, t * 1.6 + 0.25) * Math.PI * 0.62) + 0.2) * (0.85 + r() * 0.3); kart(y, new Vector3(0, h, 0), new Vector3(Math.cos(a), 1.5, Math.sin(a)), l * 1.5, l * 1.1, (r() - 0.5) * 1.6, -0.05, 0.5, 1); }
  return { govde: g.bitir(), yaprak: y.bitir() };
}

/** 0-2 karaçam, 3-4 genç ladin, 5-6 kuru ağaç, 7 servi. r: gövde yarıçapı (çarpışma) */
export const agacCesitleri = () => [[cam(11), 0.27], [cam(29), 0.27], [cam(47), 0.27], [ladin(5), 0.13], [ladin(17), 0.13], [kuru(3), 0.24], [kuru(41), 0.24], [servi(9), 0.2]].map(([g, r]) => ({ ...g, r }));
export const bitkiCesitleri = () => [otKarti(0.0, 0.335, 1.15, 0.95), otKarti(0.385, 0.615, 0.72, 0.8), otKarti(0.655, 1, 1.35, 1.35)];
export function ormanMalzemeleri(renderer) {
  const kabuk = dokuPisir(renderer, [512, 512], KABUK_GLSL, { guc: 4 }), govde = new MeshStandardMaterial({ map: kabuk.renk, normalMap: kabuk.normal, roughness: 0.68, envMapIntensity: 0.5 }); govde.normalScale.set(1.5, 1.5);
  govde.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.86, .38, smoothstep(.35,.8,texture2D(normalMap, vNormalMapUv).a));'); };
  govde.map.repeat.set(2, 1); govde.normalMap.repeat.set(2, 1);
  return { govde, yaprak: yaprakMalzemesi(dalDokusu()), ot: yaprakMalzemesi(otDokusu(), { esik: 0.3, kuvvet: '.03', taban: '.05' }) };
}
