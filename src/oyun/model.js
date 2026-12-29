// Blender'da (araclar/blender) kurulan yapı ve eşya modelleri. Çarpışma ve görev noktaları yer/*.js'te kalır, burası yalnız görüntüyü getirir.
// Köşe rengi (aRenk): r örtülme gölgesi, b parçanın renk sapması, a ıslaklık ve yosun.
import { BufferGeometry, BufferAttribute, Mesh, InstancedMesh, Group, MeshStandardMaterial, MeshBasicMaterial, DoubleSide } from 'three';
import { dokuPisir, KABUK_GLSL } from '../yardimci/pisir.js';
import * as G from './dokular2.js';

const ADLAR = ['eller', 'aletler', 'kucuk', 'kulube', 'kamp', 'degirmen', 'kule', 'mezarlik', 'atolye', 'cami', 'trafo', 'cikis', 'zindan', 'kopru', 'esya', ...['kadir', 'yigit', 'devrim', 'alperen', 'omer', 'ozan', 'berk', 'ahmet', 'okbi', 'mehdi', 'cin'].map((a) => 'kafa-' + a), ...['kadir', 'devrim', 'alperen', 'omer', 'ozan', 'berk', 'ahmet', 'okbi', 'mehdi', 'cin'].map((a) => 'beden-' + a)];
export async function ac(ad) {
  const y = await fetch(new URL(`../../model/yer/${ad}.bin.gz`, import.meta.url)); if (!y.ok) throw new Error(`${ad} modeli okunamadı (${y.status})`);
  let b = await y.arrayBuffer(); if (new Uint8Array(b, 0, 2)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); /* bazı sunucular .gz'yi kendisi açar */
  const n = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), O = 4 + n, c = {};
  for (const d in J.d) c[d] = { yer: J.d[d].yer, p: J.d[d].p.map((g) => {
    const q = new Int16Array(b, O + g.p, g.v * 4), P = new Float32Array(g.v * 3); for (let i = 0; i < g.v; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = (q[i * 4 + e] + 32767) * g.ol[e] + g.lo[e];
    const s = new Int8Array(b, O + g.n, g.v * 4), N = new Int8Array(g.v * 3); for (let i = 0; i < g.v; i++) { N[i * 3] = s[i * 4]; N[i * 3 + 1] = s[i * 4 + 1]; N[i * 3 + 2] = s[i * 4 + 2]; } const h = new Uint16Array(b, O + g.u, g.v * 2), U = new Float32Array(g.v * 2); for (let i = 0; i < h.length; i++) U[i] = yarim(h[i]);
    const k = new BufferGeometry(); k.setAttribute('position', new BufferAttribute(P, 3)); k.setAttribute('normal', new BufferAttribute(N, 3, true)); k.setAttribute('uv', new BufferAttribute(U, 2)); k.setAttribute('aRenk', new BufferAttribute(new Uint8Array(b, O + g.c, g.v * 4), 4, true)); k.setIndex(new BufferAttribute(g.b === 2 ? new Uint16Array(b, O + g.i, g.t) : new Uint32Array(b, O + g.i, g.t), 1)); return [g.m, k];
  }) }; if (J.ek) Object.defineProperty(c, 'ek', { value: J.ek }); if (J.n) Object.defineProperty(c, 'n', { value: J.n }); /* adlı nesneler: duzeltme.js kullanır */ return c;
}
const yarim = (h) => { const s = h >> 15 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023; return e ? s * 2 ** (e - 15) * (1 + m / 1024) : s * 2 ** -14 * (m / 1024); };

/** Yüklenen modeller ve malzemeler; alet yapan işlevler buradan alır */
export const HAZIR = { model: null, MM: null };
/** Aletler modelinden bir parça (yoksa null) */
export function aletYap(ad, golge = true) { const m = HAZIR.model?.aletler; if (!m?.[ad]) return null; const g = new Group(); modelTak(m, ad, g, HAZIR.MM, { temizle: false, golge }); return g; }
/** Yerden alınan küçük eşya (yoksa null): karanlıkta seçilsin diye biraz daha açık */
export function kucukYap(ad) { const m = HAZIR.model?.kucuk; if (!m?.[ad]) return null; const g = new Group(); modelTak(m, ad, g, HAZIR.MM, { temizle: false, golge: true }); g.traverse((o) => { if (o.isMesh) o.material = eldeki(o.material); }); return g; }
/** Eldeki aletin malzemesi: karanlıkta da seçilsin diye biraz daha açık kopya */
const ELDE = new Map();
export function eldeki(m) { if (!m.isMeshStandardMaterial) return m; let k = ELDE.get(m); if (!k) { k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.envMapIntensity = m.envMapIntensity * 2.4; if (!m.emissive.getHex()) k.emissive.set(0x0b0b0d); ELDE.set(m, k); } return k; }
/** Hepsini okur; okunamayan yapı eski, koddaki görünüşüyle kalır */
export async function modelleriYukle(ilerle = () => {}) { const l = {}; let n = 0; await Promise.all(ADLAR.map(async (ad) => { try { l[ad] = await ac(ad); } catch (e) { console.warn('model yok:', ad, e.message || e); } ilerle(++n / ADLAR.length); })); return l; }

/** Köşe rengini ışığa katar: örtülme, parça parça renk, yosun, ıslak parlaklık */
function yama(m, { yosun = 1, ton = 1, puruz = 0.5 } = {}) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRenk; varying vec4 vRk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = aRenk;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRk;').replace('#include <color_fragment>', `#include <color_fragment>
      { float t = vRk.b, l = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb *= mix(1., mix(.60, 1.34, t), ${ton.toFixed(2)}) * mix(vec3(1.), mix(vec3(1.10,.97,.86), vec3(.92,1.,1.07), fract(t * 7.31)), ${(ton * 0.8).toFixed(2)});
        float yh = .5;
#ifdef USE_NORMALMAP
 yh = texture2D(normalMap, vNormalMapUv).a;
#endif
        float y = smoothstep(.50, .92, vRk.a * ${yosun.toFixed(2)} * .95 + (.5 - yh) * .55 + (1. - vRk.r) * .20 + l * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.036,.043,.019) * (.55 + l * 6.), y * .78); diffuseColor.rgb *= mix(.42, 1., vRk.r); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n#ifdef USE_NORMALMAP\n roughnessFactor = clamp(roughnessFactor + (.5 - texture2D(normalMap, vNormalMapUv).a) * ${puruz.toFixed(2)}, .05, 1.);\n#endif\n roughnessFactor = mix(roughnessFactor, roughnessFactor * .72, vRk.a * .5);`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vRk.r; reflectedLight.indirectSpecular *= vRk.r * vRk.r; reflectedLight.directDiffuse *= mix(.62, 1., vRk.r);');
  }; m.customProgramCacheKey = () => `model${yosun}|${ton}|${puruz}`; return m;
}
/** Model malzemeleri: dokular ekran kartında bir kez pişirilir */
export function modelMalzemeleri(r, az = false) {
  const B = az ? 512 : 1024, D = {}, dk = (ad, glsl, guc) => (D[ad] ??= dokuPisir(r, B, glsl, { guc })), m = (ad, glsl, guc, olcek, ek, y) => { const d = dk(ad, glsl, guc), q = new MeshStandardMaterial({ map: d.renk, normalMap: d.normal, envMapIntensity: 0.45, ...ek }); q.normalScale.set(1, 1); for (const t of [d.renk, d.normal]) t.anisotropy = 8; const c = yama(q, y); const o = c.onBeforeCompile; c.onBeforeCompile = (s) => { o(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv *= vec2(${olcek[0].toFixed(3)}, ${olcek[1].toFixed(3)});\n#endif\n#ifdef USE_NORMALMAP\n vNormalMapUv *= vec2(${olcek[0].toFixed(3)}, ${olcek[1].toFixed(3)});\n#endif`); }; const a = c.customProgramCacheKey; c.customProgramCacheKey = () => a() + olcek; c.userData.doku = ad; c.userData.olcek = olcek; return c; }, duz = (color, roughness, metalness = 0, ek = {}, y) => yama(new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.6, ...ek }), { yosun: 0.3, ton: 0.35, ...y });
  const boya = (c) => m('boya', G.BOYA_GLSL, 3, [1.1, 1.1], { color: c, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.5 }, { yosun: 0.5, ton: 0.35, puruz: 0.7 });
  return {
    kereste: m('damar', G.DAMAR_GLSL, 3.2, [0.62, 1.25], { roughness: 0.74 }), kereste2: m('damar', G.DAMAR_GLSL, 2.8, [0.62, 1.25], { roughness: 0.7, color: 0xffdcb4 }, { yosun: 0.7 }), hartama: m('damar', G.DAMAR_GLSL, 3.6, [0.8, 1.4], { roughness: 0.8, color: 0xb9b2a6 }, { yosun: 1.25 }), kabuk: m('kabuk', KABUK_GLSL, 4.5, [0.5, 1.0], { roughness: 0.86 }), kesit: m('kesit', G.KESIT_GLSL, 2.2, [1, 1], { roughness: 0.8 }, { yosun: 0.5 }), kesit2: m('damar', G.DAMAR_GLSL, 2.6, [0.9, 1.6], { roughness: 0.78, color: 0xffd0a0 }, { yosun: 0.4 }), kilim: m('kilim', G.KILIM_GLSL, 2.4, [0.5263, 0.7692], { roughness: 0.96 }, { yosun: 0, ton: 0 }), karanlik: new MeshBasicMaterial({ color: 0x000000 }),
    tas: m('kaya', G.KAYA_GLSL, 4.6, [0.9, 0.9], { roughness: 0.84 }, { puruz: 0.4 }), harc: m('siva', G.SIVA_GLSL, 3, [0.8, 0.8], { roughness: 0.95, color: 0xb0a898 }, { ton: 0.1 }), tugla: m('tugla', G.TUGLA2_GLSL, 3.4, [2.6, 2.6], { roughness: 0.86 }, { ton: 1.1 }), mermer: m('kaya', G.KAYA_GLSL, 2.4, [0.7, 0.7], { roughness: 0.78, color: 0xe6e0d2 }), beton: m('siva', G.SIVA_GLSL, 2.4, [0.5, 0.5], { roughness: 0.88, color: 0xd2cec4 }, { ton: 0.3 }),
    sac: m('galvaniz', G.GALVANIZ_GLSL, 1.6, [0.45, 0.4], { roughness: 0.5, metalness: 0.4, side: DoubleSide }, { yosun: 0.5, ton: 0.5, puruz: 0.7 }), demir: m('dovme', G.DOVME_GLSL, 2.2, [1.6, 1.6], { roughness: 0.52, metalness: 0.7, envMapIntensity: 0.8 }, { yosun: 0.2, ton: 0.4, puruz: 0.7 }), pas: m('pasli', G.PASLI_GLSL, 3, [1.4, 1.4], { roughness: 0.82, metalness: 0.25 }, { yosun: 0.2, ton: 0.6 }), celik: duz(0xb4b8bd, 0.28, 0.95, { envMapIntensity: 1 }), pirinc: duz(0x8f6d2e, 0.34, 0.9, { envMapIntensity: 0.9 }),
    boya_k: boya(0x86301f), boya_y: boya(0x434f40), boya_s: boya(0xb98a24), boya_g: boya(0x7f8a86), boya_k2: duz(0x5a1410, 0.95, 0, { side: DoubleSide }), ot: duz(0x4a4322, 1, 0, { side: DoubleSide }), kursun: m('galvaniz', G.GALVANIZ_GLSL, 1.2, [0.5, 0.5], { roughness: 0.62, metalness: 0.25, color: 0x8a9096, envMapIntensity: 0.6 }, { yosun: 0.5, ton: 0.5 }), siva: m('badana', G.SIVA_GLSL.replace('vec3(.150,.143,.131)', 'vec3(.560,.535,.480)').replace('gz*.85', 'gz*.18'), 1.8, [0.4, 0.4], { roughness: 0.95, color: 0xffffff }, { yosun: 0.6, ton: 0.12 }), kandil: new MeshStandardMaterial({ color: 0x2a1a0a, emissive: 0xffb45a, emissiveIntensity: 1.7, roughness: 0.4 }), talas: m('siva', G.SIVA_GLSL, 5, [1.6, 1.6], { roughness: 1, color: 0xe0b98a }, { yosun: 0, ton: 0.4 }), cini: m('cini', G.CINI_GLSL, 1.2, [2, 2], { roughness: 0.22, envMapIntensity: 1.1 }, { yosun: 0, ton: 0, puruz: 0.4 }), cini2: duz(0x0f5a60, 0.3), hali: m('hali', G.HALI_GLSL, 2.6, [1 / 0.62, 1 / 1.15], { roughness: 0.98 }, { yosun: 0, ton: 0 }), hali2: m('hali2', G.HALI_GLSL.replace('vec3(.150,.012,.014)', 'vec3(.012,.060,.036)').replace('vec3(.26,.028,.022)', 'vec3(.020,.105,.062)'), 2.6, [1 / 0.74, 1 / 1.2], { roughness: 0.98 }, { yosun: 0, ton: 0 }), kubbe: m('kubbe', G.KUBBE_GLSL, 0.6, [16, 1], { roughness: 0.92, side: DoubleSide }, { yosun: 0, ton: 0 }), boya_yesil: duz(0x17442f, 0.5), kiremit: m('tugla', G.TUGLA2_GLSL, 3.4, [1.7, 1.7], { roughness: 0.82, color: 0xe6c0a2 }, { yosun: 1.1, ton: 1 }), kor: new MeshStandardMaterial({ color: 0x120402, emissive: 0xff4210, emissiveIntensity: 1.6, roughness: 1 }), boya_s2: duz(0x8a6410, 0.44, 0, { side: DoubleSide }, { ton: 0.2 }), bez: m('kumas', G.KUMAS_GLSL, 1.8, [2, 2], { roughness: 0.95, color: 0x7f8c63, side: DoubleSide }, { yosun: 0.5 }), bez2: m('kumas', G.KUMAS_GLSL, 1.8, [2, 2], { roughness: 0.95, color: 0xa3764c, side: DoubleSide }, { yosun: 0.4 }), cuval: m('kumas', G.KUMAS_GLSL, 3.2, [3.2, 3.2], { roughness: 0.97, color: 0xc4b596 }, { yosun: 0.3 }), halat: m('kumas', G.KUMAS_GLSL, 3, [5, 20], { roughness: 0.95, color: 0xc4a066 }, { yosun: 0.3 }),
    deri: m('deri', G.DERI_GLSL, 2.6, [11, 11], { roughness: 0.56, color: 0xffffff, envMapIntensity: 0.8, emissive: 0x050608 }, { yosun: 0, ton: 0, puruz: 0.5 }), ceket: m('kumas', G.KUMAS_GLSL, 2.6, [9, 9], { roughness: 0.92, color: 0x49523a, envMapIntensity: 0.6, emissive: 0x040504 }, { yosun: 0, ton: 0 }), deri_k: m('deri', G.DERI_GLSL, 2.6, [11, 11], { roughness: 0.9, color: 0x5a5a5a, envMapIntensity: 0.25, emissive: 0x020303 }, { yosun: 0, ton: 0 }), ceket_k: m('kumas', G.KUMAS_GLSL, 2.6, [9, 9], { roughness: 0.95, color: 0x20251a, envMapIntensity: 0.25, emissive: 0x020303 }, { yosun: 0, ton: 0 }), siyah: duz(0x191b1f, 0.36, 0.55, { envMapIntensity: 1.1 }, { yosun: 0, ton: 0 }),
    mum: duz(0x9c9176, 0.55, 0, { emissive: 0x1a1206 }, { yosun: 0 }), gece: new MeshBasicMaterial({ color: 0x1a2a46 }), zduvar: m('orgu', G.orguGLSL(8, 5, 0.013), 3.6, [1, 1], { roughness: 0.8, envMapIntensity: 0.35 }, { yosun: 1, ton: 0, puruz: 0.55 }), zzemin: m('dose', G.orguGLSL(4, 3, 0.011), 2.8, [1, 1], { roughness: 0.62, envMapIntensity: 0.6 }, { yosun: 0.8, ton: 0, puruz: 0.7 }),
    cam_sicak: new MeshStandardMaterial({ color: 0x1a0e06, emissive: 0xff9a40, emissiveIntensity: 0.42, roughness: 0.3 }), ...['vitray', 'vitray_dis'].reduce((o, ad, i) => { const q = m('vitray', G.VITRAY_GLSL, 1, [1.6, 1.6], { roughness: 0.2, emissive: i ? 0xffb878 : 0x5870a0, emissiveIntensity: i ? 1.3 : 0.35 }, { yosun: 0, ton: 0 }); q.emissiveMap = q.map; o[ad] = q; return o; }, {}),
    cam: duz(0x0a0e12, 0.06, 0.2, { envMapIntensity: 2 }), porselen: duz(0x4a1f10, 0.2, 0, { envMapIntensity: 1.3 }), kemik: duz(0xb8ab8e, 0.66, 0, {}, { ton: 0.8 }), toprak: m('siva', G.SIVA_GLSL, 5, [0.6, 0.6], { roughness: 1, color: 0x6e4c30 }, { yosun: 0.6 }), kagit: duz(0x9a917c, 0.9), komur: duz(0x0b0a09, 0.9),
  };
}
/** Yapıyı Blender modeliyle giydirir: koddan gelen ortak malzemeli ağlar kalkar; çarpışma, ışık, yazılı ve parlayan parçalar kalır. parca: { düğüm: grup } */
export function giydir(D, ad, k, parca = {}, sakla = [], kok = 'sabit', ek = []) {
  const m = D.model?.[ad]; if (!m) return false; const ortak = new Set([...Object.values(D.M), ...ek]); ortak.delete(D.M.ampul); ortak.delete(D.M.kor);
  const sok = (g) => { for (const o of [...g.children]) if (o.isMesh && !o.userData.model && !sakla.includes(o) && [].concat(o.material).every((q) => ortak.has(q))) g.remove(o); };
  sok(k.kok || k); modelTak(m, kok, k.kok || k, D.MM, { temizle: false }); if (kok === 'sabit') icTak(m, k, k.kok || k, D.MM); for (const p in parca) if (m[p]) { sok(parca[p]); modelTak(m, p, parca[p], D.MM, { temizle: false }); } return true;
}
/** İç eşyalar ayrı grupta durur (k.ic): uzaktan çizilmez */
export function icTak(m, k, ust, MM) { if (!m.ic) return; const g = new Group(); modelTak(m, 'ic', g, MM, { temizle: false }); ust.add(g); (k.ic ??= []).push(g); }
/** Aynı parçadan çok sayıda. Karelere bölünür: ekranın dışında kalan kare çizilmez. l: Matrix4 dizisi */
export function modelCogalt(D, ad, dugum, l, kare = 9.6) {
  const g = new Group(), n = D.model?.[ad]?.[dugum], K = new Map(); if (!n) return g;
  for (const q of l) { const e = q.elements, a = Math.floor(e[12] / kare) + ':' + Math.floor(e[14] / kare); K.has(a) || K.set(a, []); K.get(a).push(q); }
  for (const c of K.values()) for (const [mt, geo] of n.p) { const m = new InstancedMesh(geo, D.MM[mt] || D.MM.demir, c.length); c.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.userData.model = true; g.add(m); }
  return g;
}
/** Tek bir hareketli parçayı giydirir: içindeki kod ağları kalkar, model gelir */
export function giy(D, ad, dugum, g) { if (!D.model?.[ad]?.[dugum]) return false; for (const o of [...g.children]) if (o.isMesh && !o.userData.model) g.remove(o); return modelTak(D.model[ad], dugum, g, D.MM, { temizle: false }); }
/** Modelin bir düğümünü gruba takar. temizle: grubun koddan gelen ağları kalkar, sakla listesindekiler kalır */
export function modelTak(model, dugum, grup, MM, { temizle = true, sakla = [], golge = true } = {}) {
  const d = model?.[dugum]; if (!d) return false; if (temizle) for (const m of [...grup.children]) if (m.isMesh && !sakla.includes(m)) { grup.remove(m); if (!m.geometry.userData?.ortak) m.geometry.dispose(); }
  for (const [ad, g] of d.p) { const m = new Mesh(g, MM[ad] || MM.demir); m.castShadow = golge && ad !== 'harc'; m.receiveShadow = true; m.userData.model = true; grup.add(m); } return true;
}
