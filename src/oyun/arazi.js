// Oyunun açık arazisi: zemin parçaları, yol, dere, köprüler, patika işaretleri ve orman.
import { BufferGeometry, BufferAttribute, Mesh, InstancedMesh, Group, Matrix4, Quaternion, Euler, Vector3, Color, MeshStandardMaterial, BoxGeometry, CylinderGeometry } from 'three';
import { X0, Z0, NX, NZ, IZ, izgaraY, zeminY, patikaUzak, dereUzak, suY, PATIKA, DERE, KOPRU, YER, SINIR, BOSLUK, cizgiUzak } from './harita.js';
import { asfaltMalzemesi, zeminMalzemesi } from '../dunya/zemin.js';
import { agacCesitleri, bitkiCesitleri, ormanMalzemeleri } from '../dunya/orman.js';
import { dokuPisir, ZEMIN_GLSL, ASFALT_GLSL } from '../yardimci/pisir.js';
import { ortak, KATMAN } from '../efekt/ortak.js';
import { rastgele, clamp, lerp, smoothstep, fbm2, TAU } from '../yardimci/matematik.js';

const nefes = () => new Promise((r) => setTimeout(r, 0));

function suMalzemesi() {
  const m = new MeshStandardMaterial({ color: 0x05080a, roughness: 0.07, envMapIntensity: 1.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uZaman = ortak.uZaman; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSu; uniform float uZaman; uniform mat3 normalMatrix;
      float sg(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
      float dalga(vec2 p){ return sg(p*vec2(2.2,1.1)+vec2(0.,uZaman*1.5))*.6+sg(p*vec2(6.,3.)+vec2(0.,uZaman*2.6))*.3+sg(p*vec2(15.,9.)+vec2(uZaman*.6,uZaman*3.4))*.14; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n float kopuk = smoothstep(.70,.92, dalga(vSu*1.3+4.)+smoothstep(1.5,2.7,abs(vSu.x))*.28); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20,.22,.23), kopuk*.55);')
      .replace('#include <normal_fragment_maps>', '{ vec2 e=vec2(.05,0.); float h=dalga(vSu); vec3 n=normalize(vec3(h-dalga(vSu+e), .10, h-dalga(vSu+e.yx))); normal=normalize(normalMatrix*n); }');
  };
  return m;
}

export async function araziKur(renderer, carpisma, { yogunluk = 1, ilerle = () => {} } = {}) {
  const kok = new Group(), zemin = dokuPisir(renderer, 1024, ZEMIN_GLSL, { guc: 3.2 }), asfalt = dokuPisir(renderer, 1024, ASFALT_GLSL, { guc: 1.6 }), zm = zeminMalzemesi(zemin, { patika: true }), parcalar = [];
  const mal = ormanMalzemeleri(renderer); ilerle(0.1); await nefes();

  // --- zemin: 40 m'lik parçalar ---
  const B = 32, c = YER.cukur;
  for (let bj = 0; bj < NZ - 1; bj += B) for (let bi = 0; bi < NX - 1; bi += B) {
    const w = Math.min(B, NX - 1 - bi), h = Math.min(B, NZ - 1 - bj), n = (w + 1) * (h + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n), I = [];
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
      const gi = bi + i, gj = bj + j, x = X0 + gi * IZ, z = Z0 + gj * IZ, k = i + j * (w + 1), dx = izgaraY(gi - 1, gj) - izgaraY(gi + 1, gj), dz = izgaraY(gi, gj - 1) - izgaraY(gi, gj + 1), l = Math.hypot(dx, 2 * IZ, dz);
      P.set([x, izgaraY(gi, gj) - (Math.abs(x) < 3.2 ? 0.06 : 0), z], k * 3); N.set([dx / l, (2 * IZ) / l, dz / l], k * 3); K[k] = smoothstep(1.7, 0.4, patikaUzak(x, z)) + smoothstep(4.4, 2.6, dereUzak(x, z)) * 0.8;
      if (i < w && j < h) { const mx = x + IZ / 2, mz = z + IZ / 2; if (Math.hypot(mx - c.x, mz - c.z) < 2.95 || Math.abs(mx) < 2.4) continue; I.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2); }
    }
    if (!I.length) continue; const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('patika', new BufferAttribute(K, 1)); g.setIndex(I); g.computeBoundingSphere();
    const m = new Mesh(g, zm); m.receiveShadow = true; m.matrixAutoUpdate = false; kok.add(m); parcalar.push({ tur: 'zemin', m, b: g.boundingSphere });
  }
  ilerle(0.25); await nefes();

  // --- asfalt ---
  { const P = [], U = [], I = [], en = 11; for (let j = 0, z = SINIR.z0 - 12; z <= SINIR.z1 + 12; z += 1, j++) for (let i = 0; i < en; i++) { const d = -3.35 + (i * 6.7) / (en - 1); P.push(-d, 0, z); U.push(d, z); if (j && i) { const a = (j - 1) * en + i - 1, b = j * en + i - 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); const m = new Mesh(g, asfaltMalzemesi(asfalt)); m.receiveShadow = true; kok.add(m); parcalar.push({ tur: 'yol', m }); }

  // --- dere ---
  { const P = [], U = [], I = []; let u = 0, s = 0; for (let i = 1; i < DERE.length; i++) { const [ax, az] = DERE[i - 1], [bx, bz] = DERE[i], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.5); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const t = k / n, x = lerp(ax, bx, t), z = lerp(az, bz, t), nx = (bz - az) / L, nz = -(bx - ax) / L; for (const y of [-1, 1]) { P.push(x + nx * 3.4 * y, suY(z), z + nz * 3.4 * y); U.push(3.4 * y, u + t * L); } if (s++) { const q = s * 2 - 2; I.push(q - 2, q, q - 1, q - 1, q, q + 1); } } u += L; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(4) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
    const m = new Mesh(g, suMalzemesi()); m.receiveShadow = true; kok.add(m); }

  // --- köprüler ---
  const ahsap = new MeshStandardMaterial({ color: 0x2e241a, roughness: 0.72 }), kopruler = [];
  for (const k of KOPRU) { const y = Math.max(zeminY(k.x - 5, k.z), zeminY(k.x + 5, k.z), suY(k.z) + 0.75) + 0.06, r = rastgele(k.z + 200); const g = new Group(); g.position.set(k.x, y, k.z);
    for (let i = 0; i < 36; i++) { const t = new Mesh(new BoxGeometry(0.27, 0.06, 1.9 + r() * 0.2), ahsap); t.position.set(-4.58 + i * 0.31, 0, (r() - 0.5) * 0.08); t.rotation.y = (r() - 0.5) * 0.05; t.castShadow = t.receiveShadow = true; g.add(t); }
    for (const s of [-1, 1]) { const d = new Mesh(new CylinderGeometry(0.11, 0.12, 10.9, 7), ahsap); d.rotation.z = Math.PI / 2; d.position.set(0.8, -0.15, s * 0.7); g.add(d); for (let i = -2; i <= 3; i++) { const p = new Mesh(new BoxGeometry(0.08, 1, 0.08), ahsap); p.position.set(i * 1.75 + 0.2, 0.45, s * 0.95); p.castShadow = true; g.add(p); } const u = new Mesh(new BoxGeometry(10.4, 0.07, 0.07), ahsap); u.position.set(0.8, 0.9, s * 0.95); u.castShadow = true; g.add(u); carpisma.kutu(k.x + 0.8, k.z + s * 1.0, 5.2, 0.08, 0, y - 1, y + 1.1, { gor: false }); }
    kok.add(g); kopruler.push(g); carpisma.duzlem(k.x + 0.8, k.z, 5.5, 1.0, 0, y + 0.03); parcalar.push({ tur: 'nesne', m: g, b: { center: g.position, radius: 7 } }); }

  // --- patika kazıkları: kırmızı beyaz işaret, fenerde parlar ---
  { const l = []; const r = rastgele(71); for (const p of PATIKA) { let art = 6; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az); for (; art < L; art += 15) { const t = art / L, s = r() < 0.5 ? 1 : -1, x = lerp(ax, bx, t) + ((bz - az) / L) * 1.25 * s, z = lerp(az, bz, t) - ((bx - ax) / L) * 1.25 * s; if (dereUzak(x, z) < 5 || Object.values(YER).some((m) => Math.hypot(x - m.x, z - m.z) < m.r - 2)) continue; l.push(new Matrix4().compose(new Vector3(x, zeminY(x, z), z), new Quaternion().setFromEuler(new Euler((r() - 0.5) * 0.16, Math.atan2(bx - ax, bz - az), (r() - 0.5) * 0.16)), new Vector3(1, 1, 1))); } art -= L; } }
    const parca = (g, y, mat) => { g.translate(0, y, 0); const m = new InstancedMesh(g, mat, l.length); l.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = true; m.frustumCulled = false; kok.add(m); };
    parca(new BoxGeometry(0.09, 1.05, 0.09), 0.5, ahsap); parca(new BoxGeometry(0.096, 0.15, 0.096), 0.9, new MeshStandardMaterial({ color: 0xc9c5ba, roughness: 0.5, emissive: 0x1a1917 })); parca(new BoxGeometry(0.097, 0.09, 0.097), 0.78, new MeshStandardMaterial({ color: 0x9c1d12, roughness: 0.5, emissive: 0x220402 })); }
  ilerle(0.35); await nefes();

  // --- orman ---
  const cesit = agacCesitleri(), bitki = bitkiCesitleri(), r = rastgele(1994), e = new Euler(), q = new Quaternion(), S = new Vector3(), T = new Vector3(), M = new Matrix4(), renk = new Color(), P = 40, G = 3.35 / Math.sqrt(yogunluk), agaclar = [];
  const acik = (x, z, ek) => { for (const k in YER) { const m = YER[k]; if (Math.hypot(x - m.x, z - m.z) < m.r + ek) return k; } return BOSLUK.some(([n, y]) => cizgiUzak(n, x, z) < y) ? 'bos' : null; };
  for (let z0 = SINIR.z0 - 8; z0 < SINIR.z1 + 8; z0 += P) { for (let x0 = SINIR.x0 - 6; x0 < 34; x0 += P) {
    const l = cesit.map(() => []), b = bitki.map(() => []);
    for (let z = z0; z < z0 + P; z += G) for (let x = x0; x < x0 + P; x += G) {
      const px = x + r() * G * 0.95, pz = z + r() * G * 0.95, a = Math.abs(px), zar = r(), tur = r(), t2 = r(); if (a < 6.2 || px > 33 || pz > SINIR.z1 + 10) continue;
      const kum = fbm2(px * 0.04 + 9, pz * 0.04, 2), mz = Math.hypot(px - YER.mezarlik.x, pz - YER.mezarlik.z) < YER.mezarlik.r + 13; if (zar > 0.66 + kum * 0.6) continue; if (acik(px, pz, mz ? -3 : 0.5) && !(mz && t2 < 0.12)) continue; if (dereUzak(px, pz) < 4.2) continue;
      const pt = patikaUzak(px, pz); let k = tur < 0.62 ? Math.floor(t2 * 3) : tur < 0.9 ? 3 + Math.floor(t2 * 2) : 5 + Math.floor(t2 * 2); if (mz && tur < 0.6) k = tur < 0.4 ? 7 : 5; if (pt < (k === 3 || k === 4 ? 1.9 : 1.25)) continue;
      const o = k < 3 ? 0.82 + r() * 0.42 : k === 7 ? 0.8 + r() * 0.5 : 0.6 + r() * 0.75; e.set((r() - 0.5) * 0.07, r() * TAU, (r() - 0.5) * 0.07); T.set(px, zeminY(px, pz) - 0.08, pz); S.set(o * (0.9 + r() * 0.25), o, o * (0.9 + r() * 0.25)); const v = 0.72 + r() * 0.5;
      l[k].push([M.compose(T, q.setFromEuler(e), S).clone(), renk.setRGB(v, v, v * 0.96).clone()]); if (px < 12) { carpisma.daire(px, pz, cesit[k].r * o, { y0: T.y - 1, y1: T.y + 9 }); agaclar.push([px, pz]); }
    }
    for (let i = 0; i < 330 * yogunluk; i++) { const x = x0 + r() * P, z = z0 + r() * P, t = r(), u = r(); if (Math.abs(x) < 4.2 || x > 16) continue; const pt = patikaUzak(x, z); if (pt < 0.8 + u * 0.8 || dereUzak(x, z) < 3.4 || acik(x, z, -3 + u * 2)) continue; const m = fbm2(x * 0.16, z * 0.16, 2); if (t > 0.6 + m) continue; const k = m > 0.05 ? 0 : u < 0.72 ? 1 : 2, o = (0.4 + r() * r() * 0.95) * (k === 1 ? 1.15 : 1); e.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); T.set(x, zeminY(x, z) - 0.05, z); S.setScalar(o); const v = 0.5 + r() * 0.65; b[k].push([M.compose(T, q.setFromEuler(e), S).clone(), renk.setRGB(v, v, v * 0.92).clone()]); }
    const merkez = new Vector3(x0 + P / 2, 0, z0 + P / 2), yap = (geo, mat, der, liste, golge) => { const m = new InstancedMesh(geo, mat, liste.length); liste.forEach(([a, k], i) => { m.setMatrixAt(i, a); if (der) m.setColorAt(i, k); }); m.castShadow = golge; m.receiveShadow = true; if (der) m.customDepthMaterial = der; m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.visible = false; kok.add(m); return m; };
    l.forEach((a, k) => { if (!a.length) return; const y = yap(cesit[k].govde, mal.govde, null, a, true), d = { tur: 'agac', yakin: y, yaprak: yap(cesit[k].yaprak, mal.yaprak.m, mal.yaprak.d, a, k >= 3), merkez }; if (cesit[k].uzak) { d.uzak = yap(cesit[k].uzak, mal.govde, null, a, false); d.uzak.instanceMatrix = y.instanceMatrix; } parcalar.push(d); });
    b.forEach((a, k) => { if (a.length) parcalar.push({ tur: 'ot', m: yap(bitki[k], mal.ot.m, mal.ot.d, a, true), merkez }); });
  } ilerle(0.35 + 0.6 * ((z0 - SINIR.z0) / 300)); await nefes(); }

  /** Sisin yuttuğu parçaları çizme */
  const eleme = (kam, menzil) => {
    for (const p of parcalar) {
      if (p.tur === 'yol') { p.m.visible = Math.abs(kam.x) < menzil; continue; } if (p.b) { p.m.visible = p.b.center.distanceTo(kam) - p.b.radius < menzil; continue; }
      const u = Math.hypot(Math.max(0, Math.abs(kam.x - p.merkez.x) - P / 2), Math.max(0, Math.abs(kam.z - p.merkez.z) - P / 2));
      if (p.tur === 'ot') { p.m.visible = u < Math.min(menzil, 34); continue; } const g = u < menzil, y = u < 14 || !p.uzak; p.yaprak.visible = g; p.yakin.visible = g && y; if (p.uzak) p.uzak.visible = g && !y; if (u < 22 && Math.abs(kam.x) < 26) p.yakin.layers.enable(KATMAN.YANSIMA); else p.yakin.layers.disable(KATMAN.YANSIMA);
    }
  };
  return { kok, kopruler, eleme, zeminDoku: zemin, asfaltDoku: asfalt, agacSayi: agaclar.length, agaclar, malzeme: mal };
}
export { clamp };
