// Çarpışma ve görüş hattı: ağaçlar daire, duvarlar yönlü kutu, yürünebilir yüzeyler düzlem. Hepsi karma ızgarada.
const H = 4;
/** Takılınca aşılabilen küçük engeller; duvar, kapı ve sınır bunlara girmez */
const YUMUSAK = new Set(['cukur', 'nesne', 'tomruk', 'insan', 'alcak', 'agac', 'tabela']);
export class Carpisma {
  constructor() { this.h = new Map(); this.n = 0; this.damga = 0; }
  #koy(o, R) { o.id = this.n++; o.d = 0; for (let i = Math.floor((o.x - R) / H); i <= Math.floor((o.x + R) / H); i++) for (let j = Math.floor((o.z - R) / H); j <= Math.floor((o.z + R) / H); j++) { const k = i * 4096 + j; if (!this.h.has(k)) this.h.set(k, []); this.h.get(k).push(o); } return o; }
  /** Yeri değişen engeli yeni hücrelerine de yazar */
  tasi(o) { const R = Math.hypot(o.hx, o.hz); for (let i = Math.floor((o.x - R) / H); i <= Math.floor((o.x + R) / H); i++) for (let j = Math.floor((o.z - R) / H); j <= Math.floor((o.z + R) / H); j++) { const k = i * 4096 + j; if (!this.h.has(k)) this.h.set(k, []); const l = this.h.get(k); if (!l.includes(o)) l.push(o); } }
  daire(x, z, r, { y0 = -5, y1 = 30, gor = true, tur = 'agac' } = {}) { return this.#koy({ t: 0, x, z, r, y0, y1, gor, tur }, r); }
  /** Yönlü kutu: hx, hz yarı boy; yon y ekseni çevresinde */
  kutu(x, z, hx, hz, yon, y0, y1, { gor = true, tur = 'duvar', gecit = false } = {}) { const o = this.#koy({ t: 1, x, z, hx, hz, c: Math.cos(yon), s: Math.sin(yon), y0, y1, gor, tur, gecit, pasif: false }, Math.hypot(hx, hz)); if (gecit) (this.gecitler ??= []).push(o); return o; }
  /** Üstünden aşılan alçak duvarın tepesi; değmiyorsa -1e9 */
  asilirUst(x, z, r) { let en = -1e9; for (const o of this.#yakin(x, z, r)) { if (o.tur !== 'asilir') continue; const dx = x - o.x, dz = z - o.z; if (Math.max(0, Math.abs(dx * o.c - dz * o.s) - o.hx) < r && Math.max(0, Math.abs(dx * o.s + dz * o.c) - o.hz) < r) en = Math.max(en, o.y1); } return en; }
  /** Eğilerek geçilen bir açıklığa uzaklık: üst taşın dış yüzüne kadar, metre */
  gecitUzak(x, z, y) { let en = 99; for (const o of this.gecitler || []) { if (Math.abs(o.y0 - y - 1) > 1.2) continue; const dx = x - o.x, dz = z - o.z, u = Math.max(0, Math.abs(dx * o.c - dz * o.s) - o.hx), v = Math.max(0, Math.abs(dx * o.s + dz * o.c) - o.hz); en = Math.min(en, Math.hypot(u, v)); } return en; }
  /** Yürünebilir yatay yüzey */
  duzlem(x, z, hx, hz, yon, y, { tur = 'ahsap' } = {}) { return this.#koy({ t: 2, x, z, hx, hz, c: Math.cos(yon), s: Math.sin(yon), y, tur }, Math.hypot(hx, hz)); }
  *#yakin(x, z, R) { const D = ++this.damga; for (let i = Math.floor((x - R) / H); i <= Math.floor((x + R) / H); i++) for (let j = Math.floor((z - R) / H); j <= Math.floor((z + R) / H); j++) { const l = this.h.get(i * 4096 + j); if (l) for (const o of l) if (o.d !== D) { o.d = D; yield o; } } }
  /** p:{x,z} yarıçaplı gövdeyi engellerin dışına iter; dokunulan son engeli döndürür */
  coz(p, r, y, boy = 1.6, surun = false, yumusak = false) {
    let son = null;
    for (let tur = 0; tur < 2; tur++) for (const o of this.#yakin(p.x, p.z, r + 0.05)) {
      if (o.t === 2 || o.pasif || (surun && (o.gecit || o.tur === 'tabela' || o.tur === 'asilir')) || (yumusak && YUMUSAK.has(o.tur)) || y + boy < o.y0 || y + 0.42 > o.y1) continue;
      const dx = p.x - o.x, dz = p.z - o.z;
      if (o.t === 0) { const d = Math.hypot(dx, dz), m = r + o.r; if (d < m && d > 1e-5) { p.x = o.x + (dx / d) * m; p.z = o.z + (dz / d) * m; son = o; } }
      else if (o.kose && Math.abs(dx) > o.hx - o.yuv && Math.abs(dz) > o.hz - o.yuv && o.kose[(dx > 0 ? 0 : 2) + (dz > 0 ? 0 : 1)]) { const kx = o.x + Math.sign(dx) * (o.hx - o.yuv), kz = o.z + Math.sign(dz) * (o.hz - o.yuv), ax = p.x - kx, az = p.z - kz, m = Math.hypot(ax, az), h = r + o.yuv; if (m < h && m > 1e-5) { p.x = kx + (ax / m) * h; p.z = kz + (az / m) * h; son = o; } }
      else { const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, cu = Math.max(-o.hx, Math.min(o.hx, u)), cv = Math.max(-o.hz, Math.min(o.hz, v)); let eu = u - cu, ev = v - cv, d = Math.hypot(eu, ev);
        if (d > r) continue; let nu = u, nv = v; if (d < 1e-5) { const a = o.hx - Math.abs(u), b = o.hz - Math.abs(v); if (a < b) nu = Math.sign(u || 1) * (o.hx + r); else nv = Math.sign(v || 1) * (o.hz + r); } else { nu = cu + (eu / d) * r; nv = cv + (ev / d) * r; }
        p.x = o.x + nu * o.c + nv * o.s; p.z = o.z - nu * o.s + nv * o.c; son = o; }
    }
    return son;
  }
  /** Ayak altındaki en yüksek yüzey; taban arazi yüksekliği. Dönen: {y, tur} */
  zemin(x, z, y, taban, adim = 0.55) {
    let en = taban <= y + adim ? taban : -1e9, tur = null; for (const o of this.#yakin(x, z, 0.01)) { if (o.t !== 2 || o.y > y + adim || o.y <= en) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) <= o.hx && Math.abs(dx * o.s + dz * o.c) <= o.hz) { en = o.y; tur = o.tur; } }
    return { y: en < -1e8 ? taban : en, tur };
  }
  /** a'dan b'ye görüş açık mı */
  gorus(ax, ay, az, bx, by, bz) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.01) return true; const ux = (bx - ax) / L, uz = (bz - az) / L, D = ++this.damga;
    for (let s = 0; s <= L + H; s += H * 0.75) { const px = ax + ux * Math.min(s, L), pz = az + uz * Math.min(s, L);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = this.h.get((Math.floor(px / H) + i) * 4096 + Math.floor(pz / H) + j); if (!l) continue;
        for (const o of l) { if (o.d === D) continue; o.d = D; if (!o.gor || o.pasif || o.t === 2) continue; const dx = o.x - ax, dz = o.z - az;
          if (o.t === 0) { const t = dx * ux + dz * uz; if (t < 0.3 || t > L - 0.3) continue; if (Math.abs(dx * uz - dz * ux) > o.r) continue; const y = ay + ((by - ay) * t) / L; if (y > o.y0 && y < o.y1) return false; }
          else { const u0 = -dx * o.c + dz * o.s, v0 = -dx * o.s - dz * o.c, du = ux * o.c - uz * o.s, dv = ux * o.s + uz * o.c; let t0 = 0.05, t1 = L - 0.05; for (const [q, d, h] of [[u0, du, o.hx], [v0, dv, o.hz]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(q) > h) { t0 = 1; t1 = 0; } continue; } let a = (-h - q) / d, b = (h - q) / d; if (a > b) { const w = a; a = b; b = w; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
            if (t0 >= t1) continue; const y = ay + ((by - ay) * (t0 + t1)) / 2 / L; if (y > o.y0 && y < o.y1) return false; } } } }
    return true;
  }
  /** Bakış doğrultusunda ilk engele uzaklık (yatay ışın); isik: tel örgü ışığı durdurmaz */
  isin(ax, ay, az, dx, dy, dz, max = 12, isik = false) {
    const L = Math.hypot(dx, dz) || 1e-5, ux = dx / L, uz = dz / L, eg = dy / L; let en = max; const D = ++this.damga;
    for (let s = 0; s <= max; s += H * 0.75) { if (s > en + H) break; const px = ax + ux * s, pz = az + uz * s; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = this.h.get((Math.floor(px / H) + i) * 4096 + Math.floor(pz / H) + j); if (!l) continue; for (const o of l) { if (o.d === D) continue; o.d = D; if (o.pasif || o.t === 2 || o.tur === 'sinir' || (isik && o.tel)) continue; const X = o.x - ax, Z = o.z - az; let t;
      if (o.t === 0) { const q = X * ux + Z * uz, e = Math.abs(X * uz - Z * ux); if (e > o.r || q < 0) continue; t = q - Math.sqrt(o.r * o.r - e * e); }
      else { const u0 = -X * o.c + Z * o.s, v0 = -X * o.s - Z * o.c, du = ux * o.c - uz * o.s, dv = ux * o.s + uz * o.c; let t0 = 0, t1 = max; for (const [q, d, h] of [[u0, du, o.hx], [v0, dv, o.hz]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(q) > h) t1 = -1; continue; } let a = (-h - q) / d, b = (h - q) / d; if (a > b) { const w = a; a = b; b = w; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); } if (t0 >= t1) continue; t = t0; }
      const y = ay + eg * t; if (t >= 0 && t < en && y > o.y0 && y < o.y1) en = t; } } }
    return en * Math.hypot(1, eg);
  }
  /** (x,z) çevresi r yarıçapla boş mu (yol bulma için); kapiGec: kapalı kapılar geçilebilir sayılır */
  bos(x, z, r, y, boy = 1.5, kapiGec = false, surun = false, asar = false) { for (const o of this.#yakin(x, z, r)) { if (o.t === 2 || o.pasif || (surun && o.gecit) || (asar && (o.tur === 'asilir' || o.tur === 'tabela')) || (kapiGec && o.tur === 'kapi' && (kapiGec === true || kapiGec(o))) || y + boy < o.y0 || y + 0.5 > o.y1) continue; const dx = x - o.x, dz = z - o.z; if (o.t === 0) { if (Math.hypot(dx, dz) < r + o.r) return false; } else { const u = Math.max(0, Math.abs(dx * o.c - dz * o.s) - o.hx), v = Math.max(0, Math.abs(dx * o.s + dz * o.c) - o.hz); if (Math.hypot(u, v) < r) return false; } } return true; }
}
