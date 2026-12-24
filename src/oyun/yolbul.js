// A* yol bulma: canavar ve sınama botu aynı ızgarayı kullanır. Hücre boşluğu bir kez hesaplanıp saklanır.
const A = 0.6;
export class YolBul {
  constructor(carp, { r = 0.33, boy = 1.7, kapi = true, asar = false } = {}) { this.c = carp; this.kapi = kapi; this.asar = asar; this.r = r; this.boy = boy; this.bellek = new Map(); }
  #bos(i, j, kat, yuk) { const k = kat + ':' + i + ':' + j; let v = this.bellek.get(k); if (v === undefined) { v = this.c.bos(i * A, j * A, this.r, yuk(i * A, j * A), this.boy, this.kapi, true, this.asar); this.bellek.set(k, v); } return v; }
  temizle() { this.bellek.clear(); }
  /** a'dan b'ye arada engel yok mu */
  duz(ax, az, bx, bz, yuk, kat = 0) { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.45); for (let i = 1; i < n; i++) { const t = i / n; if (!this.#bos(Math.round((ax + (bx - ax) * t) / A), Math.round((az + (bz - az) * t) / A), kat, yuk)) return false; } return true; }
  /** Yol noktaları ya da null. yukseklik(x,z): hücrenin ayak yüksekliği */
  bul(ax, az, bx, bz, yuk, { kat = 0, sinir = 3200 } = {}) {
    const I = (v) => Math.round(v / A), si = I(ax), sj = I(az); let ti = I(bx), tj = I(bz);
    if (!this.#bos(ti, tj, kat, yuk)) { let en = 1e9, o = null; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d = i * i + j * j; if (d < en && this.#bos(ti + i, tj + j, kat, yuk)) { en = d; o = [ti + i, tj + j]; } } if (!o) return null; [ti, tj] = o; }
    const K = (i, j) => (i + 2048) * 4096 + j + 2048, h = (i, j) => { const x = Math.abs(i - ti), z = Math.abs(j - tj); return (x + z - 0.586 * Math.min(x, z)) * 1.02; }, g = new Map([[K(si, sj), 0]]), nerden = new Map(), kapali = new Set(), yigin = [[h(si, sj), si, sj]];
    const it = (e) => { let i = yigin.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (yigin[p][0] <= e[0]) break; yigin[i] = yigin[p]; i = p; } yigin[i] = e; }, cek = () => { const u = yigin[0], s = yigin.pop(); if (yigin.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= yigin.length) break; if (c + 1 < yigin.length && yigin[c + 1][0] < yigin[c][0]) c++; if (yigin[c][0] >= s[0]) break; yigin[i] = yigin[c]; i = c; } yigin[i] = s; } return u; };
    let n = 0, enY = [h(si, sj), si, sj]; while (yigin.length && n++ < sinir) { const [, i, j] = cek(), k = K(i, j); if (kapali.has(k)) continue; kapali.add(k); const hh = h(i, j); if (hh < enY[0]) enY = [hh, i, j]; if (i === ti && j === tj) break;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x = i + a, z = j + b, q = K(x, z); if (kapali.has(q) || !this.#bos(x, z, kat, yuk)) continue; if (a && b && (!this.#bos(i + a, j, kat, yuk) || !this.#bos(i, j + b, kat, yuk))) continue; const m = g.get(k) + (a && b ? 1.414 : 1); if (m < (g.get(q) ?? 1e9)) { g.set(q, m); nerden.set(q, [i, j]); it([m + h(x, z), x, z]); } } }
    const tam = enY[1] === ti && enY[2] === tj; let [, i, j] = enY; const y = []; for (let c = 0; c < 900; c++) { y.push([i * A, j * A]); const o = nerden.get(K(i, j)); if (!o) break; [i, j] = o; } y.reverse(); if (tam) y.push([bx, bz]);
    // düz görünen ara noktaları at
    const s = [y[0]]; let p = 0; while (p < y.length - 1) { let q = Math.min(y.length - 1, p + 14); while (q > p + 1 && !this.duz(y[p][0], y[p][1], y[q][0], y[q][1], yuk, kat)) q--; s.push(y[q]); p = q; } s.tam = tam; return s;
  }
}
