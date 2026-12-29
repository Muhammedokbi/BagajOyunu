// Motorda (motor/) elle yapılan düzeltmeler: model/duzeltmeler.json içindeki taşınan, döndürülen, gizlenen nesneler oyuna uygulanır.
// Dosya boşsa ya da yoksa hiçbir şey değişmez. Biçimi motor/cekirdek/src/duzeltme.rs yazar; biri değişirse öbürü de değişir.
// Yalnız görüntü taşınır: çarpışma kutuları ve görev noktaları yerinde kalır.
import { Matrix4, Vector3, Box3 } from 'three';

const DOSYA = new URL('../../model/duzeltmeler.json', import.meta.url), a = new Vector3(), B = new Box3();
export async function duzeltmeleriOku() { try { const y = await fetch(DOSYA); return y.ok ? ((await y.json()).duzeltme || []) : []; } catch { return []; } }

/** Dünya matrisi (satır satır 3x4) → Matrix4 */
const matris = (m) => new Matrix4().set(...m, 0, 0, 0, 1);
const ortaUzak = (geo, w, o) => { geo.boundingBox || geo.computeBoundingBox(); return B.copy(geo.boundingBox).applyMatrix4(w).getCenter(a).distanceTo(o); };
/** Ağı olduğu yerde dünya matrisiyle taşır */
function tasi(m, M) { const U = m.parent.matrixWorld, y = U.clone().invert().multiply(M).multiply(U); m.matrixAutoUpdate && m.updateMatrix(); m.matrix.premultiply(y); m.matrix.decompose(m.position, m.quaternion, m.scale); m.updateMatrixWorld(true); }

/** Modeldeki adlı nesne: köşeleri taşınır */
function modelde(D, k, M, aglar) {
  const mod = D.model?.[k.dosya], n = mod?.n; if (!n) return false; const o = k.model_orta, uz = (q) => Math.hypot(q[2][0] - o[0], q[2][1] - o[1], q[2][2] - o[2]);
  let q = n[k.sira]; if (!q || uz(q) > 0.05) q = n.reduce((e, y) => (uz(y) < uz(e) ? y : e)); if (uz(q) > 0.4) return false;
  for (const [dugum, mal, k0, kn] of q[1]) {
    const geo = mod[dugum]?.p.find(([ad]) => ad === mal)?.[1], ag = geo && aglar.get(geo)?.[0]; if (!ag) continue; const y = ag.matrixWorld.clone().invert().multiply(M).multiply(ag.matrixWorld), P = geo.attributes.position, N = geo.attributes.normal;
    for (let i = k0; i < k0 + kn; i++) { if (k.gizli) { P.setXYZ(i, P.getX(k0), P.getY(k0), P.getZ(k0)); continue; } a.fromBufferAttribute(P, i).applyMatrix4(y); P.setXYZ(i, a.x, a.y, a.z); a.fromBufferAttribute(N, i).transformDirection(y); N.setXYZ(i, a.x, a.y, a.z); }
    P.needsUpdate = N.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere();
  } return true;
}
/** Birden çok yere konan model: o yerdeki kopyası taşınır */
function yerlesimde(D, k, M, aglar) {
  const o = a.clone().set(...k.orta), w = new Matrix4(), y = new Matrix4(); let n = 0;
  for (const [, geo] of D.model?.[k.dosya]?.[k.dugum]?.p || []) for (const m of aglar.get(geo) || []) {
    if (!m.isInstancedMesh) { if (yakinMi(D, k, m.matrixWorld, o)) { if (k.gizli) m.visible = false; else tasi(m, M); n++; } continue; }
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, y); if (!yakinMi(D, k, w.multiplyMatrices(m.matrixWorld, y), o)) continue; y.premultiply(m.matrixWorld.clone().invert().multiply(M).multiply(m.matrixWorld)); if (k.gizli) y.scale(a.set(0, 0, 0)); m.setMatrixAt(i, y); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere?.(); n++; }
  } return n > 0;
}
/** Düğümün bütün malzemeleriyle birlikte kutusunun ortası kayıttaki yerde mi */
function yakinMi(D, k, w, o) { const l = D.model[k.dosya][k.dugum].p, T = new Box3(); for (const [, g] of l) { g.boundingBox || g.computeBoundingBox(); T.union(g.boundingBox); } return T.applyMatrix4(w).getCenter(new Vector3()).distanceTo(o) < 0.12; }
/** Kodla kurulan parça: yerinden tanınır */
function kodda(D, k, M) {
  const kok = D.yer?.[k.yer]?.ins?.kok; if (!kok) return false; const o = new Vector3(...k.orta); let en = null, eu = 0.03;
  kok.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || m.userData.model) return; const u = ortaUzak(m.geometry, m.matrixWorld, o); if (u < eu) { eu = u; en = m; } });
  if (!en) return false; if (k.gizli) en.visible = false; else tasi(en, M); return true;
}

/** Dünya kurulduktan sonra bir kez çağrılır. Uygulanan sayıyı döndürür */
export function duzeltmeleriUygula(D, liste) {
  if (!liste.length) return 0; D.sahne.updateMatrixWorld(true); const aglar = new Map(); D.sahne.traverse((m) => { if (m.isMesh && m.userData.model) { const l = aglar.get(m.geometry); l ? l.push(m) : aglar.set(m.geometry, [m]); } }); let n = 0;
  for (const k of liste) try { const M = matris(k.m); if (k.tur === 'model' ? modelde(D, k, M, aglar) : k.tur === 'yerlesim' ? yerlesimde(D, k, M, aglar) : kodda(D, k, M)) n++; else console.warn('düzeltmenin nesnesi yok:', k.nesne); } catch (e) { console.warn('düzeltme uygulanamadı:', k.nesne, e); }
  return n;
}
