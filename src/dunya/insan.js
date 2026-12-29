// İnsan figürleri: SDF ile yontulup iskelete bağlanan iki beden (adam ve Bertuğ), eller, kürek ve el feneri.
import {
  Bone, Skeleton, SkinnedMesh, BufferAttribute, BufferGeometry, MeshStandardMaterial, Mesh, Group, Vector3, Quaternion, Matrix4, Euler,
  CylinderGeometry, LatheGeometry, Vector2, TorusGeometry, DoubleSide, SphereGeometry, CanvasTexture, SRGBColorSpace, TextureLoader,
} from 'three';
import { agUret, birlestir, smin, smax, kapsul, elips } from '../yardimci/sdf.js';
import { rastgele, gurultu3, clamp, lerp, smoothstep, TAU } from '../yardimci/matematik.js';
import { KATMAN } from '../efekt/ortak.js';
import { aletYap, HAZIR } from '../oyun/model.js';
import { Kafa, kafaVar } from '../oyun/kafa.js';

const kademe = (anahtar, y) => { // [y,deger,...] arasında yumuşak ara değer
  for (let i = 2; i < anahtar.length; i += 2) if (y < anahtar[i]) return lerp(anahtar[i - 1], anahtar[i + 1], smoothstep(anahtar[i - 2], anahtar[i], y));
  return anahtar[anahtar.length - 1];
};

// --- kemikler: [ad, üst, x, y, z] ---
const KEMIK = (o) => [
  ['kalca', null, 0, 0.95, 0], ['bel', 'kalca', 0, 1.1, -0.005], ['gogus', 'bel', 0, 1.28, -0.01], ['boyun', 'gogus', 0, 1.49, -0.008], ['bas', 'boyun', 0, 1.565, 0.008],
  ['kolS', 'gogus', o, 1.43, -0.012], ['onS', 'kolS', o + 0.085, 1.175, -0.022], ['elS', 'onS', o + 0.14, 0.935, 0.012],
  ['kolR', 'gogus', -o, 1.43, -0.012], ['onR', 'kolR', -o - 0.085, 1.175, -0.022], ['elR', 'onR', -o - 0.14, 0.935, 0.012],
  ['bacakS', 'kalca', 0.095, 0.92, 0], ['dizS', 'bacakS', 0.102, 0.5, 0.014], ['ayakS', 'dizS', 0.106, 0.085, -0.02],
  ['bacakR', 'kalca', -0.095, 0.92, 0], ['dizR', 'bacakR', -0.102, 0.5, 0.014], ['ayakR', 'dizR', -0.106, 0.085, -0.02],
];

function adamSdf() {
  const o = 0.182;
  const palto = (x, y, z) => {
    const a = kademe([0.55, 0.232, 0.8, 0.205, 1.02, 0.19, 1.3, 0.213, 1.43, 0.178, 1.5, 0.09], y), b = kademe([0.55, 0.168, 0.8, 0.148, 1.02, 0.132, 1.3, 0.142, 1.43, 0.095, 1.5, 0.07], y);
    const ac = Math.atan2(z, x), et = smoothstep(1.1, 0.6, y);
    const kiv = 1 + et * 0.045 * Math.sin(ac * 7 + y * 5) + 0.012 * Math.sin(ac * 3 + y * 23);
    const k = Math.hypot(x / (a * kiv), (z + 0.008) / (b * kiv));
    return smax((k - 1) * Math.min(a, b) * 0.92, Math.abs(y - 1.02) - 0.475, 0.03);
  };
  const kol = (x, y, z) => { const ax = Math.abs(x), w = 0.0032 * Math.sin(y * 43 + Math.sin(ax * 31 + z * 27) * 2.2) + 0.002 * Math.sin(y * 19 + z * 40); return Math.min(kapsul(ax, y, z, o, 1.425, -0.012, o + 0.085, 1.175, -0.022, 0.072, 0.06) + w, kapsul(ax, y, z, o + 0.085, 1.175, -0.022, o + 0.133, 0.965, 0.008, 0.059, 0.05) + w); };
  const yaka = (x, y, z) => { const r = Math.hypot(x, z * 1.08 + 0.012), h = (y - 1.44) / 0.115, R = 0.083 + h * 0.03; const on = Math.max(0, z - 0.05) * 1.4; return Math.max(Math.abs(r - R) - 0.013, Math.abs(y - 1.495 + on * 0.55) - 0.062, z - 0.095); };
  const eldiven = (x, y, z) => { const ax = Math.abs(x), X = ax - o; let d = kapsul(X, y, z, 0.14, 0.94, 0.012, 0.152, 0.862, 0.03, 0.035, 0.034); d = smin(d, kapsul(X, y, z, 0.155, 0.85, 0.035, 0.14, 0.785, 0.062, 0.027, 0.02), 0.02); return smin(d, kapsul(X, y, z, 0.128, 0.905, 0.045, 0.115, 0.85, 0.075, 0.015, 0.012), 0.015); };
  const pantolon = (x, y, z) => { const ax = Math.abs(x), w = (0.0034 * Math.sin(y * 38 + Math.sin(ax * 40 + z * 33) * 2) + 0.002 * Math.sin(y * 71 + z * 50)) * smoothstep(0.75, 0.2, y); return Math.min(kapsul(ax, y, z, 0.092, 0.93, 0, 0.102, 0.5, 0.014, 0.092, 0.064) + w, kapsul(ax, y, z, 0.102, 0.5, 0.014, 0.106, 0.13, -0.016, 0.064, 0.056) + w); };
  const bot = (x, y, z) => { const ax = Math.abs(x); let d = kapsul(ax, y, z, 0.106, 0.2, -0.018, 0.106, 0.07, -0.022, 0.054, 0.05); d = smin(d, kapsul(ax, y, z, 0.107, 0.052, -0.04, 0.118, 0.045, 0.135, 0.048, 0.042), 0.035); return smax(d, -y, 0.008); };
  const yuz = (x, y, z) => {
    const ax = Math.abs(x); let d = elips(x, y - 1.69, z - 0.004, 0.074, 0.1, 0.092);
    d = smin(d, elips(x, y - 1.617, z - 0.036, 0.052, 0.055, 0.06), 0.03); d = smin(d, kapsul(x, y, z, 0, 1.55, 0.0, 0, 1.45, -0.012, 0.052, 0.06), 0.02);
    d = smin(d, kapsul(ax, y, z, 0, 1.712, 0.086, 0.045, 1.708, 0.07, 0.013, 0.012), 0.012);
    d = smax(d, -(Math.hypot(ax - 0.031, (y - 1.688) * 1.25, z - 0.1) - 0.018), 0.012);
    d = smin(d, kapsul(x, y, z, 0, 1.695, 0.094, 0, 1.655, 0.114, 0.009, 0.0135), 0.01);
    d = smin(d, elips(ax - 0.077, y - 1.675, z + 0.004, 0.009, 0.03, 0.017), 0.006);
    return smax(d, -kapsul(ax, y, z, 0, 1.622, 0.1, 0.02, 1.619, 0.092, 0.0035), 0.006);
  };
  const sac = (x, y, z) => smax(elips(x, y - 1.708, z + 0.01, 0.083, 0.094, 0.1) + 0.0035 * Math.sin(x * 190) * Math.cos(z * 120), 1.683 + Math.max(0, z) * 0.62 - y - smoothstep(0.03, -0.05, z) * 0.075, 0.012);
  const parca = [[palto, [0.030, 0.027, 0.022]], [kol, [0.030, 0.027, 0.022]], [yaka, [0.024, 0.021, 0.018]], [eldiven, [0.008, 0.008, 0.009]], [pantolon, [0.020, 0.022, 0.028]], [bot, [0.011, 0.009, 0.008]]];
  const f = (x, y, z) => { let d = smin(palto(x, y, z), kol(x, y, z), 0.028); d = Math.min(d, yaka(x, y, z)); return Math.min(d, eldiven(x, y, z), pantolon(x, y, z), bot(x, y, z)); };
  return { o, parcalar: [{ f, parca, kutu: [[-0.44, -0.02, -0.24], [0.44, 1.6, 0.26]], h: 0.0148 }, { f: (x, y, z) => Math.min(yuz(x, y, z), sac(x, y, z)), parca: [[yuz, [0.33, 0.20, 0.135]], [sac, [0.012, 0.010, 0.009]]], kutu: [[-0.11, 1.44, -0.13], [0.11, 1.83, 0.15]], h: 0.0072 }] };
}

/** Bertuğ, cinin kendi sureti: bir deri bir kemik, çıplak göğüslü, yırtık pantolonlu adam. Bileklerinde ve ayaklarında çivi delikleri */
function cinSdf() {
  const o = 0.176;
  const govde = (x, y, z) => {
    const ax = Math.abs(x), a = kademe([0.86, 0.134, 0.97, 0.122, 1.07, 0.101, 1.17, 0.124, 1.31, 0.156, 1.41, 0.146, 1.5, 0.05], y), b = kademe([0.86, 0.096, 0.97, 0.08, 1.07, 0.06, 1.17, 0.086, 1.31, 0.104, 1.41, 0.074, 1.5, 0.045], y);
    let d = smax((Math.hypot(x / a, (z + 0.008) / b) - 1) * Math.min(a, b) * 0.9, Math.abs(y - 1.228) - 0.282, 0.03);
    const k = smoothstep(1.09, 1.15, y) * smoothstep(1.43, 1.33, y) * smoothstep(0.012, 0.05, ax) * smoothstep(0.168, 0.142, ax); d += k * 0.0042 * Math.sin((y + ax * 0.5) * 158); // kaburgalar
    d = smax(d, -(Math.hypot(x * 1.3, (y - 1.105) * 0.55, z - 0.085) - 0.032), 0.04); d = smax(d, -(Math.hypot(x * 2.6, (y - 1.33) * 0.35, z - 0.118) - 0.02), 0.03); // içeri çökmüş karın, göğüs kemiği
    d = smin(d, kapsul(ax, y, z, 0.018, 1.436, 0.058, 0.15, 1.452, 0.008, 0.0095, 0.0075), 0.012); d = smin(d, kapsul(ax, y, z, 0.02, 1.505, -0.018, o - 0.012, 1.446, -0.018, 0.034, 0.03), 0.03); // köprücük, omuz başı
    d = smin(d, kapsul(ax, y, z, 0.02, 1.57, 0.012, 0.012, 1.45, 0.034, 0.011, 0.012), 0.014); return smin(d, kapsul(x, y, z, 0, 1.57, -0.002, 0, 1.44, -0.014, 0.043, 0.052), 0.02);
  };
  const kol = (x, y, z) => {
    const ax = Math.abs(x); let d = kapsul(ax, y, z, o, 1.425, -0.012, o + 0.085, 1.175, -0.022, 0.041, 0.028); d = smin(d, elips(ax - o + 0.004, y - 1.43, z + 0.012, 0.046, 0.044, 0.047), 0.03); d = smin(d, kapsul(ax, y, z, o + 0.022, 1.35, 0.012, o + 0.055, 1.25, 0.004, 0.029, 0.021), 0.028);
    d = smin(d, Math.hypot(ax - o - 0.087, y - 1.17, z + 0.044) - 0.0155, 0.014); d = smin(d, kapsul(ax, y, z, o + 0.085, 1.175, -0.022, o + 0.131, 0.975, 0.004, 0.032, 0.0195), 0.012); return smin(d, kapsul(ax, y, z, o + 0.1, 1.15, 0.0, o + 0.112, 1.08, 0.0, 0.026, 0.02), 0.02);
  };
  const eller = (x, y, z) => {
    const X = Math.abs(x) - o; let e = kapsul(X, y, z, 0.13, 1.0, 0.004, 0.14, 0.935, 0.012, 0.0215, 0.0205); e = smin(e, kapsul(X, y, z, 0.142, 0.925, 0.016, 0.15, 0.874, 0.026, 0.0265, 0.0245), 0.014);
    for (let i = 0; i < 4; i++) { const q = 0.053 - i * 0.0185, k = Math.abs(i - 1.3); e = smin(e, kapsul(X, y, z, 0.152 - k * 0.002, 0.868, q - 0.004, 0.151, 0.808, q + 0.008, 0.0094, 0.0076), 0.005); e = smin(e, kapsul(X, y, z, 0.151, 0.808, q + 0.008, 0.140, 0.762 + k * 0.007, q + 0.018, 0.0078, 0.0062), 0.002); e = smin(e, kapsul(X, y, z, 0.140, 0.762 + k * 0.007, q + 0.018, 0.122, 0.726 + k * 0.009, q + 0.024, 0.006, 0.0026), 0.002); }
    return smin(e, kapsul(X, y, z, 0.135, 0.912, 0.043, 0.12, 0.85, 0.076, 0.012, 0.0055), 0.012);
  };
  const pantolon = (x, y, z) => { // dizden aşağısı lime lime, içi boş
    const ax = Math.abs(x), ac = Math.atan2(z, ax - 0.1), w = (0.0042 * Math.sin(y * 38 + Math.sin(ax * 40 + z * 33) * 2) + 0.0026 * Math.sin(y * 71 + z * 50)) * smoothstep(0.92, 0.35, y); let d = Math.min(kapsul(ax, y, z, 0.082, 0.9, -0.002, 0.1, 0.5, 0.012, 0.085, 0.064) + w, kapsul(ax, y, z, 0.1, 0.5, 0.012, 0.106, 0.16, -0.012, 0.064, 0.07) + w);
    d = smin(d, smax((Math.hypot(x / 0.142, (z + 0.006) / 0.106) - 1) * 0.095, Math.abs(y - 0.918) - 0.068, 0.012), 0.035); d = Math.min(d, Math.max(Math.abs(Math.hypot(x / 0.147, (z + 0.006) / 0.111) - 1) * 0.1 - 0.008, Math.abs(y - 0.965 - 0.004 * Math.sin(x * 60)) - 0.01)); const paca = 0.27 + 0.05 * Math.sin(ac * 3 + x * 9) + 0.03 * Math.sin(ac * 8 + 1); return Math.max(d, paca - y, y - 0.985, -Math.max(d + 0.013, y - 0.42));
  };
  const bacak = (x, y, z) => { const ax = Math.abs(x); let b = Math.min(kapsul(ax, y, z, 0.095, 0.7, 0, 0.1, 0.5, 0.014, 0.05, 0.04), kapsul(ax, y, z, 0.1, 0.5, 0.014, 0.104, 0.085, -0.02, 0.04, 0.029)); b = smin(b, elips(ax - 0.102, y - 0.36, z + 0.022, 0.034, 0.08, 0.036), 0.03); b = smin(b, kapsul(ax, y, z, 0.105, 0.042, -0.04, 0.115, 0.026, 0.13, 0.034, 0.021), 0.03); for (let i = 0; i < 4; i++) b = smin(b, kapsul(ax, y, z, 0.098 + i * 0.013, 0.022, 0.13, 0.096 + i * 0.0145, 0.016, 0.162 - i * 0.006, 0.0088, 0.0066), 0.006); return smax(b, -y, 0.006); };
  const kafa = (x, y, z) => { // çıkık kaş kemiği, çökük yanaklar, düşmüş çene
    const ax = Math.abs(x); let d = elips(x, y - 1.694, z - 0.002, 0.073, 0.098, 0.09); d = smin(d, elips(x, y - 1.6, z - 0.034, 0.046, 0.056, 0.055), 0.028); d = smin(d, kapsul(ax, y, z, 0.04, 1.602, 0.016, 0.006, 1.562, 0.074, 0.012, 0.0155), 0.016);
    d = smin(d, elips(ax - 0.044, y - 1.658, z - 0.06, 0.019, 0.012, 0.021), 0.014); d = smin(d, kapsul(ax, y, z, 0, 1.714, 0.085, 0.047, 1.71, 0.066, 0.0145, 0.012), 0.01); d = smax(d, -(Math.hypot(ax - 0.054, (y - 1.62) * 0.75, z - 0.052) - 0.0165), 0.02);
    d = smin(d, kapsul(x, y, z, 0, 1.57, 0, 0, 1.45, -0.012, 0.043, 0.052), 0.02); d = smax(d, -(Math.hypot((ax - 0.0305) * 0.9, (y - 1.686) * 1.1, z - 0.097) - 0.0235), 0.009); d = smin(d, kapsul(x, y, z, 0, 1.7, 0.09, 0, 1.655, 0.113, 0.0085, 0.0125), 0.008); d = smin(d, elips(ax - 0.073, y - 1.676, z + 0.008, 0.007, 0.026, 0.016), 0.006);
    return smax(d, -elips(x, y - 1.6, z - 0.09, 0.0195, 0.0245, 0.034), 0.004);
  };
  const ten = (x, y, z) => { // toprak rengi deri, kara göz çukurları, sakal, çivi delikleri
    const ax = Math.abs(x), n = gurultu3(x * 60, y * 60, z * 60), ka = gurultu3(x * 17, y * 17, z * 17), dm = Math.abs(gurultu3(x * 30 + 5, y * 30, z * 30)), bas = y > 1.53 && ax < 0.12 ? 1 : 0, g = Math.hypot((ax - 0.0305) * 0.9, (y - 1.686) * 1.05, (z - 0.09) * 0.8), m = Math.hypot(x / 1.3, (y - 1.6) * 1.05, (z - 0.094) * 0.6);
    const hal = smoothstep(0.056, 0.023, g) * 0.8 * bas, sakal = bas * smoothstep(1.638, 1.618, y - Math.max(0, ax - 0.03) * 0.9) * smoothstep(0, 0.03, z + (y - 1.575) * 1.1) * (0.9 + 0.1 * n), kabur = smoothstep(1.09, 1.15, y) * smoothstep(1.43, 1.33, y) * smoothstep(0.012, 0.05, ax) * (ax < 0.17 ? 1 : 0) * clamp(0.5 + 0.5 * Math.sin((y + ax * 0.5) * 158)) * 0.42;
    let r = lerp(0.225, 0.115, hal), gg = lerp(0.212, 0.082, hal), b = lerp(0.186, 0.088, hal); const dam = smoothstep(0.04, 0, dm) * 0.38, kir = Math.max(smoothstep(0.3, 0.75, n * 0.6 + 0.55 * ka) * 0.65, smoothstep(0.5, 0.05, y) * 0.75, smoothstep(0.9, 0.76, y) * (ax > 0.25 ? 0.85 : 0), kabur); r *= 1 - dam; gg *= 1 - dam * 0.85; b *= 1 - dam * 0.4; { const mor = smoothstep(0.05, 0.6, gurultu3(x * 7 + 3, y * 7, z * 7)) * 0.62 + smoothstep(0.2, 0.7, ka) * 0.25; r = lerp(r, 0.105, mor); gg = lerp(gg, 0.078, mor); b = lerp(b, 0.088, mor); } r = lerp(r, 0.045, kir); gg = lerp(gg, 0.032, kir); b = lerp(b, 0.021, kir); r = lerp(r, 0.016, sakal); gg = lerp(gg, 0.013, sakal); b = lerp(b, 0.012, sakal);
    const bil = Math.hypot(ax - o - 0.134, y - 0.955, (z - 0.01) * 0.6), ay = Math.hypot(ax - 0.111, z - 0.03, (y - 0.06) * 0.5), yara = Math.max(smoothstep(0.034, 0.012, bil), y < 0.12 ? smoothstep(0.032, 0.012, ay) : 0, Math.abs(ax - o - 0.146) < 0.006 && y < 0.95 && y > 0.8 ? 0.55 : 0); r = lerp(r, 0.03, yara); gg = lerp(gg, 0.003, yara); b = lerp(b, 0.003, yara);
    const s = Math.max(smoothstep(0.029, 0.0185, g), smoothstep(0.0235, 0.0145, m)) * bas; return [lerp(r, 0.0022, s), lerp(gg, 0.0018, s), lerp(b, 0.0018, s)];
  };
  const kumasP = (x, y, z) => { const n = 0.75 + 0.5 * gurultu3(x * 23, y * 23, z * 23), c = smoothstep(0.75, 0.25, y); return Math.abs(y - 0.965) < 0.013 ? [0.12 * n, 0.09 * n, 0.055 * n] : [lerp(0.0062, 0.019, c) * n, lerp(0.0060, 0.0135, c) * n, lerp(0.0078, 0.0085, c) * n]; };
  const f1 = (x, y, z) => smin(govde(x, y, z), kol(x, y, z), lerp(0.012, 0.05, smoothstep(1.27, 1.38, y))), elKutu = (s) => [[Math.min(s * 0.255, s * 0.37), 0.71, -0.035], [Math.max(s * 0.255, s * 0.37), 1.0, 0.115]];
  return { o, parcalar: [
    { f: f1, parca: [[govde, ten], [kol, ten]], kutu: [[-0.36, 0.84, -0.15], [0.36, 1.53, 0.14]], h: 0.0098 }, { f: (x, y, z) => Math.min(pantolon(x, y, z), bacak(x, y, z)), parca: [[pantolon, kumasP], [bacak, ten]], kutu: [[-0.22, -0.015, -0.16], [0.22, 1.0, 0.2]], h: 0.0118 },
    { f: kafa, parca: [[kafa, ten]], kutu: [[-0.1, 1.47, -0.125], [0.1, 1.81, 0.14]], h: 0.0056 }, { f: eller, parca: [[eller, ten]], kutu: elKutu(1), h: 0.0056 }, { f: eller, parca: [[eller, ten]], kutu: elKutu(-1), h: 0.0056 },
  ] };
}

/** Kişiler: adamın bedeni, başka kıyafet ve yüz. palto işlevi ekose deseni verir */
const KILIK = {
  surucu: { palto: [0.030, 0.027, 0.022], pantolon: [0.020, 0.022, 0.028], eldiven: [0.008, 0.008, 0.009], bot: [0.011, 0.009, 0.008], sac: [0.012, 0.010, 0.009], ten: [0.33, 0.20, 0.135], goz: 0.7, sakal: 0.45, kil: [16, 11, 8] }, // Ömer, filmin başında
  omer: { palto: [0.030, 0.027, 0.022], pantolon: [0.020, 0.022, 0.028], eldiven: [0.008, 0.008, 0.009], bot: [0.011, 0.009, 0.008], sac: [0.012, 0.010, 0.009], ten: [0.33, 0.20, 0.135], goz: 1, sakal: 1, kil: [14, 9, 7], yara: true }, // Ömer, bagajda üç gün sonra
  kadir: { palto: [0.018, 0.031, 0.020], pantolon: [0.019, 0.022, 0.019], eldiven: [0.026, 0.020, 0.014], bot: [0.010, 0.009, 0.008], sac: [0.012, 0.010, 0.009], ten: [0.145, 0.098, 0.072], goz: 0.95, sakal: 0.4, kil: [18, 13, 10] },
  erdem: { palto: [0.016, 0.020, 0.032], pantolon: [0.018, 0.020, 0.024], eldiven: [0.150, 0.100, 0.076], bot: [0.011, 0.009, 0.008], sac: [0.012, 0.010, 0.009], ten: [0.18, 0.12, 0.09], goz: 0.8, sakal: 0.1, kil: [18, 13, 10] },
  yigit: { palto: [0.030, 0.036, 0.022], pantolon: [0.021, 0.024, 0.020], eldiven: [0.040, 0.030, 0.020], bot: [0.011, 0.009, 0.008], sac: [0.012, 0.010, 0.009], ten: [0.17, 0.11, 0.08], goz: 0.9, sakal: 0.4, kil: [18, 13, 10] },
  okbi: { palto: (x, y, z) => { if (y < 0.9 || (z > 0.075 && Math.abs(x) < 0.115 && y < 1.27)) return [0.034, 0.021, 0.012]; const a = Math.atan2(z, x) * 0.19, u = Math.abs(((a / 0.075) % 2 + 2) % 2 - 1) > 0.5, v = Math.abs(((y / 0.085) % 2 + 2) % 2 - 1) > 0.5; return u && v ? [0.012, 0.011, 0.011] : u || v ? [0.062, 0.012, 0.009] : [0.135, 0.020, 0.013]; }, pantolon: [0.030, 0.027, 0.022], eldiven: [0.085, 0.050, 0.022], bot: [0.012, 0.010, 0.008], sac: [0.10, 0.096, 0.09], ten: [0.155, 0.092, 0.060], goz: 0.62, sakal: 1.15, kil: [118, 112, 104] },
  devrim: { palto: (x, y) => (Math.abs(y - 1.05) < 0.02 ? [0.020, 0.015, 0.010] : [0.030, 0.042, 0.026]), pantolon: [0.021, 0.025, 0.020], eldiven: [0.040, 0.030, 0.020], bot: [0.011, 0.009, 0.008], sac: [0.030, 0.026, 0.022], ten: [0.175, 0.118, 0.090], goz: 1.1, sakal: 0.75, kil: [52, 44, 36] },
  alperen: { palto: (x, y, z) => { const n = gurultu3(x * 11 + 4, y * 11, z * 11) + 0.4 * gurultu3(x * 27, y * 27, z * 27); return n > 0.24 ? [0.074, 0.062, 0.034] : n < -0.22 ? [0.016, 0.019, 0.011] : [0.040, 0.042, 0.021]; }, pantolon: [0.040, 0.034, 0.024], eldiven: [0.020, 0.018, 0.015], bot: [0.024, 0.017, 0.011], sac: [0.014, 0.011, 0.009], ten: [0.165, 0.102, 0.068], goz: 0.8, sakal: 1.2, kil: [22, 16, 12] },
  ozan: { palto: (x, y, z) => (z > 0.05 && Math.abs(x) < 0.008 ? [0.10, 0.10, 0.10] : [0.032, 0.038, 0.060]), pantolon: [0.018, 0.020, 0.030], eldiven: [0.150, 0.100, 0.076], bot: [0.060, 0.058, 0.055], sac: [0.018, 0.013, 0.010], ten: [0.190, 0.126, 0.098], goz: 1.0, sakal: 0.28, kil: [24, 17, 12] },
  berk: { palto: [0.030, 0.027, 0.026], pantolon: [0.026, 0.030, 0.040], eldiven: [0.012, 0.012, 0.013], bot: [0.014, 0.012, 0.011], sac: [0.022, 0.015, 0.010], ten: [0.180, 0.116, 0.082], goz: 0.85, sakal: 0.42, kil: [30, 20, 13] },
  ahmet: { palto: (x, y) => (Math.abs(y - 1.2) < 0.017 || Math.abs(y - 1.06) < 0.017 ? [0.30, 0.29, 0.05] : [0.013, 0.026, 0.066]), pantolon: (x, y) => (Math.abs(y - 0.42) < 0.018 ? [0.30, 0.29, 0.05] : [0.012, 0.023, 0.058]), eldiven: [0.150, 0.070, 0.018], bot: [0.018, 0.014, 0.010], sac: [0.020, 0.016, 0.012], ten: [0.175, 0.110, 0.076], goz: 0.92, sakal: 0.62, kil: [30, 23, 17] },
  mehdi: { palto: (x, y) => (Math.abs(y - 1.04) < 0.018 ? [0.030, 0.020, 0.012] : y < 0.9 ? [0.016, 0.030, 0.064] : [0.022, 0.044, 0.098]), pantolon: [0.018, 0.033, 0.070], eldiven: [0.055, 0.052, 0.048], bot: [0.016, 0.014, 0.012], sac: [0.020, 0.014, 0.010], ten: [0.185, 0.112, 0.074], goz: 0.55, sakal: 0.16, kil: [20, 13, 9] },
};
/** Köşe renklerinden parçayı tanıyıp yeni kıyafetin rengini verir; geometrinin geri kalanı ortak kalır */
function kiyafet(g, K, dar = false) {
  const p = g.attributes.position, e = g.attributes.color, n = p.count, C = new Float32Array(n * 3), Q = new Float32Array(p.array), y = new BufferGeometry(); for (const ad in g.attributes) y.setAttribute(ad, g.attributes[ad]); y.setIndex(g.index);
  for (let i = 0; i < n; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), r = e.getX(i), o = e.getZ(i) / (r || 1e-6), tur = r > 0.1 ? 'ten' : o > 1.3 ? 'pantolon' : o > 1.05 ? 'eldiven' : Y > 1.6 ? 'sac' : Y < 0.24 ? 'bot' : 'palto', v = typeof K[tur] === 'function' ? K[tur](X, Y, Z) : K[tur], k = 0.8 + 0.34 * gurultu3(X * 31, Y * 31, Z * 31) + 0.16 * gurultu3(X * 9, Y * 9, Z * 9); C[i * 3] = v[0] * k; C[i * 3 + 1] = v[1] * k; C[i * 3 + 2] = v[2] * k; if (tur === 'palto' && Y < 1.0) { const s = lerp(1, 0.78, smoothstep(1.0, 0.62, Y)); Q[i * 3] = X * s; Q[i * 3 + 2] = Z * s; } if (tur === 'palto' && Y > 1.465 && Math.hypot(X, Z) < 0.14 && dar) { /* yaka boyna yaklaşır */ const s = lerp(1, 0.8, smoothstep(1.465, 1.53, Y)); Q[i * 3] = X * s; Q[i * 3 + 2] = Z * s; } }
  y.setAttribute('color', new BufferAttribute(C, 3)); y.setAttribute('position', new BufferAttribute(Q, 3)); return y;
}

/** Blender'da giydirilmiş gövde (araclar/blender/beden.py). Köşe renginde kemik bilgisi gelir: r A kemiği x15, g B kemiği x15, b B'nin payı */
const BEDEN = {}, BEDEN_AD = { surucu: 'omer', yigit: 'kadir', erdem: 'kadir' };
function bedenAl(tip) {
  const ad = BEDEN_AD[tip] || tip, d = HAZIR.model?.['beden-' + ad]; if (!d) return null; if (BEDEN[ad]) return BEDEN[ad]; const g = d.beden.p[0][1], r = g.attributes.aRenk.array, n = r.length / 4, I = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const w = r[i * 4 + 2]; I[i * 4] = Math.round(r[i * 4] / 15); I[i * 4 + 1] = Math.round(r[i * 4 + 1] / 15); W[i * 4] = 255 - w; W[i * 4 + 1] = w; } g.setAttribute('skinIndex', new BufferAttribute(I, 4)); g.setAttribute('skinWeight', new BufferAttribute(W, 4, true)); g.deleteAttribute('aRenk');
  const t = new TextureLoader().load(new URL(`../../gorsel/yuz/beden-${ad}.jpg`, import.meta.url).href); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return (BEDEN[ad] = { g, t });
}

const ONBELLEK = {};
export class Figur {
  /** tur: adam | cin; tip: adamın kılığı (surucu | omer | kadir | okbi | mehdi) */
  constructor(tur, tip = 'omer') {
    this.tur = tur; const bd = bedenAl(tur === 'cin' ? 'cin' : tip), t = bd ? { o: tur === 'cin' ? 0.176 : 0.182, parcalar: [] } : tur === 'cin' ? cinSdf() : adamSdf(), kim = tur === 'cin' ? 'cin' : tip === 'surucu' ? 'omer' : tip, yeni = kafaVar(kim), an = tur + (yeni ? '-govde' : ''); this.o = t.o; if (yeni) t.parcalar.splice(tur === 'cin' ? 2 : 1, 1); /* kafa Blender modelinden gelir */
    const g = bd ? null : ONBELLEK[an] ?? birlestir(t.parcalar.map((p) => agUret(p.f, p.kutu[0], p.kutu[1], p.h, {
      renk: (x, y, z) => { let en = 1e9, r = null; for (const [f, c] of p.parca) { const d = f(x, y, z); if (d < en) { en = d; r = c; } } r = typeof r === 'function' ? r(x, y, z) : r; const k = 0.86 + 0.24 * gurultu3(x * 31, y * 31, z * 31); return [r[0] * k, r[1] * k, r[2] * k]; },
    })));
    this.kok = new Group(); this.kemik = {}; this.dinlenme = {};
    const liste = KEMIK(t.o), kem = [];
    for (const [ad, ust, x, y, z] of liste) { const b = new Bone(); this.dinlenme[ad] = new Vector3(x, y, z); b.position.set(x, y, z); if (ust) { b.position.sub(this.dinlenme[ust]); this.kemik[ust].add(b); } this.kemik[ad] = b; kem.push(b); }
    this.kalcaY = this.kemik.kalca.position.clone();
    if (!bd && !ONBELLEK[an]) { if (yeni && tur === 'cin') { /* gövdenin boynu yeni kafanın boynuna huni gibi girer */ const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = smoothstep(1.472, 1.524, y); if (k > 0 && Math.abs(p.getX(i)) < 0.13) p.setXYZ(i, p.getX(i) * (1 - 0.42 * k), y - 0.008 * k, (p.getZ(i) + 0.014) * (1 - 0.42 * k) - 0.014); } g.computeVertexNormals(); } this.#deriBagla(g, liste); ONBELLEK[an] = g; }
    const mat = tur === 'adam' && !['omer', 'surucu'].includes(tip), m = bd ? new MeshStandardMaterial({ map: bd.t, roughness: mat ? 0.9 : tur === 'cin' ? 0.6 : 0.74, envMapIntensity: mat ? 0.35 : 0.55 }) : new MeshStandardMaterial({ vertexColors: true, roughness: mat ? 0.88 : tur === 'adam' ? 0.52 : 0.56, envMapIntensity: mat ? 0.35 : 0.9 }); /* Ömer yağmurda ıslak, öbürlerinin kumaşı kuru */
    if (tur === 'cin' && !bd) m.side = DoubleSide; // yırtık paçaların içi görünebiliyor
    if (bd) m.color.setScalar(tur === 'cin' ? 0.6 : mat ? 0.4 : 0.5); m.userData.renk = m.color.clone(); const s = (this.ag = new SkinnedMesh(bd ? bd.g : tur === 'adam' && KILIK[tip].palto ? kiyafet(ONBELLEK[an], KILIK[tip], yeni) : g, m)); s.add(this.kemik.kalca); this.kok.updateMatrixWorld(true); this.kemik.kalca.updateMatrixWorld(true); this.iskelet = new Skeleton(kem); s.bind(this.iskelet, new Matrix4()); s.castShadow = true; s.receiveShadow = true; s.frustumCulled = false; this.kok.add(s);
    if (yeni) this.kafa = new Kafa(this, kim, tur === 'cin' ? { islak: true, ton: 0.62 } : { islak: kim === 'omer', doku: tip === 'omer' ? 'omer-yara' : kim, ton: kim === 'omer' ? 0.5 : 0.34 }); else if (tur === 'cin') this.#sac(); else { this.#yuz(t, KILIK[tip]); if (!['omer', 'surucu'].includes(tip)) this.#baslik(tip); }
    this.kok.traverse((o) => { if (o.isMesh) o.layers.enable(KATMAN.YANSIMA); });
    this._q = new Quaternion(); this._a = new Vector3(); this._b = new Vector3(); this._c = new Vector3(); this._d = new Vector3(); this._e = new Euler();
  }

  #deriBagla(g, liste) {
    const D = this.dinlenme, uc = { kalca: 'bel', bel: 'gogus', gogus: 'boyun', boyun: 'bas', kolS: 'onS', onS: 'elS', kolR: 'onR', onR: 'elR', bacakS: 'dizS', dizS: 'ayakS', bacakR: 'dizR', dizR: 'ayakR' };
    const kal = { kalca: 0.12, bel: 0.12, gogus: 0.13, boyun: 0.05, bas: 0.08, kol: 0.05, on: 0.045, el: 0.03, bacak: 0.075, diz: 0.05, ayak: 0.04 };
    const son = { bas: [0, 1.76, 0.01], elS: [this.o + 0.15, 0.82, 0.04], elR: [-this.o - 0.15, 0.82, 0.04], ayakS: [0.116, 0.035, 0.13], ayakR: [-0.116, 0.035, 0.13] };
    const p = g.attributes.position, n = p.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), w = new Float32Array(liste.length);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      liste.forEach(([ad], k) => {
        const a = D[ad], b = son[ad] ?? D[uc[ad]].toArray(); let d = kapsul(x, y, z, a.x, a.y, a.z, b[0], b[1], b[2], 0) - kal[ad.replace(/[SR]$/, '')] * 0.8;
        if (/[SR]$/.test(ad) && (ad.endsWith('S') ? x < -0.01 : x > 0.01)) d += 0.12; // karşı taraf çekmesin
        if (/^(kol|on|el)/.test(ad) && Math.abs(x) < this.o * 0.82) d += 0.08;
        w[k] = 1 / Math.pow(Math.max(d, 0.004) + 0.012, 3.2);
        if (/^(bacak|diz)/.test(ad) && y > 0.25 && Math.hypot(x, z) > 0.09) w[k] *= this.tur === 'adam' && y > 0.56 ? 0.42 : 1; // palto bacağı kısmen izler
      });
      let t = 0; for (let k = 0; k < 4; k++) { let en = 0; for (let j = 1; j < w.length; j++) if (w[j] > w[en]) en = j; I[i * 4 + k] = en; W[i * 4 + k] = w[en]; t += w[en]; w[en] = 0; }
      for (let k = 0; k < 4; k++) W[i * 4 + k] /= t;
    }
    g.setAttribute('skinIndex', new BufferAttribute(I, 4)); g.setAttribute('skinWeight', new BufferAttribute(W, 4));
  }

  /** Yakından bakılan adamın yüzü: kafanın yüzeyine oturan ince boya katmanı (göz, kaş, sakal, yara) */
  #yuz(t, T) {
    let g = ONBELLEK.yuz; if (!g) {
    const f = (x, y, z) => { let m = 1e9; for (const p of t.parcalar) m = Math.min(m, p.f(x, y, z)); return m; }; let yT = 1.95; while (yT > 1.6 && f(0, yT, 0.01) > 0) yT -= 0.003; const NX = 32, NY = 40, W = 0.068, H = 0.0875, yc = yT - 0.148, P = [], U = [], SI = [], SW = [], ix = [], var_ = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = (i / NX * 2 - 1) * W, y = yc + (1 - j / NY * 2) * H; let z = 0.19; for (let k = 0; k < 90; k++) { const d = f(x, y, z); if (d < 0.0004 || z < 0.0) break; z -= Math.max(d * 0.7, 0.0008); } P.push(x, y, z + 0.0026); var_.push(z > 0.012); U.push(i / NX, 1 - j / NY); SI.push(4, 0, 0, 0); SW.push(1, 0, 0, 0); if (i < NX && j < NY) { const a = j * (NX + 1) + i; ix.push([a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2]); } }
    g = ONBELLEK.yuz = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(SI), 4)); g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(SW), 4)); g.setIndex(ix.filter((l) => l.every((v) => var_[v])).flat()); g.computeVertexNormals(); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 660; const q = c.getContext('2d'), r = rastgele(31), el = (x, y, rx, ry, renk, bl = 0, a = 0) => { q.save(); q.filter = bl ? `blur(${bl}px)` : 'none'; q.fillStyle = renk; q.beginPath(); q.ellipse(x, y, rx, ry, a, 0, 7); q.fill(); q.restore(); }, cz = (n, renk, kal, bl = 0) => { q.save(); q.filter = bl ? `blur(${bl}px)` : 'none'; q.strokeStyle = renk; q.lineWidth = kal; q.lineCap = 'round'; q.beginPath(); q.moveTo(n[0], n[1]); q.quadraticCurveTo(n[2], n[3], n[4], n[5]); q.stroke(); q.restore(); };
    for (const s of [-1, 1]) { const x = 256 + s * 118, y = 208; el(x, y, 74, 52, `rgba(38,16,14,${0.55 * T.goz})`, 16); el(x + s * 4, y + 38, 52, 15, `rgba(60,20,24,${0.45 * T.goz})`, 9); q.save(); q.beginPath(); q.moveTo(x - 44, y + 3); q.quadraticCurveTo(x, y - 30, x + 44, y + 1); q.quadraticCurveTo(x, y + 25, x - 44, y + 3); q.clip(); q.fillStyle = '#a89a8e'; q.fillRect(x - 60, y - 40, 120, 80); for (let i = 0; i < 9; i++) cz([x + (r() < 0.5 ? -44 : 44), y + (r() - 0.5) * 24, x + (r() - 0.5) * 30, y + (r() - 0.5) * 20, x + (r() - 0.5) * 24, y + (r() - 0.5) * 18], 'rgba(120,24,20,.5)', 1.2); el(x, y - 4, 17.5, 17.5, '#24160d'); el(x, y - 4, 8.5, 8.5, '#030202'); el(x - 6, y - 10, 3.6, 3.6, '#e8e4dc'); el(x, y - 26, 52, 15, 'rgba(12,5,4,.65)', 5); q.restore(); cz([x - 47, y + 4, x, y - 33, x + 47, y + 1], 'rgba(16,8,6,.95)', 6); cz([x - 42, y + 7, x, y + 28, x + 42, y + 5], 'rgba(70,24,22,.6)', 3.5); cz([x - s * 50, y - 52, x, y - 74, x + s * 62, y - 44], `rgba(${T.kil.map((v) => v * 0.9 | 0)},.92)`, 17, 2); cz([x - s * 50, y - 48, x - s * 10, y - 66, x + s * 40, y - 56], `rgba(${T.kil.map((v) => v * 0.6 | 0)},.9)`, 11, 1); }
    cz([222, 356, 256, 372, 290, 356], 'rgba(36,14,12,.75)', 7, 3); el(236, 352, 9, 6, 'rgba(10,3,3,.9)', 2); el(276, 352, 9, 6, 'rgba(10,3,3,.9)', 2); el(256, 452, 62, 17, 'rgba(96,38,34,.75)', 4); cz([198, 450, 256, 462, 314, 451], 'rgba(18,5,5,.95)', 8, 1.5); el(256, 474, 40, 8, 'rgba(140,72,62,.4)', 5);
    for (let i = 0; i < 5200; i++) { const x = r() * 512, y = 330 + r() * 330, u = (x - 256) / 256, agz = Math.hypot((x - 256) / 74, (y - 454) / 24); const yog = (y > 392 && Math.abs(u) < 0.32 && y < 440 ? 0.75 : 0) + (y > 480 ? 0.95 : 0) + (Math.abs(u) > 0.42 && y > 360 ? 0.8 : 0); if (agz < 1.05 || r() > yog * T.sakal) continue; { const k = 1 + r(), b = T.kil; q.strokeStyle = `rgba(${b[0] * k | 0},${b[1] * k | 0},${b[2] | 0},${0.35 + r() * 0.4})`; } q.lineWidth = 1.5; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - 0.5) * 6, y + 5 + r() * 5); q.stroke(); }
    if (T === KILIK.okbi) for (let i = 0; i < 900; i++) { const x = 256 + (r() + r() - 1) * 92, y = 418 + r() * 26 + Math.abs(x - 256) * 0.16; cz([x, y - 8, x + (x - 256) * 0.05, y, x + (x - 256) * 0.1, y + 10 + r() * 6], `rgba(${T.kil.map((v) => v * (0.7 + r() * 0.5) | 0)},.8)`, 2.2); } // pala bıyık
    if (T.yara) { cz([318, 42, 344, 86, 352, 128], 'rgba(70,6,5,.95)', 9, 1); cz([322, 44, 346, 88, 353, 124], 'rgba(20,1,1,.95)', 3.5); cz([352, 126, 372, 230, 396, 330], 'rgba(74,8,6,.7)', 8, 3); cz([350, 130, 384, 220, 392, 420], 'rgba(60,6,5,.5)', 5, 3); } for (let i = 0; i < (T.yara ? 26 : 12); i++) el(r() * 512, r() * 660, 8 + r() * 34, 6 + r() * 20, `rgba(28,20,13,${0.08 + r() * 0.14})`, 9, r() * 3);
    q.globalCompositeOperation = 'destination-in'; const m = q.createRadialGradient(256, 330, 190, 256, 330, 356); m.addColorStop(0, '#000'); m.addColorStop(0.72, 'rgba(0,0,0,.9)'); m.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = m; q.fillRect(0, 0, 512, 660); const d = new CanvasTexture(c); d.colorSpace = SRGBColorSpace; d.anisotropy = 6;
    const y = new SkinnedMesh(g, new MeshStandardMaterial({ map: d, color: T.yara ? 0xffffff : 0xb4b0ac, transparent: true, roughness: T.yara ? 0.5 : 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, envMapIntensity: 0.7 })); y.bind(this.iskelet, new Matrix4()); y.frustumCulled = false; y.receiveShadow = true; this.kok.add(y); this.yuz = y;
  }
  /** Kadir'in ve Okbi'nin kasketi, Mehdi'nin ponponlu beresi */
  #baslik(tip) {
    const b = this.kemik.bas, y0 = this.dinlenme.bas, ek = (geo, renk, x, y, z, o = {}) => { const m = new Mesh(geo, new MeshStandardMaterial({ color: renk, roughness: 0.95, side: DoubleSide })); m.position.set(x, y - y0.y, z - y0.z); m.scale.set(...(o.s || [1, 1, 1])); m.rotation.set(o.rx || 0, 0, 0); m.castShadow = true; b.add(m); return m; };
    const BERE = { mehdi: [0x8a2a1a, 0x6e1f14, 0xc9b48a], alperen: [0x343a24, 0x282d1c], ozan: [0x54575c, 0x3c3f44] }[tip]; if (tip === 'berk') { ek(new SphereGeometry(0.112, 26, 16, Math.PI * 0.80, Math.PI * 1.40, 0, Math.PI * 0.74), 0x24201f, 0, 1.712, -0.006, { s: [0.9, 1.06, 1.1] }); ek(new TorusGeometry(0.074, 0.026, 10, 26), 0x5a1d18, 0, 1.532, 0.002, { s: [1.02, 1.0, 1.1], rx: Math.PI / 2 + 0.12 }); return; } /* kapüşon ve atkı */
    if (tip === 'ahmet') { ek(new SphereGeometry(0.106, 28, 14, 0, TAU, 0, Math.PI * 0.53), 0xc8951a, 0, 1.734, -0.008, { s: [0.95, 1.02, 1.16] }); ek(new CylinderGeometry(0.119, 0.123, 0.011, 30), 0xb58516, 0, 1.735, 0.014, { s: [0.9, 1, 1.24], rx: 0.07 }); ek(new CylinderGeometry(0.012, 0.012, 0.2, 10), 0xb58516, 0, 1.834, -0.008, { rx: Math.PI / 2 }); return; } /* baret */
    if (!BERE) { const am = tip === 'kadir' || tip === 'devrim', R1 = am ? 0x26331f : 0x2c2620, R2 = am ? 0x1c2618 : 0x241f1a; if (am) ek(new SphereGeometry(0.011, 10, 8), 0xb08a3a, 0, 1.772, 0.098); ek(new SphereGeometry(0.1, 24, 12, 0, TAU, 0, Math.PI * 0.56), R1, 0, 1.752, -0.012, { s: [0.98, 0.5, 1.16], rx: 0.1 }); ek(new CylinderGeometry(0.094, 0.09, 0.024, 26, 1, true), R2, 0, 1.748, -0.008, { s: [0.95, 1, 1.1], rx: 0.08 }); ek(new CylinderGeometry(0.088, 0.088, 0.007, 22, 1, false, -Math.PI / 2, Math.PI), 0x1c1814, 0, 1.742, 0.052, { s: [0.86, 1, 0.92], rx: 0.3 }); }
    else { ek(new SphereGeometry(0.094, 24, 14, 0, TAU, 0, Math.PI * 0.54), BERE[0], 0, 1.726, -0.012, { s: [0.96, 1.02, 1.1] }); ek(new TorusGeometry(0.088, 0.0135, 10, 30), BERE[1], 0, 1.728, -0.01, { s: [0.96, 1.1, 1.5], rx: Math.PI / 2 + 0.1 }); if (BERE[2]) ek(new SphereGeometry(0.026, 12, 10), BERE[2], 0, 1.836, -0.022); if (tip === 'alperen') { ek(new CylinderGeometry(0.024, 0.027, 0.03, 16), 0x17181a, 0, 1.752, 0.096, { rx: Math.PI / 2 - 0.1 }); ek(new CylinderGeometry(0.019, 0.019, 0.004, 16), 0x9a9688, 0, 1.754, 0.113, { rx: Math.PI / 2 - 0.1 }); } }
  }
  /** Bertuğ'un saçı: kısa, ıslak, alnına yedi tutam yapışmış; çenesinden sakal sarkar */
  #sac() {
    const r = rastgele(21), P = [], N = [], C = [], SI = [], SW = [], ix = [], S = 12; this.#sakal(r, P, N, C, SI, SW, ix);
    for (let i = 0; i < 260; i++) {
      const on = i < 105, alin = i < 46, a = alin ? ((i % 7) - 3) * 0.25 + (r() + r() - 1) * 0.12 : on ? (r() < 0.5 ? 1 : -1) * (0.85 + r() * 0.45) : 0.95 + r() * (TAU - 1.9); // a=0 yüz
      const en = alin ? 0.0012 + r() * r() * 0.0038 : 0.007 + r() * 0.012, boy = alin ? [0.015, 0.075, 0.03, 0.1, 0.022, 0.055, 0.012][i % 7] * (0.7 + r() * 0.5) : on ? 0.012 + r() * 0.05 : 0.03 + r() * 0.06, faz = r() * 9, dl = 0.6 + r() * 0.8, bast = P.length / 3;
      const kv = Math.abs(a) < 0.85 && on ? [0.62, 0.55, 0.42, 0.6, 0.5, 0.64, 0.6][i % 7] + r() * 0.05 : 0.94, yS = 1.70 + Math.cos(kv * Math.PI * 0.5) * 0.096, sx = Math.sin(a), cz = Math.cos(a), rx = 0.077 + r() * 0.012, rz = 0.094 + r() * 0.013;
      for (let k = 0; k <= S; k++) {
        const t = k / S, ust = Math.min(1, t / 0.36), th = ust * Math.PI * 0.5 * kv; let x = sx * rx * Math.sin(th) + (1 - ust) * (r() - 0.5) * 0.004, z = cz * rz * Math.sin(th) - 0.006, y = 1.70 + Math.cos(th) * 0.096; // önce kafatasını izle, sonra düş
        if (t > 0.36) { const u = (t - 0.36) / 0.64; y = yS - u * boy; if (on) z += u * boy * 0.22; x *= 1 - u * (on ? 0.18 : -0.1); z *= 1 - u * (on ? 0.12 : 0.05); if (!on && Math.abs(sx) > 0.5) z += u * 0.03; x += Math.sin(u * 5 * dl + faz) * 0.008 * u; z += Math.cos(u * 4 * dl + faz) * 0.006 * u; }
        const w = en * (1 - 0.75 * t * t), eg = (r() - 0.5) * 0.004, nx = sx + (r() - 0.5) * 0.7, nz = cz + (r() - 0.5) * 0.7, ny = 0.15 + (1 - ust) * 0.9, l = Math.hypot(nx, ny, nz), ton = 0.0025 + 0.004 * r();
        for (const s of [-1, 1]) { P.push(x + cz * w * s, y, z - sx * w * s + eg); N.push(nx / l, ny / l, nz / l); C.push(ton * 1.1, ton, ton * 0.95); SI.push(4, 0, 0, 0); SW.push(1, 0, 0, 0); }
        if (k) { const q = bast + (k - 1) * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
    g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(SI), 4)); g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(SW), 4)); g.setIndex(ix);
    const s = new SkinnedMesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: DoubleSide, envMapIntensity: 0.08 })); s.bind(this.iskelet, new Matrix4()); s.castShadow = true; s.frustumCulled = false; this.kok.add(s);
  }
  #sakal(r, P, N, C, SI, SW, ix) {
    for (let i = 0; i < 150; i++) {
      const a = (r() + r() - 1) * 1.25, sx = Math.sin(a), cz = Math.cos(a), on = 1 - Math.abs(a) / 1.25, x0 = sx * (0.05 + 0.006 * r()), y0 = 1.578 + (1 - on) * 0.034 - r() * 0.02 * on, z0 = 0.03 + cz * 0.047 + (r() - 0.5) * 0.008, boy = (0.018 + on * 0.055) * (0.6 + r() * 0.7), w0 = 0.0022 + r() * 0.0034, bast = P.length / 3, eg = (r() - 0.5) * 0.02;
      for (let k = 0; k <= 4; k++) { const u = k / 4, w = w0 * (1 - u * 0.85), x = x0 * (1 - u * 0.3) + eg * u, y = y0 - u * boy, z = z0 + Math.sin(u * 2.2) * 0.006 * on - u * 0.008, ton = 0.004 + 0.007 * r(); for (const s of [-1, 1]) { P.push(x + cz * w * s, y, z - sx * w * s); const l = Math.hypot(sx, 0.2, cz); N.push(sx / l, 0.2 / l, cz / l); C.push(ton * 1.15, ton, ton * 0.9); SI.push(4, 0, 0, 0); SW.push(1, 0, 0, 0); } if (k) { const q = bast + (k - 1) * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    }
  }

  sifirla() { for (const k in this.kemik) { this.kemik[k].rotation.set(0, 0, 0); this.kemik[k].quaternion.identity(); } this.kemik.kalca.position.copy(this.kalcaY); }
  don(ad, x = 0, y = 0, z = 0) { this.kemik[ad].quaternion.setFromEuler(this._e.set(x, y, z, 'YXZ')); }

  /** Yürüyüş: evre radyan, guc 0..1 */
  yuru(evre, guc, { adim = 0.5, sendele = 0 } = {}) {
    const s = Math.sin(evre), c = Math.cos(evre), k = this.kemik;
    for (const [y, f] of [['S', 1], ['R', -1]]) {
      const v = s * f, sal = Math.max(0, c * f); this.don('bacak' + y, -v * adim * guc - sal * 0.28 * guc, 0, f * 0.02); this.don('diz' + y, (sal * 0.95 + 0.12 + Math.max(0, -v) * 0.18) * guc, 0, 0); this.don('ayak' + y, (v * 0.22 - sal * 0.25) * guc, 0, 0);
      this.don('kol' + y, v * adim * 0.75 * guc, 0, f * 0.06); this.don('on' + y, -0.22 - Math.max(0, -v) * 0.3 * guc, 0, 0);
    }
    k.kalca.position.y = this.kalcaY.y - 0.018 * guc - Math.abs(s) * 0.028 * guc; this.don('kalca', 0.02 * guc, s * 0.08 * guc, c * 0.035 * guc + sendele * Math.sin(evre * 0.5) * 0.09); this.don('gogus', 0.07 * guc, -s * 0.12 * guc, -c * 0.03 * guc - sendele * Math.sin(evre * 0.5) * 0.07);
  }
  /** Elin figür uzayında bir noktaya uzanması (iki kemikli ters kinematik) */
  uzan(yan, hx, hy, hz, dirsek = [0, -1, -0.4], guc = 1) {
    const { _a: S, _b: T, _c: u, _d: p, _q: q } = this, D = this.dinlenme, kol = this.kemik['kol' + yan], on = this.kemik['on' + yan]; this.kok.updateMatrixWorld(true);
    const ters = new Matrix4().copy(this.kok.matrixWorld).invert(), ust = new Matrix4().multiplyMatrices(ters, kol.parent.matrixWorld), qu = new Quaternion().setFromRotationMatrix(ust);
    S.copy(kol.position).applyMatrix4(ust); T.set(hx, hy, hz); const r1 = new Vector3().subVectors(D['on' + yan], D['kol' + yan]), r2 = new Vector3().subVectors(D['el' + yan], D['on' + yan]), L1 = r1.length(), L2 = r2.length();
    u.subVectors(T, S); const d = clamp(u.length(), 0.08, (L1 + L2) * 0.998); u.normalize(); const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    p.fromArray(dirsek); p.addScaledVector(u, -p.dot(u)).normalize(); const E = new Vector3().copy(S).addScaledVector(u, ca * L1).addScaledVector(p, sa * L1);
    const q1 = new Quaternion().setFromUnitVectors(r1.normalize(), new Vector3().subVectors(E, S).normalize()), q2 = new Quaternion().setFromUnitVectors(r2.normalize(), new Vector3().copy(S).addScaledVector(u, d).sub(E).normalize());
    const y1 = qu.clone().invert().multiply(q1), y2 = q1.clone().invert().multiply(q2); if (guc < 1) { y1.copy(kol.quaternion.clone().slerp(y1, guc)); y2.copy(on.quaternion.clone().slerp(y2, guc)); } kol.quaternion.copy(y1); on.quaternion.copy(y2); void q;
  }
  elNokta(yan, hedef, ox = 0, oy = -0.1, oz = 0.03) { this.kok.updateMatrixWorld(true); return hedef.set(ox, oy, oz).applyMatrix4(this.kemik['el' + yan].matrixWorld); }
}

/** Bahçe küreği: sap yerel +Y boyunca, kaşık aşağıda */
export function kurekYap() {
  const h = aletYap('kurek'); if (h) { h.children.forEach((m) => m.layers.enable(KATMAN.YANSIMA)); return h; }
  const g = new Group(), ahsap = new MeshStandardMaterial({ color: 0x4a3420, roughness: 0.62 }), celik = new MeshStandardMaterial({ color: 0x33302c, roughness: 0.42, metalness: 0.75, side: DoubleSide });
  const sap = new Mesh(new CylinderGeometry(0.0165, 0.019, 0.98, 10), ahsap); sap.position.y = 0.32;
  const agiz = agUret((x, y, z) => { const en = 0.108 - smoothstep(-0.36, -0.5, y) * 0.075, e = z + x * x * 2.6 - (y + 0.35) * (y + 0.35) * 0.35; return smax(Math.max(Math.abs(x) - en, Math.abs(y + 0.35) - 0.16), Math.abs(e) - 0.0052, 0.004); }, [-0.13, -0.53, -0.06], [0.13, -0.17, 0.05], 0.0068);
  const bic = new Mesh(agiz, celik), boy = new Mesh(new CylinderGeometry(0.021, 0.026, 0.14, 10), celik); boy.position.y = -0.17;
  const tut = new Mesh(new TorusGeometry(0.052, 0.0125, 8, 18, Math.PI), ahsap); tut.position.y = 0.81; tut.scale.y = 1.15; const cub = new Mesh(new CylinderGeometry(0.0135, 0.0135, 0.115, 8), ahsap); cub.rotation.z = Math.PI / 2; cub.position.y = 0.868;
  tut.rotation.z = Math.PI; tut.position.y = 0.868; g.add(sap, bic, boy, tut, cub); g.children.forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.layers.enable(KATMAN.YANSIMA); }); return g;
}
export function fenerYap() { // ışık yerel +Z yönüne
  const g = new Group(), k = new MeshStandardMaterial({ color: 0x24262a, roughness: 0.35, metalness: 0.8 });
  const gov = new Mesh(new LatheGeometry([[0, -0.1], [0.015, -0.1], [0.016, 0.03], [0.026, 0.058], [0.027, 0.085], [0.0235, 0.085], [0.0235, 0.078]].map(([a, b]) => new Vector2(a, b)), 18), k); gov.rotation.x = Math.PI / 2; gov.castShadow = false;
  const cam = new Mesh(new SphereGeometry(0.0232, 16, 8), new MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d8, emissiveIntensity: 0, roughness: 0.2 })); cam.scale.z = 0.22; cam.position.z = 0.078; g.add(gov, cam); g.userData.cam = cam.material; return g;
}

// --- yakın plan eller ---
const zincir = (x, y, z, n, r0, r1) => { let d = 1e9; const m = n.length / 3 - 1; for (let i = 0; i < m; i++) d = smin(d, kapsul(x, y, z, n[i * 3], n[i * 3 + 1], n[i * 3 + 2], n[i * 3 + 3], n[i * 3 + 4], n[i * 3 + 5], lerp(r0, r1, i / m), lerp(r0, r1, (i + 1) / m)), 0.004); return d; };
/** Radyo düğmesini çeviren sağ el: eldivenli adam ya da Bertuğ'un çıplak, çamurlu eli. Düğme ekseni yerel +Z, merkez orijin. */
export function dugmeEli(tur) {
  const e = tur === 'adam', k = e ? 1.0 : 0.82, uz = e ? 0.0012 : 0;
  const bas = [-0.05, -0.02, 0.066, -0.036, -0.015, 0.034, -0.0225, -0.0105, 0.0088], isa = [-0.03, 0.012, 0.074, -0.011, 0.034, 0.05, 0.0085, 0.028, 0.025, 0.0178, 0.0143, 0.008], ort = [-0.0135, -0.0025, 0.076, 0.012, 0.021, 0.049, 0.0268, 0.013, 0.025, 0.0228, -0.0015, 0.0092];
  const yuz = [0.003, -0.018, 0.079, 0.032, 0.001, 0.058, 0.0355, -0.013, 0.037, 0.024, -0.024, 0.037], ser = [0.0185, -0.034, 0.084, 0.041, -0.022, 0.068, 0.0435, -0.033, 0.053, 0.033, -0.041, 0.052], bil = [-0.08, -0.05, 0.155];
  const r0 = 0.0098 * k + uz, r1 = 0.0078 * k + uz;
  const avuc = (x, y, z) => { let d = 1e9; for (const [q, r] of [[isa, 0.0165], [ort, 0.017], [yuz, 0.0165], [ser, 0.0145], [bas, 0.0175]]) d = smin(d, kapsul(x, y, z, ...bil, q[0], q[1], q[2], 0.021 * k, r * k * 0.86), 0.013); return d; };
  const kilif = (x, y, z) => { const t = ((x - bil[0]) * -0.2 + (y - bil[1]) * -0.1 + (z - bil[2]) * 0.27) / 0.1229; const c = kapsul(x, y, z, ...bil, -0.3, -0.16, 0.45, 0.041, 0.062); return Math.max(c + 0.0018 * Math.sin(t * 34 + Math.sin(x * 60 + y * 44) * 1.9) + 0.0014 * Math.sin(t * 15 + z * 40), 0.16 + 0.02 * Math.sin(x * 40 + y * 60) - t); };
  const f = (x, y, z) => { let d = avuc(x, y, z); d = smin(d, zincir(x, y, z, bas, r0 * 1.12, r1 * 1.1), 0.008); for (const q of [isa, ort, yuz, ser]) d = smin(d, zincir(x, y, z, q, r0, r1), 0.0045); d = smin(d, kapsul(x, y, z, ...bil, -0.3, -0.16, 0.45, 0.0225 * k, 0.04 * k), 0.02); if (e) return Math.min(d + 0.0011 * gurultu3(x * 95, y * 95, z * 60), kilif(x, y, z)); // kol yeni yalnız eldivenli adamda
    for (const [q, r] of [[isa, 0.0089], [ort, 0.0092], [yuz, 0.0088], [ser, 0.0079]]) { d = smin(d, Math.hypot(x - q[3], y - q[4], z - q[5]) - r, 0.0025); d = smin(d, Math.hypot(x - q[0], y - q[1] - 0.004, z - q[2] - 0.003) - r * 1.18, 0.007); } // çıkık boğumlar
    return d + 0.0007 * gurultu3(x * 140, y * 140, z * 90) + 0.0012 * Math.max(0, gurultu3(x * 34 + 9, y * 60, z * 16)); };
  const tirnak = [bas, isa, ort].map((q) => q.slice(-3));
  const g = agUret(f, [-0.37, -0.24, -0.006], [0.07, 0.075, 0.47], 0.0036, {
    renk: (x, y, z) => {
      if (e && kilif(x, y, z) < avuc(x, y, z) - 0.002 && kilif(x, y, z) < 0.003) return [0.028, 0.025, 0.021];
      if (e) { const n = 0.7 + 0.5 * gurultu3(x * 160, y * 160, z * 160); return [0.024 * n, 0.022 * n, 0.021 * n]; }
      const n = gurultu3(x * 70, y * 70, z * 70) * 0.5 + gurultu3(x * 210, y * 210, z * 210) * 0.4, cam = smoothstep(0.0, 0.42, n + smoothstep(0.06, 0.0, z) * 0.3); let t = 1; for (const q of tirnak) t = Math.min(t, smoothstep(0.005, 0.0095, Math.hypot(x - q[0], y - q[1], z - q[2]) - 0.0035));
      const m = Math.max(cam * 0.85, (1 - t) * 0.96), dam = smoothstep(0.05, 0, Math.abs(gurultu3(x * 46 + 3, y * 46, z * 30))) * 0.3, mor = smoothstep(0.1, 0.6, gurultu3(x * 19 + 7, y * 19, z * 13)) * 0.5, yara = Math.hypot(x - bil[0] - 0.012, y - bil[1] - 0.03, z - bil[2] - 0.004), y0 = smoothstep(0.024, 0.009, yara), iz = smoothstep(0.012, 0.004, Math.abs(x - bil[0] - 0.012 + (z - bil[2]) * 0.55)) * smoothstep(0.0, 0.03, z - bil[2]) * smoothstep(0.17, 0.05, z - bil[2]) * 0.8;
      let R = lerp(0.215, 0.105, mor) * (1 - dam), G = lerp(0.198, 0.074, mor) * (1 - dam * 0.85), B = lerp(0.170, 0.084, mor) * (1 - dam * 0.4); R = lerp(R, 0.038, m); G = lerp(G, 0.027, m); B = lerp(B, 0.018, m); const w = Math.max(y0, iz); return [lerp(R, lerp(0.045, 0.004, smoothstep(0.013, 0.006, yara)), w), lerp(G, 0.003, w), lerp(B, 0.003, w)]; // bileğinde çivi deliği, ondan sızan kuru kan
    },
  });
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: e ? 0.33 : 0.5, envMapIntensity: e ? 1.8 : 1.1, side: DoubleSide })); m.castShadow = false; m.receiveShadow = false; return m;
}
/** Direksiyonu kavrayan eldivenli el. a: simit üzerindeki açı, s: +1 sol el, -1 sağ el. Direksiyon uzayında döner. */
export function direksiyonEli(a, s) {
  const X = new Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(s), Y = new Vector3(Math.cos(a), Math.sin(a), 0), Z = new Vector3(0, 0, -1); // teğet, dışarı, sürücüye
  const k = new Vector3(s * 0.12, -0.17, -0.27), kx = k.dot(X), ky = k.dot(Y), kz = k.dot(Z); // ön kolun gittiği yer
  const f = (x, y, z) => { let d = 1e9; for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.0205; d = smin(d, zincir(x, y, z, [u * 1.05, 0.034, 0.018, u, 0.026, -0.016, u * 0.97, -0.004, -0.0265, u * 0.95, -0.0235, -0.008], 0.0116, 0.0098), 0.005); }
    d = smin(d, kapsul(x, y, z, -0.03, 0.036, 0.028, 0.03, 0.036, 0.028, 0.0185), 0.012); const bx = kx * 0.3, by = 0.03 + ky * 0.3, bz = 0.036 + kz * 0.3; d = smin(d, kapsul(x, y, z, 0, 0.034, 0.032, bx, by, bz, 0.029, 0.026), 0.02); d = smin(d, zincir(x, y, z, [0.026, 0.026, 0.036, 0.047, 0.010, 0.030, 0.066, 0.002, 0.018], 0.0125, 0.0095), 0.01);
    const t = Math.hypot(x - bx, y - by, z - bz); return smin(d, kapsul(x, y, z, lerp(bx, kx, 0.12), lerp(by, 0.03 + ky, 0.12), lerp(bz, 0.036 + kz, 0.12), kx * 1.35, 0.03 + ky * 1.35, 0.036 + kz * 1.35, 0.04, 0.058) + 0.0016 * Math.sin(t * 70 + x * 40), 0.006); };
  const uc = [kx * 1.35, 0.03 + ky * 1.35, 0.036 + kz * 1.35], mn = [-0.09, -0.05, -0.05], mx = [0.09, 0.08, 0.09]; uc.forEach((v, i) => { mn[i] = Math.min(mn[i], v - 0.07); mx[i] = Math.max(mx[i], v + 0.07); });
  const g = agUret(f, mn, mx, 0.0052, { renk: (x, y, z) => ((x * kx + (y - 0.03) * ky + (z - 0.036) * kz) / k.lengthSq() > 0.36 ? [0.028, 0.025, 0.021] : [0.010, 0.0095, 0.0095]) });
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: DoubleSide })); m.castShadow = false;
  m.matrixAutoUpdate = false; m.matrix.makeBasis(X, Y, Z).setPosition(Math.cos(a) * 0.188, Math.sin(a) * 0.188, 0); return m;
}
