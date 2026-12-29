// Karakter kafaları: Blender'da (araclar/blender/kafa.py) modellenen yüz, göz, saç ve gözlük.
// Boyun iskelete uyar, göz kırpar ve bakılan yere döner, konuşurken çene oynar.
import { BufferAttribute, BufferGeometry, SkinnedMesh, Mesh, Group, Matrix4, MeshStandardMaterial, TextureLoader, SRGBColorSpace, DoubleSide, RepeatWrapping, Vector3 } from 'three';
import { HAZIR } from './model.js';
import { clamp, lerp, smoothstep, gurultu3 } from '../yardimci/matematik.js';

const EY = 1.683, HZ = {}, T = {}, HEPSI = new Set(), _a = new Vector3();
const resim = (ad) => (T[ad] ??= (() => { const t = new TextureLoader().load(new URL(`../../gorsel/yuz/${ad}.jpg`, import.meta.url).href); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; return t; })());
export const kafaVar = (ad) => !!HAZIR.model?.['kafa-' + ad];

/** Göz kapağı ve çene biçimleri, kemik ağırlıkları, ayrı ayrı dönen gözler: kişi başına bir kez */
function hazirla(ad) {
  if (HZ[ad]) return HZ[ad]; const d = HAZIR.model['kafa-' + ad], q = d.ek, P = Object.fromEntries(d.kafa.p), g = P.ten, p = g.attributes.position, n = p.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), K = new Float32Array(n * 3), C = new Float32Array(n * 3);
  for (const k in P) P[k].setAttribute('color', P[k].attributes.aRenk);
  const c = Math.cos(q.eg), s = Math.sin(q.eg), Ez = 0.0735 - q.der, m = 0.0268 * q.aen, za = (x, y) => 0.0147 * Math.sqrt(Math.max(0, 1 - (x / 0.017) ** 2 - (y / 0.0148) ** 2));
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x), w = smoothstep(1.478, 1.572, y); I[i * 4] = 3; I[i * 4 + 1] = 4; W[i * 4] = 1 - w; W[i * 4 + 1] = w;
    const dx = ax - q.ara, dy = y - EY, dz = z - Ez, u = dx * c + dy * s, v = -dx * s + dy * c, t = clamp(u / q.en, -1, 1), kk = Math.pow(Math.max(0, 1 - t * t), 0.72), yu = q.ust * kk * (1 - 0.1 * t), yl = -q.alt * kk * (1 + 0.2 * t);
    if (dz > 0.003 && Math.abs(u) < q.en * 1.12 && v > yu - 0.0014 && v < yu + 0.0085) { const f = smoothstep(yu + 0.0085, yu + 0.0006, v), v2 = v - (yu - yl) * f, zf = za(u, v2) - za(u, v), dv = v2 - v; K[i * 3] = Math.sign(x) * -s * dv; K[i * 3 + 1] = c * dv; K[i * 3 + 2] = clamp(zf, -0.004, 0.004) * f; }
    const alt = EY - y, ys = alt <= 0 ? y : alt < 0.116 * q.boy ? EY - alt / q.boy : y + 0.116 * q.boy - 0.116, a = ax / m, cz = 1.6124 + q.ay + q.gul * 0.0052 * Math.min(1.3, a) ** 2 - 0.00035, e = 0.0007 + 0.017 * clamp((a - 0.9) / 0.6), cw = smoothstep(cz + e, cz - e, ys) * smoothstep(-0.005, 0.045, z) * smoothstep(1.54, 1.572, ys);
    if (cw > 0) { const ry = y - 1.652, C2 = Math.cos(0.17), S2 = Math.sin(0.17); C[i * 3 + 1] = (ry * C2 - z * S2 - ry) * cw; C[i * 3 + 2] = (z * C2 + ry * S2 - z) * cw; }
  }
  g.setAttribute('skinIndex', new BufferAttribute(I, 4)); g.setAttribute('skinWeight', new BufferAttribute(W, 4)); g.morphAttributes.position = [new BufferAttribute(K, 3), new BufferAttribute(C, 3)]; g.morphTargetsRelative = true;
  const G = P.goz, v = G.attributes.position, y2 = v.count / 2, ix = G.index.count / 2; P.gozler = [0, 1].map((k) => { const h = new BufferGeometry(), al = (at, b) => { const o = G.attributes[at], y = o.array.slice(k * y2 * b, (k + 1) * y2 * b); return new BufferAttribute(y, b, o.normalized); }, po = al('position', 3), mer = new Vector3((k ? 1 : -1) * q.ara, EY, Ez); for (let i = 0; i < y2; i++) po.setXYZ(i, po.getX(i) - mer.x, po.getY(i) - mer.y, po.getZ(i) - mer.z); h.setAttribute('position', po); h.setAttribute('normal', al('normal', 3)); h.setAttribute('color', al('color', 4)); h.setIndex(Array.from(G.index.array.slice(k * ix, (k + 1) * ix), (j) => j - k * y2)); return { g: h, mer }; });
  P.q = q; return (HZ[ad] = P);
}

export class Kafa {
  /** islak: yağmur altında; doku: başka bir ten dokusu (yaralı gibi); ton: ten koyuluğu */
  constructor(fig, ad, { islak = false, doku = ad, ton = 0.62, golge = true } = {}) {
    const P = hazirla(ad), b = fig.kemik.bas, o = fig.dinlenme.bas; this.f = fig; this.ad = ad; this.m = []; this.kirp = 1 + Math.random() * 3; this.ks = 0; this.ag = 0; this.sac = Math.random() * 9; this.bx = this.by = 0; this.konus = 0; this.korku = 0; this.olu = 0; this.ac = 0; this.bakma = false;
    const M = (e) => { const q = new MeshStandardMaterial({ vertexColors: true, ...e }); q.userData.renk = q.color.clone(); this.m.push(q); return q; }, ek = (geo, mat, gl) => { const q = new Mesh(geo, mat); q.position.set(-o.x, -o.y, -o.z); q.castShadow = gl && golge; q.receiveShadow = true; q.frustumCulled = false; b.add(q); return q; };
    const ten = (this.ten = new SkinnedMesh(P.ten, M({ map: resim(doku), roughness: islak ? 0.4 : 0.62, envMapIntensity: islak ? 0.8 : 0.45 }))); ten.material.color.setScalar(ton); ten.material.userData.renk.setScalar(ton); ten.bind(fig.iskelet, new Matrix4()); ten.castShadow = golge; ten.receiveShadow = true; ten.frustumCulled = false; fig.kok.add(ten);
    ek(P.sac, M({ map: resim('tel'), roughness: islak ? 0.36 : 0.58, envMapIntensity: islak ? 0.9 : 0.6, side: DoubleSide, color: 0xffffff }), true);
    if (P.cerceve) ek(P.cerceve, M({ roughness: 0.2, envMapIntensity: 1.2 }), false); if (P.altin) ek(P.altin, M({ roughness: 0.28, metalness: 0.9, envMapIntensity: 1.3 }), false); if (P.mercek) ek(P.mercek, new MeshStandardMaterial({ color: 0xdfe8f2, roughness: 0.04, envMapIntensity: 1.6, transparent: true, opacity: 0.1, depthWrite: false, side: DoubleSide }), false).castShadow = false;
    const gm = M({ roughness: 0.07, envMapIntensity: 1.2, color: ad === 'cin' ? 0xd0d0d0 : 0x8c8c8c }); this.goz = P.gozler.map(({ g, mer }) => { const q = new Mesh(g, gm); q.position.set(mer.x - o.x, mer.y - o.y, mer.z - o.z); q.rotation.order = 'YXZ'; q.receiveShadow = true; q.frustumCulled = false; b.add(q); return q; }); HEPSI.add(this);
  }
  /** Yanma: g 0..1 */
  yak(g) { for (const q of this.m) q.color.copy(q.userData.renk).multiplyScalar(lerp(1, 0.12, g)); }
  adim(t, dt, kam) {
    const e = this.ten.morphTargetInfluences, y = (a, b, h) => lerp(a, b, 1 - Math.exp(-dt * h)); if (this.olu) { e[0] = y(e[0], this.olu === 2 ? 1 : 0.42, 4); e[1] = y(e[1], 0.38, 3); this.by = y(this.by, 0.12, 2); this.bx = y(this.bx, -0.22, 2); } else {
      this.kirp -= dt; if (this.kirp < 0) this.kirp = 1.6 + Math.random() * (this.korku > 0.5 ? 2 : 4); const k = this.kirp < 0.17 ? Math.sin((this.kirp / 0.17) * Math.PI) : 0; e[0] = Math.max(k, -0.12 * this.korku); const n = t * 1.0 + this.sac, ses = this.konus ? clamp(0.16 + 0.62 * Math.abs(gurultu3(n * 7.3, 3, this.sac)) + 0.35 * Math.abs(Math.sin(n * 13.7)) * (0.5 + gurultu3(n * 2.1, 9, 1))) : 0; this.ag = y(this.ag, Math.max(ses, this.ac, 0.05 * this.korku), 22); e[1] = this.ag;
      let hy = 0.16 * gurultu3(Math.floor(n * 0.9) * 3.7, 1, this.sac), hx = 0.07 * gurultu3(Math.floor(n * 0.9) * 5.1, 7, this.sac); if (kam && !this.bakma) { _a.copy(kam); this.f.kemik.bas.worldToLocal(_a); _a.y -= 0.118; const u = Math.atan2(_a.x, _a.z), m = _a.length(); if (Math.abs(u) < 0.95 && m < 7) { hy = u + hy * 0.2; hx = -Math.atan2(_a.y, Math.hypot(_a.x, _a.z)) + hx * 0.2; } } this.by = y(this.by, clamp(hy, -0.5, 0.5), 16); this.bx = y(this.bx, clamp(hx, -0.3, 0.3), 16); }
    for (const q of this.goz) q.rotation.set(this.bx, this.by, 0);
  }
}
/** Kim konuşuyor, daha kaç saniye: ağzı oynar */
export const AGIZ = { kim: null, kalan: 0 }, AGIZ_AD = { surucu: 'omer', taklit: 'mehdi' };
/** Ekranda görünen bütün yüzler; her karede bir kez */
export function yuzleriOynat(t, dt, kam) { AGIZ.kalan -= dt; const kim = AGIZ.kalan > 0 ? AGIZ_AD[AGIZ.kim] || AGIZ.kim : null; for (const k of HEPSI) { if (!k.f.kok.visible || !k.f.kok.parent) continue; const p = k.f.kok.position; if (kam && Math.hypot(kam.x - p.x, kam.z - p.z) > 26 && k.f.kok.parent.isScene) continue; k.konus = k.ad === kim ? 1 : 0; k.adim(t, dt, kam); } }
