// Tuval üzerinde çizilen dokular: plaka, stop lambası, far camı, gösterge, radyo, ayak izi, dal yaprakları.
import { CanvasTexture, SRGBColorSpace, NoColorSpace, RepeatWrapping, LinearMipmapLinearFilter } from 'three';
import { rastgele, TAU } from '../yardimci/matematik.js';

function tuval(w, h, ciz, { srgb = true, tekrar = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  ciz(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 4;
  t.minFilter = LinearMipmapLinearFilter;
  if (tekrar) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
const YAZI = '"Barlow Condensed","Arial Narrow",sans-serif';

/** 82, Türkiye'de olmayan bir il kodu. Plaka hiçbir gerçek araca ait olamaz. */
export const plakaDokusu = (yazi = '82  KRC  94') => tuval(512, 116, (g, w, h) => {
  const r = rastgele(4);
  g.fillStyle = '#d9d6cb'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#16161a'; g.lineWidth = 7; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 14); g.stroke();
  g.fillStyle = '#131317'; g.font = `700 92px ${YAZI}`; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(yazi, w / 2, h / 2 + 5);
  for (let i = 0; i < 260; i++) { // çamur sıçraması
    const y = h - Math.pow(r(), 2.2) * h, x = r() * w, s = 1 + r() * 6;
    g.fillStyle = `rgba(52,40,28,${0.12 + r() * 0.4})`; g.beginPath(); g.ellipse(x, y, s, s * (0.6 + r()), 0, 0, TAU); g.fill();
  }
  const gr = g.createLinearGradient(0, h * 0.4, 0, h); gr.addColorStop(0, 'rgba(52,40,28,0)'); gr.addColorStop(1, 'rgba(52,40,28,.55)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

/** Stop lambası: dıştan içe sinyal, stop, geri vites. rgb = renk */
export const stopDokusu = (yakan) => tuval(256, 128, (g, w, h) => {
  const bol = [[0, 0.24, '#b8560c'], [0.24, 0.78, '#c60d0a'], [0.78, 1, '#c9c2b8']];
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  bol.forEach(([a, b, renk], i) => {
    const x0 = a * w, ww = (b - a) * w;
    if (yakan) {
      const m = i === 1 ? 1 : i === 0 ? 0.05 : 0.02;
      const gr = g.createRadialGradient(x0 + ww / 2, h * 0.52, 4, x0 + ww / 2, h * 0.52, ww * 0.62);
      gr.addColorStop(0, i === 1 ? '#ffffff' : '#fff'); gr.addColorStop(0.35, '#b0b0b0'); gr.addColorStop(1, '#4a4a4a');
      g.globalAlpha = m; g.fillStyle = gr; g.fillRect(x0, 0, ww, h); g.globalAlpha = 1;
    } else { g.fillStyle = renk; g.fillRect(x0, 0, ww, h); }
  });
  g.globalCompositeOperation = 'multiply'; // prizma dokusu
  for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) {
    const gr = g.createRadialGradient(x + 3.4, y + 3.2, 0.4, x + 4, y + 4, 5.6);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#8a8a8a'); g.fillStyle = gr; g.fillRect(x, y, 8, 8);
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(0.24 * w - 2, 0, 4, h); g.fillRect(0.78 * w - 2, 0, 4, h);
}, { srgb: !yakan });

export const farDokusu = () => tuval(256, 256, (g, w) => {
  g.fillStyle = '#cfd2d4'; g.fillRect(0, 0, w, w);
  for (let x = 0; x < w; x += 9) { g.fillStyle = x % 18 ? 'rgba(255,255,255,.5)' : 'rgba(40,46,52,.42)'; g.fillRect(x, 0, 5, w); }
  g.fillStyle = 'rgba(30,34,40,.35)'; for (let y = 40; y < w; y += 58) g.fillRect(0, y, w, 4);
  const gr = g.createRadialGradient(w / 2, w / 2, 6, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(20,22,26,.55)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

export const gostergeDokusu = () => tuval(1024, 256, (g, w, h) => {
  g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
  const kadran = (cx, cy, r, n, etiket, basla = 0.75 * Math.PI, bit = 2.25 * Math.PI) => {
    g.strokeStyle = '#3b4a3d'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    for (let i = 0; i <= n * 5; i++) {
      const a = basla + ((bit - basla) * i) / (n * 5), b = i % 5 === 0;
      g.strokeStyle = b ? '#d7f0c0' : '#7c9a78'; g.lineWidth = b ? 4 : 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
      g.lineTo(cx + Math.cos(a) * r * (b ? 0.76 : 0.84), cy + Math.sin(a) * r * (b ? 0.76 : 0.84)); g.stroke();
    }
    g.fillStyle = '#d7f0c0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `600 ${Math.round(r * 0.19)}px ${YAZI}`;
    etiket.forEach((e, i) => { const a = basla + ((bit - basla) * i) / (etiket.length - 1); g.fillText(e, cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6); });
  };
  kadran(300, 128, 116, 8, ['0', '20', '40', '60', '80', '100', '120', '140', '160']);
  kadran(724, 128, 116, 4, ['0', '¼', '½', '¾', '1'], 1.0 * Math.PI, 2.0 * Math.PI);
  g.font = `500 17px ${YAZI}`; g.fillText('km/sa', 300, 190); g.fillText('BENZİN', 724, 178);
});

/** Radyo kadranı: kehribar aydınlatmalı eski tip ayar penceresi */
export const radyoDokusu = () => tuval(1024, 300, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#5a2f08'); gr.addColorStop(0.5, '#c8751a'); gr.addColorStop(1, '#4a2606');
  g.fillStyle = gr; g.fillRect(0, 0, w, h); const koyu = '#0c0501';
  const iz = (y, etiket, b, a) => {
    g.fillStyle = koyu; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 56px ${YAZI}`;
    const x0 = 150, x1 = w - 60, n = (etiket.length - 1) * 5;
    etiket.forEach((e, i) => g.fillText(e, x0 + ((x1 - x0) * i) / (etiket.length - 1), y));
    g.font = `700 42px ${YAZI}`; g.textAlign = 'left'; g.fillText(a, 30, y); g.lineWidth = 4; g.strokeStyle = koyu;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; g.beginPath(); g.moveTo(x, b); g.lineTo(x, b + (i % 5 ? 13 : 25) * Math.sign(150 - y || 1)); g.stroke(); }
  };
  iz(60, ['88', '92', '96', '100', '104', '108'], 98, 'FM'); iz(240, ['55', '65', '80', '100', '130', '160'], 202, 'OD');
  g.fillStyle = koyu; g.fillRect(150, 148, w - 210, 4);
  const v = g.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, w * 0.6); v.addColorStop(0, 'rgba(255,200,110,.22)'); v.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
});

/** İç dikiz aynası: arka cam, kızıl sis ve ağaç gövdeleri */
export const aynaDokusu = (yuz = false) => tuval(512, 112, (g, w, h) => {
  const r = rastgele(21); g.fillStyle = '#0a0506'; g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.moveTo(96, 14); g.lineTo(416, 14); g.lineTo(470, 92); g.lineTo(42, 92); g.closePath(); g.clip();
  const q = g.createLinearGradient(0, 14, 0, 92); q.addColorStop(0, '#1c1013'); q.addColorStop(0.55, '#5e1712'); q.addColorStop(1, '#b3251a'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) { const x = r() * w, k = 1 + r() * 7; if (Math.abs(x - 256) < 40) continue; g.fillStyle = `rgba(8,4,5,${0.35 + r() * 0.5})`; g.fillRect(x, 0, k, 70 + r() * 14); }
  if (yuz) { // arka camda bir an görünen Bertuğ: çökük yüz, ıslak saç, sakal
    const el = (x, y, a, b, c, d = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, d, 0, TAU); g.fill(); }; g.filter = 'blur(1.6px)'; g.fillStyle = '#2b1a17'; g.beginPath(); g.moveTo(190, 114); g.quadraticCurveTo(204, 92, 246, 90); g.lineTo(286, 90); g.quadraticCurveTo(326, 92, 340, 114); g.fill(); el(265, 52, 27, 40, '#070404');
    { const q = g.createRadialGradient(262, 44, 2, 265, 54, 33); q.addColorStop(0, '#75645b'); q.addColorStop(0.5, '#4d3b35'); q.addColorStop(1, '#160b0a'); g.fillStyle = q; } g.beginPath(); g.ellipse(265, 55, 20.5, 32, 0.05, 0, TAU); g.fill(); el(265, 44.5, 18, 4, 'rgba(18,9,8,.6)'); el(252, 64, 5, 9, 'rgba(14,6,6,.65)', 0.3); el(279, 65, 5, 9, 'rgba(14,6,6,.65)', -0.3); el(256, 49.5, 5.2, 3.9, '#040202'); el(275, 50, 5.2, 3.9, '#040202'); el(265.5, 57, 2.2, 6, 'rgba(140,120,108,.35)');
    el(265, 82, 16, 14, '#0c0706'); el(266, 74, 5, 3.4, '#020101'); g.lineCap = 'round'; g.strokeStyle = '#090504'; for (let i = 0; i < 13; i++) { const a = (i - 6) / 6; g.lineWidth = 2.2; g.beginPath(); g.moveTo(265 + a * 17, 80 - Math.abs(a) * 14); g.lineTo(265 + a * 12, 101 - Math.abs(a) * 13 + (i % 3) * 3); g.stroke(); } el(265, 25, 24, 11, '#060303'); for (let i = 0; i < 8; i++) { g.lineWidth = 2.6 + (i % 3); g.beginPath(); g.moveTo(246 + i * 5.4, 24); g.lineTo(243 + i * 6.1, 34 + ((i * 7) % 11)); g.stroke(); } g.filter = 'none';
  }
  g.restore(); g.fillStyle = '#070405'; for (const x of [150, 362]) { g.beginPath(); g.roundRect(x - 52, 58, 104, 60, 20); g.fill(); }
});

/** Çam dalı atlası: üst yarı iğneli dal, alt yarı kuru dal. */
export const dalDokusu = () => tuval(1024, 1024, (g, w) => {
  const r = rastgele(91);
  const igne = (x, y, a, boy, renk) => { g.strokeStyle = renk; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * boy, y + Math.sin(a) * boy); g.stroke(); };
  const dal = (x0, y0, a, boy, kal, igneli, derin) => {
    let x = x0, y = y0; const adim = 9, n = Math.floor(boy / adim), a0 = a; let yan = r() < 0.5 ? -1 : 1, son = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, nx = x + Math.cos(a) * adim, ny = y + Math.sin(a) * adim;
      g.strokeStyle = igneli ? '#2a2119' : '#3a3027'; g.lineWidth = Math.max(1.1, kal * (1 - t * 0.85)); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      if (igneli && (derin > 0 || t > 0.3)) {
        g.lineWidth = 1.35;
        for (let k = 0; k < 6; k++) {
          const s = k % 2 ? 1 : -1, ton = 22 + r() * 30, l = (21 + r() * 15) * (1 - t * 0.3);
          igne(x + (nx - x) * r(), y + (ny - y) * r(), a + s * (0.4 + r() * 0.65), l, `rgb(${ton * 0.74 | 0},${ton * 1.02 | 0},${ton * 0.62 | 0})`);
        }
      }
      if (derin < 2 && i > (derin ? 3 : 7) && i - son > (igneli ? 3 : 5) && r() < 0.62) { // yelpaze gibi açılan yan dallar
        son = i; yan = -yan; dal(x, y, a + yan * (0.62 + r() * 0.3), (derin ? boy * 0.3 : 238 - 20 * derin) * (1 - t * 0.78) * (0.75 + r() * 0.4), kal * 0.5, igneli, derin + 1);
      }
      a += (r() - 0.5) * 0.09 + (a0 - a) * 0.12; x = nx; y = ny;
    }
  };
  for (const [y0, igneli] of [[0, true], [512, false]]) { g.save(); g.beginPath(); g.rect(0, y0 + 2, w, 508); g.clip(); dal(10, y0 + 256, 0, 985, igneli ? 11 : 13, igneli, 0); g.restore(); }
});

/** Alt bitki atlası: eğrelti, kuru ot, çalı */
export const otDokusu = () => tuval(1024, 512, (g, w, h) => {
  const r = rastgele(17);
  const egrelti = (cx, taban, yon, boy) => {
    let x = cx, y = taban, a = -Math.PI / 2 + yon * 0.35; const n = 34;
    for (let i = 0; i < n; i++) {
      const t = i / n; a += yon * 0.022; const nx = x + Math.cos(a) * (boy / n), ny = y + Math.sin(a) * (boy / n);
      g.strokeStyle = '#2c3a1f'; g.lineWidth = 3 * (1 - t) + 1; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      const l = 66 * Math.pow(1 - t, 0.75) * Math.min(1, t * 5 + 0.25), ton = 36 + r() * 26;
      for (const s of [-1, 1]) {
        g.fillStyle = `rgb(${ton * 0.86 | 0},${ton * 1.02 | 0},${ton * 0.5 | 0})`;
        const b = a + s * 1.15, ex = nx + Math.cos(b) * l, ey = ny + Math.sin(b) * l;
        g.beginPath(); g.moveTo(nx, ny); g.quadraticCurveTo(nx + Math.cos(b - 0.3) * l * 0.5, ny + Math.sin(b - 0.3) * l * 0.5, ex, ey);
        g.quadraticCurveTo(nx + Math.cos(b + 0.3) * l * 0.5, ny + Math.sin(b + 0.3) * l * 0.5, nx, ny); g.fill();
      }
      x = nx; y = ny;
    }
  };
  for (let i = 0; i < 7; i++) egrelti(170 + (r() - 0.5) * 30, h - 4, (i / 6 - 0.5) * 3.2 + (r() - 0.5) * 0.3, 330 + r() * 120);
  for (let i = 0; i < 135; i++) { // kuru ot: kökten açılan, ucu incelen yapraklar
    const u = (r() - 0.5) * 2, x = 512 + u * 34, b = (0.35 + 0.65 * r()) * (330 - Math.abs(u) * 90), e = u * b * 0.42 + (r() - 0.5) * 70, ton = 62 + r() * 46, k = 1.6 + r() * 2.2, ty = h - b * (0.94 - Math.abs(u) * 0.22);
    g.fillStyle = `rgb(${ton | 0},${ton * 0.86 | 0},${ton * 0.6 | 0})`;
    g.beginPath(); g.moveTo(x - k, h); g.quadraticCurveTo(x + e * 0.15 - k, h - b * 0.62, x + e, ty); g.quadraticCurveTo(x + e * 0.15 + k, h - b * 0.6, x + k, h); g.fill();
  }
  const cali = (x, y, a, boy, kal, d) => { // çıplak çalı
    const ex = x + Math.cos(a) * boy, ey = y + Math.sin(a) * boy;
    g.strokeStyle = '#41362c'; g.lineWidth = kal; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2 + (r() - 0.5) * 16, (y + ey) / 2, ex, ey); g.stroke();
    if (d < 5) for (let i = 0; i < 2 + (r() < 0.45); i++) cali(ex, ey, a + (r() - 0.5) * 1.15, boy * (0.62 + r() * 0.2), kal * 0.64, d + 1);
  };
  for (let i = 0; i < 6; i++) cali(852 + (r() - 0.5) * 36, h, -Math.PI / 2 + (i / 5 - 0.5) * 1.5, 105 + r() * 36, 6.5, 0);
});

// --- sürülen araba ---
/** Gösterge paneli: solda hız, sağda yakıt, arada vites ve toplam yol. İbreler ayrı parçadır. */
export const sayisalGosterge = () => tuval(1024, 288, (g, w, h) => {
  g.fillStyle = '#020203'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const kadran = (cx, r, n, etiket, kirmizi, bas = 0.75 * Math.PI, bit = 2.25 * Math.PI) => {
    const cy = h / 2, i0 = g.createRadialGradient(cx, cy, r * 0.5, cx, cy, r); i0.addColorStop(0, '#050608'); i0.addColorStop(1, '#14171c'); g.fillStyle = i0; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    g.strokeStyle = '#8d949c'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.strokeStyle = '#a5120c'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r * 0.955, bas + (bit - bas) * kirmizi[0], bas + (bit - bas) * kirmizi[1]); g.stroke();
    for (let i = 0; i <= n; i++) { const a = bas + ((bit - bas) * i) / n, b = i % (n / (etiket.length - 1)) === 0; g.strokeStyle = b ? '#f3f4f6' : '#7d848c'; g.lineWidth = b ? 4.5 : 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); g.lineTo(cx + Math.cos(a) * r * (b ? 0.77 : 0.85), cy + Math.sin(a) * r * (b ? 0.77 : 0.85)); g.stroke(); }
    g.fillStyle = '#f3f4f6'; g.font = `600 ${Math.round(r * 0.185)}px ${YAZI}`; etiket.forEach((e, i) => { const a = bas + ((bit - bas) * i) / (etiket.length - 1); g.fillText(e, cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6); });
  };
  kadran(300, 132, 48, ['0', '20', '40', '60', '80', '100', '120', '140', '160', '180', '200', '220', '240'], [0.83, 1]); kadran(724, 132, 16, ['0', '¼', '½', '¾', '1'], [0, 0.2], Math.PI, 2 * Math.PI);
  g.fillStyle = '#aab1b9'; g.font = `500 21px ${YAZI}`; g.fillText('km/sa', 300, 218); g.fillText('YAKIT', 724, 204);
  g.fillStyle = '#f3f4f6'; g.font = `700 92px ${YAZI}`; g.fillText('D', 512, 128); g.fillStyle = '#aab1b9'; g.font = `500 25px ${YAZI}`; g.fillText('3 °C', 512, 52); g.fillText('1961 km', 512, 214);
  g.fillStyle = '#3ec46a'; g.beginPath(); g.arc(476, 252, 9, Math.PI / 2, Math.PI * 1.5); g.fill(); g.strokeStyle = '#3ec46a'; g.lineWidth = 3; for (const y of [245, 252, 259]) { g.beginPath(); g.moveTo(481, y); g.lineTo(499, y + 3); g.stroke(); }
});
/** Orta ekran: radyo sayfası. Kırmızı ibre ayrı parçadır, alttaki ölçeğin üstünde durur. */
export const ekranDokusu = () => tuval(1024, 532, (g, w, h) => {
  const z = g.createLinearGradient(0, 0, 0, h); z.addColorStop(0, '#0a0d12'); z.addColorStop(1, '#030406'); g.fillStyle = z; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
  g.fillStyle = '#12161c'; g.fillRect(0, 0, w, 74); g.fillStyle = '#c9ced4'; g.font = `600 38px ${YAZI}`; g.textAlign = 'left'; g.fillText('RADYO', 34, 40); g.textAlign = 'right'; g.fillText('3 °C', w - 34, 40);
  g.strokeStyle = '#79808a'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.globalAlpha = i ? 0.3 : 1; g.beginPath(); g.moveTo(w - 240 + i * 17, 54); g.lineTo(w - 240 + i * 17, 46 - i * 8); g.stroke(); } g.globalAlpha = 1; // tek çizgi: çekmiyor
  g.textAlign = 'left'; g.fillStyle = '#ffb35a'; g.font = `700 172px ${YAZI}`; g.fillText('97.4', 34, 186); const en = g.measureText('97.4').width; g.font = `600 48px ${YAZI}`; g.fillStyle = '#d98a34'; g.fillText('FM', 54 + en, 222);
  g.textAlign = 'right'; g.fillStyle = '#eceef0'; g.font = `700 56px ${YAZI}`; g.fillText('Karaçam Radyo', w - 34, 146); g.fillStyle = '#9aa1a9'; g.font = `500 40px ${YAZI}`; g.fillText('Gece haberleri', w - 34, 206);
  g.fillStyle = '#d98a34'; for (let i = 0; i < 34; i++) { const b = 5 + 34 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.61)) * Math.sin(((i + 1) / 35) * Math.PI); g.fillRect(w - 34 - 34 * 11 + i * 11, 264 - b / 2, 6, b); } // ses dalgası
  g.fillStyle = '#0d1116'; g.fillRect(0, 304, w, 150); const x0 = 60, x1 = w - 60; g.strokeStyle = '#6f7780'; for (let i = 0; i <= 100; i++) { const x = x0 + ((x1 - x0) * i) / 100, b = i % 10 === 0; g.lineWidth = b ? 4 : 2; g.strokeStyle = b ? '#d6dade' : '#59616a'; g.beginPath(); g.moveTo(x, 324); g.lineTo(x, b ? 368 : 346); g.stroke(); if (b) { g.fillStyle = '#c9ced4'; g.textAlign = 'center'; g.font = `600 38px ${YAZI}`; g.fillText(String(88 + i / 5), x, 408); } }
  ['88.6', '92.0', '97.4', '101.2', '105.8'].forEach((e, i) => { const x = 34 + i * 194; g.fillStyle = i === 2 ? '#5a2f0c' : '#171c23'; g.beginPath(); g.roundRect(x, 468, 180, 50, 10); g.fill(); g.fillStyle = i === 2 ? '#ffc27a' : '#8f979f'; g.textAlign = 'center'; g.font = `600 34px ${YAZI}`; g.fillText(e, x + 90, 494); });
});
