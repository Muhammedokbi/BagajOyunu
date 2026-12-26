// İşaretli uzaklık alanlarından (SDF) yumuşak hatlı üçgen ağ üretir.
// Araba gövdesi, insan figürleri ve eller hazır model olmadan böyle yontuluyor.
import { BufferGeometry, BufferAttribute } from 'three';

// ---------- ilkel şekiller ----------
export const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);

export const kutu = (x, y, z, bx, by, bz, r = 0) => {
  const qx = Math.abs(x) - bx + r, qy = Math.abs(y) - by + r, qz = Math.abs(z) - bz + r;
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
export const elips = (x, y, z, rx, ry, rz) => {
  const ax = x / rx, ay = y / ry, az = z / rz;
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / rx, by = ay / ry, bz = az / rz;
  const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** İki ucu farklı kalınlıkta kapsül */
export const kapsul = (x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) => {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const pax = x - ax, pay = y - ay, paz = z - az;
  let h = (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz);
  h = h < 0 ? 0 : h > 1 ? 1 : h;
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
};
/** Düzlemde çokgen uzaklığı; p: [u0,v0,u1,v1,...] */
export function cokgen(p) {
  const n = p.length / 2;
  return (u, v) => {
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i, i++) {
      const ix = p[i * 2], iy = p[i * 2 + 1], jx = p[j * 2], jy = p[j * 2 + 1];
      const ex = jx - ix, ey = jy - iy, wx = u - ix, wy = v - iy;
      const t = clamp01((wx * ex + wy * ey) / (ex * ex + ey * ey));
      const bx = wx - ex * t, by = wy - ey * t;
      const q = bx * bx + by * by;
      if (q < d) d = q;
      const c1 = v >= iy, c2 = v < jy, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
}
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

// ---------- yüzey ağı (surface nets) ----------
/**
 * f(x,y,z) -> uzaklık. min/max kutusu içinde h aralıklı ızgara.
 * renk(x,y,z,nx,ny,nz) -> [r,g,b] verilirse tepe rengi yazılır.
 */
export function agUret(f, min, max, h, { renk = null, pay = 1.35, keskin = 0.3 } = {}) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1;
  const ny = Math.ceil((max[1] - min[1]) / h) + 1;
  const nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const X = nx, XY = nx * ny;
  const val = new Float32Array(XY * nz).fill(1e3);
  const bakildi = new Uint8Array(XY * nz);
  const hucre = new Int32Array(XY * nz).fill(-1);
  const B = 8, yaricap = Math.sqrt(3) * B * h * 0.5 * pay;
  const bloklar = [];

  for (let bz = 0; bz < nz - 1; bz += B)
    for (let by = 0; by < ny - 1; by += B)
      for (let bx = 0; bx < nx - 1; bx += B) {
        const c = f(min[0] + (bx + B / 2) * h, min[1] + (by + B / 2) * h, min[2] + (bz + B / 2) * h);
        if (Math.abs(c) > yaricap) continue;
        bloklar.push(bx, by, bz);
        const ex = Math.min(bx + B, nx - 1), ey = Math.min(by + B, ny - 1), ez = Math.min(bz + B, nz - 1);
        for (let k = bz; k <= ez; k++)
          for (let j = by; j <= ey; j++) {
            let id = bx + j * X + k * XY;
            for (let i = bx; i <= ex; i++, id++) {
              if (bakildi[id]) continue;
              bakildi[id] = 1;
              val[id] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
            }
          }
      }

  const pos = [], idx = [];
  const kose = [0, 1, X, X + 1, XY, XY + 1, XY + X, XY + X + 1];
  const kenar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  let sayi = 0;
  for (let b = 0; b < bloklar.length; b += 3) {
    const bx = bloklar[b], by = bloklar[b + 1], bz = bloklar[b + 2];
    const ex = Math.min(bx + B, nx - 1), ey = Math.min(by + B, ny - 1), ez = Math.min(bz + B, nz - 1);
    for (let k = bz; k < ez; k++) for (let j = by; j < ey; j++) for (let i = bx; i < ex; i++) {
      const id = i + j * X + k * XY;
      let maske = 0;
      for (let c = 0; c < 8; c++) { v[c] = val[id + kose[c]]; if (v[c] < 0) maske |= 1 << c; }
      if (maske === 0 || maske === 255) continue;
      let px = 0, py = 0, pz = 0, n = 0;
      for (const [a, c] of kenar) {
        if ((v[a] < 0) === (v[c] < 0)) continue;
        const t = v[a] / (v[a] - v[c]);
        px += (a & 1) + ((c & 1) - (a & 1)) * t;
        py += ((a >> 1) & 1) + (((c >> 1) & 1) - ((a >> 1) & 1)) * t;
        pz += ((a >> 2) & 1) + (((c >> 2) & 1) - ((a >> 2) & 1)) * t;
        n++;
      }
      pos.push(min[0] + (i + px / n) * h, min[1] + (j + py / n) * h, min[2] + (k + pz / n) * h);
      hucre[id] = sayi++;
    }
  }
  const dortgen = (a, b, c, d, ters) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (ters) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  };
  for (let b = 0; b < bloklar.length; b += 3) {
    const bx = bloklar[b], by = bloklar[b + 1], bz = bloklar[b + 2];
    const ex = Math.min(bx + B, nx - 1), ey = Math.min(by + B, ny - 1), ez = Math.min(bz + B, nz - 1);
    for (let k = Math.max(bz, 1); k < ez; k++) for (let j = Math.max(by, 1); j < ey; j++) for (let i = Math.max(bx, 1); i < ex; i++) {
      const id = i + j * X + k * XY, s = val[id] < 0;
      if (s !== val[id + 1] < 0) dortgen(hucre[id - X - XY], hucre[id - XY], hucre[id], hucre[id - X], !s);
      if (s !== val[id + X] < 0) dortgen(hucre[id - 1 - XY], hucre[id - 1], hucre[id], hucre[id - XY], !s);
      if (s !== val[id + XY] < 0) dortgen(hucre[id - 1 - X], hucre[id - X], hucre[id], hucre[id - 1], !s);
    }
  }

  // Tepeleri gerçek yüzeye oturt, normali alanın eğiminden al.
  const P = new Float32Array(pos), N = new Float32Array(P.length);
  const C = renk ? new Float32Array(P.length) : null;
  const e = h * keskin;
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i], y = P[i + 1], z = P[i + 2], gx = 0, gy = 1, gz = 0;
    for (let tur = 0; tur < 2; tur++) {
      gx = f(x + e, y, z) - f(x - e, y, z);
      gy = f(x, y + e, z) - f(x, y - e, z);
      gz = f(x, y, z + e) - f(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1;
      gx /= l; gy /= l; gz /= l;
      if (tur === 0) {
        const d = Math.max(-h, Math.min(h, f(x, y, z)));
        x -= gx * d; y -= gy * d; z -= gz * d;
      }
    }
    P[i] = x; P[i + 1] = y; P[i + 2] = z;
    N[i] = gx; N[i + 1] = gy; N[i + 2] = gz;
    if (C) { const c = renk(x, y, z, gx, gy, gz); C[i] = c[0]; C[i + 1] = c[1]; C[i + 2] = c[2]; }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(P, 3));
  g.setAttribute('normal', new BufferAttribute(N, 3));
  if (C) g.setAttribute('color', new BufferAttribute(C, 3));
  g.setIndex(new BufferAttribute(sayi > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  return g;
}

/**
 * Bir gruptaki aynı malzemeli, hareketsiz ağları tek çizime indirir. Ekran kartına giden çağrı sayısı düşer.
 * haric: birleştirilmeyecek malzemeler (parlaklığı ya da dokusu ayrı yönetilenler zaten tek parça)
 */
export function kaynastir(grup, Mesh) {
  const kume = new Map();
  for (const m of grup.children.slice()) {
    if (!m.isMesh || m.children.length || m.isInstancedMesh || m.isSkinnedMesh) continue;
    const k = m.material.uuid + m.layers.mask + m.castShadow + (m.geometry.attributes.color ? 'r' : ''); if (!kume.has(k)) kume.set(k, []); kume.get(k).push(m);
  }
  for (const l of kume.values()) {
    if (l.length < 2) continue;
    const g = birlestir(l.map((m) => {
      m.updateMatrix(); const s = m.geometry.clone(), y = new BufferGeometry(), n = s.attributes.position.count;
      for (const ad of ['position', 'normal', 'uv', ...(s.attributes.color ? ['color'] : [])]) y.setAttribute(ad, s.attributes[ad] ?? new BufferAttribute(new Float32Array(n * 2), 2));
      if (s.index) y.setIndex(s.index); return y.applyMatrix4(m.matrix);
    }));
    const y = new Mesh(g, l[0].material); y.castShadow = l[0].castShadow; y.receiveShadow = true; y.layers.mask = l[0].layers.mask; l.forEach((m) => grup.remove(m)); grup.add(y);
  }
}

/** Aynı öznitelikleri taşıyan geometrileri tek parçada birleştirir. */
export function birlestir(liste) {
  const g = new BufferGeometry();
  const adlar = Object.keys(liste[0].attributes);
  let toplam = 0, iToplam = 0;
  for (const p of liste) { toplam += p.attributes.position.count; iToplam += p.index ? p.index.count : p.attributes.position.count; }
  for (const ad of adlar) {
    const boy = liste[0].attributes[ad].itemSize;
    const dizi = new Float32Array(toplam * boy);
    let o = 0;
    for (const p of liste) { dizi.set(p.attributes[ad].array, o); o += p.attributes[ad].array.length; }
    g.setAttribute(ad, new BufferAttribute(dizi, boy));
  }
  const I = toplam > 65535 ? new Uint32Array(iToplam) : new Uint16Array(iToplam);
  let o = 0, taban = 0;
  for (const p of liste) {
    const n = p.attributes.position.count;
    if (p.index) for (let i = 0; i < p.index.count; i++) I[o++] = p.index.array[i] + taban;
    else for (let i = 0; i < n; i++) I[o++] = i + taban;
    taban += n;
  }
  g.setIndex(new BufferAttribute(I, 1));
  return g;
}
