// Bagaj Motoru'nun gölgelendiricisi: ortak kısım + dünya (opak, yaprak, saydam), gök, gölge haritası.
const PI = 3.14159265;

struct Lamba { yer: vec4f, renk: vec4f } // yer.w: menzil
struct Kare {
  vp: mat4x4f, ters_vp: mat4x4f, golge_vp: mat4x4f, fener_vp: mat4x4f, cati_vp: mat4x4f,
  goz: vec4f,        // xyz, w: zaman
  ay_yon: vec4f, ay_renk: vec4f,
  ust: vec4f, alt: vec4f,         // ortam ışığı: gökten, yerden
  gok_ust: vec4f, gok_ufuk: vec4f, // gök renkleri; gok_ust.w: gündüz payı
  sis: vec4f,        // renk, w: yoğunluk
  sis2: vec4f,       // x: sis tavanı (metre), y: zemin y, z: ıslaklık, w: yer altı
  fener_yer: vec4f, fener_yon: vec4f, fener_renk: vec4f, // fener_yon.w: lambaların gücü
  boy: vec4f,        // hedef en, boy, 1/en, 1/boy
  secim: vec4u,      // seçili nesne, üstünde durulan nesne, lamba sayısı, kişi sayısı
  hava: vec4f,       // yağmur, huzme, şimşek, fener gölgesi var mı
  kam_hiz: vec4f,    // kameranın hızı: yağmur çizgilerini eğer
  kisi: array<vec4f, 8>, // kişinin ayağı, w: yere düşen karaltının gücü
  lamba: array<Lamba, 64>,
}
struct Malzeme {
  renk: vec4f,       // rgb, w: saydamlık
  isima: vec4f,      // rgb, w: ortam yansıması
  a: vec4f,          // pürüz, metal, alfa eşiği, normal gücü
  olcek: vec4f,      // uv ölçeği xy, yosun, ton
  b: vec4f,          // x: yüksekliğin pürüze etkisi
  tur: vec4u,        // x: tür, y: bayraklar (1 doku, 2 normal, 4 ışımaya doku, 8 köşe rengi)
}
struct Nesne { r0: vec4f, r1: vec4f, r2: vec4f, bayrak: vec4u } // bayrak.x: 1 gizli

@group(0) @binding(0) var<uniform> K: Kare;
@group(0) @binding(1) var<storage, read> nesneler: array<Nesne>;
@group(0) @binding(2) var golge_doku: texture_depth_2d;
@group(0) @binding(3) var golge_orn: sampler_comparison;
@group(0) @binding(4) var fener_doku: texture_depth_2d;
@group(0) @binding(5) var cati_doku: texture_depth_2d;
@group(1) @binding(0) var<uniform> M: Malzeme;
@group(1) @binding(1) var t_renk: texture_2d<f32>;
@group(1) @binding(2) var t_normal: texture_2d<f32>;
@group(1) @binding(3) var orn: sampler;

const T_STD = 0u; const T_MODEL = 1u; const T_ZEMIN = 2u; const T_YOL = 3u; const T_SU = 4u; const T_GOVDE = 5u; const T_YAPRAK = 6u; const T_OT = 7u; const T_DUZ = 8u;

// ---- gürültü ----
fn k21(p0: vec2f) -> f32 { var p = fract(p0 * vec2f(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
fn g2(p: vec2f) -> f32 { let i = floor(p); var f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(k21(i), k21(i + vec2f(1., 0.)), f.x), mix(k21(i + vec2f(0., 1.)), k21(i + vec2f(1., 1.)), f.x), f.y); }
fn fbm(p: vec2f) -> f32 { return g2(p) * .5 + g2(p * 2.03 + 7.1) * .25 + g2(p * 4.1 - 3.7) * .125 + g2(p * 8.3 + 1.9) * .0625; }

// ---- gök ----
fn gok(d: vec3f) -> vec3f {
  let y = max(d.y, 0.); let gun = K.gok_ust.w;
  var r = mix(K.gok_ufuk.rgb, K.gok_ust.rgb, smoothstep(0., .55, y));
  let p = d.xz / (y + .22); let t = K.goz.w * .006;
  let b = smoothstep(.34, .74, fbm(p * 1.25 + vec2f(t, t * .4)) + .22 * fbm(p * 4.6 - vec2f(t * 2., 0.)));
  r = mix(r, mix(K.gok_ufuk.rgb * .52, vec3f(.92), gun * .8), b * .62 * smoothstep(.02, .22, y));
  let m = max(dot(d, K.ay_yon.xyz), 0.); // ay ve halesi
  r += K.ay_renk.rgb * (pow(m, 900.) * 9. * (1. - b * .8) + pow(m, 24.) * .10 + pow(m, 5.) * .035);
  if (d.y < 0.) { r = mix(r, K.gok_ufuk.rgb * .55, smoothstep(0., -.25, d.y)); }
  return r;
}
fn gok_sisli(d: vec3f) -> vec3f { return mix(gok(d), K.sis.rgb, exp(-max(d.y, 0.) * 9.) * min(1., K.sis.w * 22.)); }
fn sisle(renk: vec3f, p: vec3f) -> vec3f {
  let v = p - K.goz.xyz; let uz = length(v); let d = v / max(uz, 1e-4);
  // yere yakın kalın, yukarı çıktıkça incelen sis: yol boyunca tam toplam
  let h0 = K.goz.y - K.sis2.y; let c = 1. / K.sis2.x; let e = d.y * uz * c;
  let ort = exp(-max(h0, -2.) * c) * select((1. - exp(-e)) / e, 1., abs(e) < 1e-3);
  let k = 1. - exp(-K.sis.w * uz * clamp(ort, 0., 1.6));
  let m = max(dot(d, K.ay_yon.xyz), 0.);
  var r = mix(renk, K.sis.rgb + K.ay_renk.rgb * pow(m, 8.) * .05 * (1. - K.sis2.w), k);
  // gece uzaktakiler arkalarındaki göğe karışır: haritanın kıyısı görünmez
  let e2 = max(uz - 52., 0.) * K.sis.w * 2.6 * (1. - K.gok_ust.w) * (1. - K.sis2.w); if (e2 > .01) { r = mix(r, gok_sisli(d), 1. - exp(-e2)); }
  return r;
}

// ---- ışık ----
fn ggx(n: vec3f, v: vec3f, l: vec3f, a: f32, f0: vec3f, dif: vec3f) -> vec3f {
  let h = normalize(v + l); let nl = max(dot(n, l), 0.); let nv = max(dot(n, v), 1e-3); let nh = max(dot(n, h), 0.); let vh = max(dot(v, h), 0.);
  let a2 = a * a; let q = nh * nh * (a2 - 1.) + 1.; let D = a2 / (PI * q * q + 1e-6);
  let G = .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2) + 1e-5);
  let F = f0 + (1. - f0) * pow(1. - vh, 5.);
  return (dif / PI + D * G * F) * nl * PI;
}
fn golge(p: vec3f, n: vec3f) -> f32 {
  let q4 = K.golge_vp * vec4f(p + n * .06, 1.); let q = q4.xyz / q4.w; let uv = q.xy * vec2f(.5, -.5) + .5;
  if (any(uv < vec2f(.002)) || any(uv > vec2f(.998)) || q.z > 1.) { return 1.; }
  let px = 1. / vec2f(textureDimensions(golge_doku)); var t = 0.;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { t += textureSampleCompareLevel(golge_doku, golge_orn, uv + vec2f(f32(x), f32(y)) * px * 1.25, q.z - .0004); } }
  let k = max(abs(uv.x - .5), abs(uv.y - .5)); return mix(t / 9., 1., smoothstep(.42, .498, k));
}
fn fener_golge(p: vec3f, n: vec3f) -> f32 { // el fenerinin düşürdüğü gölge
  if (K.hava.w < .5) { return 1.; } let uz = distance(p, K.fener_yer.xyz); let c = K.fener_vp * vec4f(p + n * (.006 + uz * .0026), 1.); if (c.w < .05) { return 1.; }
  let q = c.xyz / c.w; let uv = q.xy * vec2f(.5, -.5) + .5; if (any(uv < vec2f(0.)) || any(uv > vec2f(1.))) { return 1.; }
  let px = 1.3 / vec2f(textureDimensions(fener_doku)); var t = 0.;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { t += textureSampleCompareLevel(fener_doku, golge_orn, uv + vec2f(f32(x), f32(y)) * px, q.z - .00012); } } return t / 9.;
}
fn fener_koni(c: f32) -> f32 { return smoothstep(.86, .985, c) * .75 + smoothstep(.72, .93, c) * .25; }
fn kisi_ort(p: vec3f) -> f32 { // kişinin ayağının dibi karanlık kalır: havada duruyor gibi görünmez
  var o = 1.; for (var i = 0u; i < K.secim.w; i++) { let d = p - K.kisi[i].xyz; if (d.y > -.6 && d.y < .5) { o *= 1. - K.kisi[i].w * exp(-dot(d.xz, d.xz) * 7.) * smoothstep(.5, .06, d.y); } } return o;
}
struct Yuzey { renk: vec3f, puruz: f32, metal: f32, n: vec3f, isima: vec3f, ort: f32, ortam: f32 }
fn isikla(s: Yuzey, p: vec3f, nx: vec3f, ny: vec3f) -> vec3f {
  let v = normalize(K.goz.xyz - p); let sap = min(.5 * (dot(nx, nx) + dot(ny, ny)), .30); let a = sqrt(clamp(s.puruz * s.puruz * s.puruz * s.puruz + sap, .000004, 1.)); let f0 = mix(vec3f(.04), s.renk, s.metal); let dif = s.renk * (1. - s.metal);
  var r = s.isima * K.fener_yon.w;
  let ay = ggx(s.n, v, K.ay_yon.xyz, a, f0, dif) * K.ay_renk.rgb; if (max(ay.x, ay.y) > 1e-4) { r += ay * golge(p, s.n); }
  // ortam: gökten ve yerden gelen ışık, yansımada göğün kendisi
  let y = s.n.y * .5 + .5; r += dif * mix(K.alt.rgb, K.ust.rgb, y) * s.ort;
  let R = reflect(-v, s.n); let nv = max(dot(s.n, v), 0.); let e = vec4f(-1., -.0275, -.572, .022) * s.puruz + vec4f(1., .0425, 1.04, -.04); let a4 = min(e.x * e.x, exp2(-9.28 * nv)) * e.x + e.y;
  let F = f0 * (-1.04 * a4 + e.z) + (1.04 * a4 + e.w); let ayna = mix(gok(R), mix(K.alt.rgb, K.ust.rgb, R.y * .5 + .5), min(1., s.puruz * 1.35)); r += ayna * F * s.ort * s.ort * s.ortam * (1. - K.sis2.w * .7);
  // el feneri; burnunun dibindekini yakmasın diye yakında kısılır, göz parlağa alışmış gibi
  if (K.fener_renk.w > 0.) { let d = K.fener_yer.xyz - p; let uz2 = dot(d, d); let l = d / sqrt(uz2); let c = dot(-l, K.fener_yon.xyz); let koni = fener_koni(c); if (koni > 0.) { let g = ggx(s.n, v, l, a, f0, dif); if (max(g.x, max(g.y, g.z)) > 1e-4) { r += g * K.fener_renk.rgb * koni * mix(.34, 1., smoothstep(.3, 2.6, sqrt(uz2))) / (uz2 * .22 + 1.) * fener_golge(p, s.n); } } }
  for (var i = 0u; i < K.secim.z; i++) { let L = K.lamba[i]; let d = L.yer.xyz - p; let u = length(d); if (u > L.yer.w) { continue; } let k = 1. - pow(u / L.yer.w, 4.); r += ggx(s.n, v, d / u, max(a, .02), f0, dif) * L.renk.rgb * k * k / (u * u + .06); }
  return min(r, vec3f(12.));
}

// ---- köşe ----
struct Giris {
  @location(0) p: vec3f, @location(1) n: vec4f, @location(2) u: vec2f, @location(3) c: vec4f, @location(4) nesne: u32,
  @location(5) m0: vec4f, @location(6) m1: vec4f, @location(7) m2: vec4f, @location(8) renk: vec3f, @location(9) ilk: u32,
}
struct Ara { @builtin(position) yer: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) u: vec2f, @location(3) c: vec4f, @location(4) renk: vec3f, @location(5) @interpolate(flat) nesne: u32 }

fn salla(p0: vec3f, yerel: vec3f, kok: vec3f, uv: vec2f) -> vec3f { // rüzgâr
  if (M.tur.x != T_YAPRAK && M.tur.x != T_OT) { return p0; }
  let ot = M.tur.x == T_OT; let t = K.goz.w; let ag = max(yerel.y - select(1., .05, ot), 0.); let k = select(.006, .03, ot) * .7; let w = sin(t * 1.3 + kok.x * .21 + kok.z * .17) + .5 * sin(t * 3.1 + kok.x + yerel.y * .7);
  return p0 + vec3f(w * .5 + sin(t * 5.3 + yerel.x * 3. + kok.z) * uv.x * .35, 0., w * .35 + cos(t * 4.7 + yerel.z * 3. + kok.x) * uv.x * .35) * ag * k;
}
fn dunyaya(g: Giris) -> Ara {
  var o: Ara; let y = vec4f(g.p, 1.); var p = vec3f(dot(g.m0, y), dot(g.m1, y), dot(g.m2, y)); var n = vec3f(dot(g.m0.xyz, g.n.xyz), dot(g.m1.xyz, g.n.xyz), dot(g.m2.xyz, g.n.xyz));
  p = salla(p, g.p, vec3f(g.m0.w, g.m1.w, g.m2.w), g.u); let id = g.nesne + g.ilk; let N = nesneler[id];
  let q = vec4f(p, 1.); p = vec3f(dot(N.r0, q), dot(N.r1, q), dot(N.r2, q)); n = vec3f(dot(N.r0.xyz, n), dot(N.r1.xyz, n), dot(N.r2.xyz, n));
  if ((N.bayrak.x & 1u) != 0u) { p = vec3f(0., -1e5, 0.); }
  o.p = p; o.n = normalize(n); o.u = g.u; o.c = g.c; o.renk = g.renk; o.nesne = id; return o;
}
@vertex fn vs(g: Giris) -> Ara { var o = dunyaya(g); o.yer = K.vp * vec4f(o.p, 1.); return o; }
@vertex fn vs_golge(g: Giris) -> Ara { var o = dunyaya(g); o.yer = K.golge_vp * vec4f(o.p, 1.); return o; }
@fragment fn fs_golge(a: Ara) { if (M.a.z > 0. && textureSample(t_renk, orn, a.u).a < M.a.z) { discard; } }

// ---- yüzey ----
fn egri(n: vec3f, p: vec3f, u: vec2f, e: vec2f) -> vec3f { // yüzeydeki eğimi dünyaya çevirir
  let dp1 = dpdx(p); let dp2 = -dpdy(p); let d1 = dpdx(u); let d2 = -dpdy(u); let a = cross(dp2, n); let b = cross(n, dp1); let t = a * d1.x + b * d2.x; let bt = a * d1.y + b * d2.y; let k = max(dot(t, t), dot(bt, bt)); if (k < 1e-20) { return n; }
  let s = inverseSqrt(k); return normalize(t * s * e.x + bt * s * e.y + n * sqrt(max(.05, 1. - min(.95, dot(e, e)))));
}
fn secili(r0: vec3f, nesne: u32, n: vec3f, p: vec3f) -> vec3f { // seçilen ve üstünde durulan nesne parlar
  var r = r0; let v = normalize(K.goz.xyz - p); let k = pow(1. - max(dot(n, v), 0.), 2.);
  if (nesne != 0u && nesne == K.secim.x) { let g = mix(.10, 1., K.gok_ust.w); r = mix(r, vec3f(.10, .74, .72) * g, .05 + .26 * k) + vec3f(.0, .012, .013) * g; } else if (nesne != 0u && nesne == K.secim.y) { r = r * 1.10 + vec3f(.012, .042, .044) * (.3 + k) * mix(.12, 1., K.gok_ust.w); }
  return r;
}
struct Cikis { @location(0) renk: vec4f, @location(1) uzak: f32 }

@fragment fn fs(a: Ara, @builtin(front_facing) on: bool) -> Cikis {
  let nx = dpdx(a.n); let ny = dpdy(a.n); let uzak = length(K.goz.xyz - a.p); var s: Yuzey; var n = normalize(a.n); let tur = M.tur.x; let bay = M.tur.y; if (!on && tur != T_YAPRAK && tur != T_OT) { n = -n; }
  let uv = a.u * M.olcek.xy; let doku = textureSample(t_renk, orn, uv); let nd = textureSample(t_normal, orn, uv).xyz; var alfa = M.renk.a;
  s.renk = M.renk.rgb * a.renk; s.puruz = M.a.x; s.metal = M.a.y; s.isima = M.isima.rgb; s.ort = 1.; s.ortam = M.isima.a; s.n = n;
  if ((bay & 1u) != 0u) { s.renk *= doku.rgb; alfa *= doku.a; } if ((bay & 4u) != 0u) { s.isima *= doku.rgb; }
  let yuk = select(.5, nd.z, (bay & 2u) != 0u); let islak = K.sis2.z;
  if ((bay & 2u) != 0u) { s.n = egri(n, a.p, uv, (nd.xy * 2. - 1.) * M.a.w); }
  switch tur {
    case T_MODEL: {
      let c = a.c; let l = dot(s.renk, vec3f(.33)); let ton = M.olcek.w;
      s.renk *= mix(1., mix(.60, 1.34, c.b), ton) * mix(vec3f(1.), mix(vec3f(1.10, .97, .86), vec3f(.92, 1., 1.07), fract(c.b * 7.31)), ton * .8);
      let y = smoothstep(.50, .92, c.a * M.olcek.z * .95 + (.5 - yuk) * .55 + (1. - c.r) * .20 + l * .5); s.renk = mix(s.renk, vec3f(.036, .043, .019) * (.55 + l * 6.), y * .78);
      s.renk *= mix(.42, 1., c.r); s.puruz = clamp(s.puruz + (.5 - yuk) * M.b.x, .05, 1.); s.puruz = mix(s.puruz, s.puruz * .72, c.a * .5); s.ort = c.r;
    }
    case T_GOVDE: { s.puruz = mix(.92, .55, smoothstep(.35, .8, yuk) * islak); }
    case T_ZEMIN: {
      let q = a.p.xz; let dik = smoothstep(.75, .35, abs(n.y)); var u1 = q * .38; var u2 = vec2f(.8 * q.x + .6 * q.y, -.6 * q.x + .8 * q.y) * .1634; if (dik > .5) { u1 = vec2f(q.x + q.y, a.p.y) * 1.9; u2 = u1 * .43; }
      let duz2 = smoothstep(9., 42., uzak); let kar = mix(smoothstep(.38, .62, fbm(q * .5)) * .6, .82, duz2); let r1 = textureSample(t_renk, orn, u1).rgb; let r2 = textureSample(t_renk, orn, u2).rgb; s.renk = mix(r1, r2, kar) * mix(1., .62 + .76 * fbm(q * .11 + 3.), .55);
      let pat = a.c.g * 2.; let pt = smoothstep(.25, .75, pat + (fbm(q * 1.7) - .5) * .5); let camur = max(max(smoothstep(.50, .66, fbm(q * .8 + 9.)), dik), pt * .9);
      let top = mix(vec3f(.040, .028, .018), vec3f(.022, .015, .010), fbm(vec2f(q.x + q.y, a.p.y * 3.) * 3.)); s.renk = mix(s.renk, top, max(camur * .75, dik * .94));
      let duz = smoothstep(.955, .985, n.y) * islak; let sh = fbm(q * .62 + 9.) + (fbm(q * 2.6 + 4.) - .5) * .13 + pat * .028; let su = smoothstep(.622, .634, sh) * duz; let nem = smoothstep(.545, .628, sh) * duz;
      s.renk *= mix(1., .72, islak) * mix(1., .52, nem); s.renk = mix(s.renk, vec3f(.006, .006, .005), su * .9); s.puruz = mix(mix(.95, .62, islak), .30, nem * .8); s.puruz = mix(s.puruz, .06, su); s.ortam = .7;
      let e = (mix(textureSample(t_normal, orn, u1).xy, textureSample(t_normal, orn, u2).xy, kar) * 2. - 1.) * (1. - su * .97) * (1. - camur * .45) * (1. - dik * .35) * 1.15 * (1. - duz2 * .85); s.n = normalize(n + vec3f(e.x, 0., e.y)); s.metal = 0.; s.isima = vec3f(0.);
    }
    case T_YOL: {
      let q = a.p.xz; let y = a.u; s.renk = mix(textureSample(t_renk, orn, y * .47).rgb, textureSample(t_renk, orn, y.yx * .131 + .3).rgb, .4);
      let iz = exp(-pow((abs(abs(y.x) - 1.55) - .68) / .26, 2.)); let su = smoothstep(.50, .62, fbm(q * .35) * .72 + fbm(q * 1.7 + 3.) * .22 + iz * .115) * islak;
      let sy = y.y - 9. * floor(y.y / 9.); let cz = smoothstep(.075, .055, abs(y.x)) * smoothstep(0., .05, sy) * smoothstep(3.6, 3.5, sy) * smoothstep(.22, .5, fbm(y * vec2f(23., 7.)) + .12); s.renk = mix(s.renk, vec3f(.42, .42, .39), cz * .82);
      let ken = smoothstep(2.75, 3.35, abs(y.x) + (fbm(q * 2.3) - .5) * 1.1); s.renk = mix(s.renk, vec3f(.036, .027, .018), ken * .9) * mix(1., .42, su) * mix(1., .78, islak);
      s.puruz = mix(mix(.85, mix(.42, .06, su), islak), .8, ken * .7 * (1. - su)); s.ortam = 1.; let e = (textureSample(t_normal, orn, y * .47).xy * 2. - 1.) * mix(.55, .04, su); s.n = normalize(vec3f(e.x, 1., e.y));
    }
    case T_SU: {
      let t = K.goz.w; let u = a.u; let e = .06; let f = array<vec2f, 3>(u, u + vec2f(e, 0.), u + vec2f(0., e)); var h = vec3f(0.); for (var i = 0; i < 3; i++) { h[i] = g2(f[i] * vec2f(2.2, 1.1) - vec2f(0., t * 1.5)) * .6 + g2(f[i] * vec2f(6., 3.) - vec2f(0., t * 2.6)) * .3 + g2(f[i] * vec2f(15., 9.) - vec2f(-t * .6, t * 3.4)) * .14; }
      let uz3 = smoothstep(6., 60., uzak); s.n = normalize(vec3f(h.x - h.y, mix(.16, .9, uz3), h.x - h.z)); let kop = mix(smoothstep(.70, .92, h.x + smoothstep(1.5, 2.7, abs(u.x)) * .28), .10, uz3); s.renk = mix(vec3f(.004, .008, .010), vec3f(.20, .22, .23), kop * .55); s.puruz = mix(.07, .6, kop); s.ortam = 1.4;
    }
    default: { if ((bay & 8u) != 0u) { s.renk *= a.c.rgb; } }
  }
  if (tur == T_YAPRAK || tur == T_OT) {
    s.puruz = .95; s.metal = 0.; s.ortam = .15; s.isima = vec3f(0.); s.n = n;
    let kes = M.a.z; let w = max(fwidth(alfa), 1e-4); alfa = clamp((alfa - kes) / w + .5, 0., 1.); if (alfa < .02) { discard; }
  } else if (M.a.z > 0.) { if (alfa < M.a.z) { discard; } alfa = 1.; } else if (M.renk.a >= 1.) { alfa = 1.; }
  if (tur == T_DUZ) { return Cikis(vec4f(sisle(secili(s.renk + s.isima * K.fener_yon.w, a.nesne, n, a.p), a.p), alfa), uzak); }
  s.ort *= kisi_ort(a.p); let r = isikla(s, a.p, nx, ny); return Cikis(vec4f(sisle(secili(r, a.nesne, s.n, a.p), a.p), alfa), uzak);
}

// ---- gök ----
struct Tam { @builtin(position) yer: vec4f, @location(0) u: vec2f }
@vertex fn vs_tam(@builtin(vertex_index) i: u32) -> Tam { let u = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Tam(vec4f(u * 2. - 1., 0., 1.), u); }
@fragment fn fs_gok(a: Tam) -> Cikis {
  let q = K.ters_vp * vec4f(a.u * 2. - 1., .5, 1.); let d = normalize(q.xyz / q.w - K.goz.xyz); if (K.sis2.w > .5) { return Cikis(vec4f(K.sis.rgb, 1.), 400.); }
  return Cikis(vec4f(gok_sisli(d), 1.), 400.);
}

// ---- huzme: fenerin, lambaların ve ayın siste görünen ışığı (yarım boy) ----
@group(1) @binding(0) var uzak_doku: texture_2d<f32>;
fn yogun(p: vec3f) -> f32 { // sis: yere yakın kalın, yavaş yavaş akar
  let t = K.goz.w; let h = exp(-max(p.y - K.sis2.y, 0.) / K.sis2.x); let q = vec2f(p.x + p.y * .7, p.z - p.y * .5);
  return h * (.35 + 1.5 * smoothstep(.28, .72, g2(q * .22 + vec2f(t * .05, t * .07)) * .62 + g2(q * .81 - vec2f(t * .09, t * .04)) * .38));
}
fn faz(c: f32, g: f32) -> f32 { return .22 + .78 * (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5); }
fn lamba_sis(yer: vec3f, d: vec3f, uz: f32) -> f32 { let a = yer - K.goz.xyz; let tc = dot(a, d); let h = sqrt(max(dot(a, a) - tc * tc, .02)); return (atan((uz - tc) / h) + atan(tc / h)) / h; }
@fragment fn fs_huzme(a: Tam) -> @location(0) vec4f {
  let boy = vec2i(textureDimensions(uzak_doku)); let px = min(vec2i(a.yer.xy) * 2, boy - 1); let uz0 = textureLoad(uzak_doku, px, 0).r; let uz = min(uz0, 60.);
  let q = K.ters_vp * vec4f(a.u * 2. - 1., .5, 1.); let d = normalize(q.xyz / q.w - K.goz.xyz); let o = K.goz.xyz; let sig = K.sis.w;
  let j = fract(52.9829189 * fract(dot(floor(a.yer.xy), vec2f(.06711056, .00583715))) + fract(K.goz.w * 7.13)); var S = vec3f(0.);
  if (K.fener_renk.w > 0.) { // fenere yakın yerlerde sık, uzakta seyrek adım
    let F = K.fener_yer.xyz; let tc = dot(F - o, d); let h = max(length(o + d * tc - F), .14); let t1 = min(uz, 34.); let a0 = atan(-tc / h); let da = (atan((t1 - tc) / h) - a0) / 18.; var c = 0.;
    for (var i = 0; i < 18; i++) {
      let x = tan(a0 + (f32(i) + j) * da) * h; let p = o + d * (tc + x); let r2 = h * h + x * x; let r = sqrt(r2); let y = (p - F) / r; let k = fener_koni(dot(y, K.fener_yon.xyz)); if (k <= 0.) { continue; }
      var g = 1.; if (K.hava.w > .5) { let cc = K.fener_vp * vec4f(p, 1.); let u = cc.xyz / cc.w; let uv = u.xy * vec2f(.5, -.5) + .5; if (cc.w > .05 && all(uv > vec2f(0.)) && all(uv < vec2f(1.))) { g = textureSampleCompareLevel(fener_doku, golge_orn, uv, u.z); } }
      c += g * k * smoothstep(.4, 4.6, r) / (r2 * .22 + 1.) * r2 * yogun(p) * faz(dot(y, -d), .45) * exp(-sig * (tc + x + r) * .5);
    }
    S += K.fener_renk.rgb * c * da / h * sig * .42;
  }
  for (var i = 0u; i < min(K.secim.z, 12u); i++) { let L = K.lamba[i]; S += L.renk.rgb * lamba_sis(L.yer.xyz, d, uz) * sig * .10 * exp(-sig * distance(L.yer.xyz, o) * .6); }
  if (K.sis2.w < .5) { // ay ışığının ağaçların arasından süzülen huzmeleri
    var g = 0.; let T = min(uz, 34.); let dt = T / 12.; for (var i = 0; i < 12; i++) { let t = (f32(i) + j) * dt; let p = o + d * t; let c = K.golge_vp * vec4f(p, 1.); let uv = c.xy * vec2f(.5, -.5) + .5; var v = 1.; if (all(uv > vec2f(0.)) && all(uv < vec2f(1.))) { v = textureSampleCompareLevel(golge_doku, golge_orn, uv, c.z); } g += v * yogun(p) * exp(-sig * t); }
    S += K.ay_renk.rgb * g * dt * sig * faz(dot(d, K.ay_yon.xyz), .55) * .16;
  }
  return vec4f(min(S * K.hava.y, vec3f(20.)), uz0);
}

// ---- yağmur ----
fn r3(i: u32, k: u32) -> f32 { var h = i * 747796405u + k * 2891336453u; h = (h ^ (h >> 15u)) * 2246822519u; h = (h ^ (h >> 13u)) * 3266489917u; return f32((h ^ (h >> 16u)) >> 8u) / 16777216.; }
fn acik_hava(p: vec3f) -> bool { let c = K.cati_vp * vec4f(p, 1.); let uv = c.xy * vec2f(.5, -.5) + .5; if (any(uv < vec2f(0.)) || any(uv > vec2f(1.))) { return true; } let t = vec2i(uv * vec2f(textureDimensions(cati_doku))); return textureLoad(cati_doku, t, 0) > c.z - .002; }
fn damla_isik(p: vec3f, v: vec3f) -> vec3f { // damlaya vuran ışık: ışığa doğru bakınca parlar
  var r = (K.ust.rgb + K.sis.rgb) * 1.25 + K.ay_renk.rgb * (.10 + .5 * pow(max(dot(v, K.ay_yon.xyz), 0.), 6.));
  if (K.fener_renk.w > 0.) { let d = p - K.fener_yer.xyz; let u = length(d); let k = fener_koni(dot(d / u, K.fener_yon.xyz)); if (k > 0.) { r += K.fener_renk.rgb * k / (u * u * .22 + 1.) * (.50 + 1.4 * pow(max(-dot(v, K.fener_yon.xyz), 0.), 3.)) * fener_golge(p, vec3f(0.)); } }
  for (var i = 0u; i < min(K.secim.z, 8u); i++) { let L = K.lamba[i]; let d = distance(L.yer.xyz, p); if (d < L.yer.w) { r += L.renk.rgb * .22 / (d * d + .25); } } return r;
}
struct Damla { @builtin(position) yer: vec4f, @location(0) q: vec2f, @location(1) r: vec3f, @location(2) a: f32 }
const YOK = vec4f(2., 2., 2., 1.);
fn kose6(i: u32, y0: f32) -> vec2f { var k = array<vec2f, 6>(vec2f(-1., y0), vec2f(1., y0), vec2f(1., 1.), vec2f(-1., y0), vec2f(1., 1.), vec2f(-1., 1.)); return k[i]; }
@vertex fn vs_yagmur(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> Damla {
  var o: Damla; o.yer = YOK; let ko = kose6(vi, 0.); let w = r3(i, 3u); let kutu = vec3f(17., 13., 17.);
  let h = vec3f(.9, -10.5, .5) * (.82 + .36 * w); let g = K.goz.xyz; var p = vec3f(r3(i, 0u), r3(i, 1u), r3(i, 2u)) * kutu + h * K.goz.w; p = p - g + kutu * .5; p = g + (p - floor(p / kutu) * kutu) - kutu * .5;
  if (p.y < K.sis2.y - 3. || !acik_hava(p)) { return o; } let ca = K.vp * vec4f(p - (h - K.kam_hiz.xyz) / 48., 1.); let cb = K.vp * vec4f(p, 1.); if (ca.w < .12 || cb.w < .12) { return o; }
  let sa = ca.xy / ca.w * K.boy.xy; let sb = cb.xy / cb.w * K.boy.xy; var d = sb - sa; let l = length(d); d = select(vec2f(0., 1.), d / l, l > 1e-3); let n = vec2f(-d.y, d.x);
  let kal = .0015 * (.6 + w * .8) * K.kam_hiz.w * K.boy.y / mix(ca.w, cb.w, .5); let en = max(kal, 1.9); let inc = min(1., kal / en) * .62; var c = mix(ca, cb, ko.y); c = vec4f(c.xy + n * ko.x * en / K.boy.xy * c.w, c.zw);
  let uz = distance(p, g); let v = (p - g) / uz; o.yer = c; o.q = ko; o.r = damla_isik(p, v) * inc; o.a = 1.05 * smoothstep(8.5, 4.8, uz) * smoothstep(.5, 2.4, uz) * inc; return o;
}
@fragment fn fs_yagmur(a: Damla) -> Cikis { let x = 1. - a.q.x * a.q.x; let k = x * x * smoothstep(0., .35, a.q.y) * smoothstep(1., .6, a.q.y); return Cikis(vec4f(min(a.r, vec3f(3.)) * k * a.a, k * a.a * .10), 0.); }

// ---- parçacık: yere vuran damla (tur 0), parlayan göz ve kıvılcım (tur 1) ----
struct Parca { @location(0) p: vec3f, @location(1) boy: f32, @location(2) renk: vec3f, @location(3) tur: f32, @location(4) ek: vec4f }
struct ParcaA { @builtin(position) yer: vec4f, @location(0) q: vec2f, @location(1) r: vec3f, @location(2) @interpolate(flat) tur: f32, @location(3) @interpolate(flat) t: f32 }
@vertex fn vs_parca(@builtin(vertex_index) vi: u32, g: Parca) -> ParcaA {
  var o: ParcaA; o.yer = YOK; let ko = kose6(vi, -1.); o.q = ko; o.tur = g.tur; o.t = g.ek.x; let v = normalize(g.p - K.goz.xyz);
  if (g.tur > .5) { let c = K.vp * vec4f(g.p, 1.); if (c.w < .05) { return o; } let s = g.boy * (.35 + .65 * min(1., 6. / c.w)); o.r = g.renk; o.yer = vec4f(c.xy + ko * s * vec2f(K.boy.y / K.boy.x, 1.) * c.w, c.z * 1.02, c.w); return o; }
  if (!acik_hava(g.p + vec3f(0., .06, 0.))) { return o; } let sag = normalize(cross(v, vec3f(0., 1., 0.))); let uz = distance(g.p, K.goz.xyz); let s = g.boy * (.5 + g.ek.x * .8); o.q = vec2f(ko.x, ko.y * .5 + .5);
  o.r = damla_isik(g.p + vec3f(0., .05, 0.), v) * smoothstep(9., 4., uz) * smoothstep(.5, 2.4, uz) * g.renk; o.yer = K.vp * vec4f(g.p + sag * ko.x * s + vec3f(0., 1., 0.) * o.q.y * s * 1.5, 1.); return o;
}
@fragment fn fs_parca(a: ParcaA) -> Cikis {
  if (a.tur > .5) { let r = length(a.q); let y = atan2(a.q.y, a.q.x); let s = (exp(-r * r * 70.) * 2.2 + exp(-r * 9.) * .55 + exp(-r * 3.6) * .085 + pow(abs(cos(y * 3. + .5)), 90.) * exp(-r * 4.6) * .32) * smoothstep(1., .55, r); return Cikis(vec4f(a.r * s, 0.), 0.); }
  let t = a.t; let kol = smoothstep(.16, 0., abs(a.q.x)) * smoothstep(.95 * (1. - t) + .05, 0., a.q.y) * (1. - t); let hal = smoothstep(.14, 0., abs(length(vec2f(a.q.x, (a.q.y - .06) * 4.5)) - .25 - t * .7)) * (1. - t) * .5;
  let k = (kol + hal) * smoothstep(1., .8, t); return Cikis(vec4f(min(a.r, vec3f(3.)) * k * .42, k * .05), 0.);
}
