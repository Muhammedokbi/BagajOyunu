// Son geçiş: parlamalar (küçültüp yayma), pozlama, film eğrisi, gren.
struct Ayar { a: vec4f, b: vec4f } // a: 1/en, 1/boy, parlama, pozlama; b: vinyet, gren, zaman, bayrak (1: ilk küçültme)
@group(0) @binding(0) var<uniform> A: Ayar;
@group(0) @binding(1) var t: texture_2d<f32>;
@group(0) @binding(2) var o: sampler;
@group(0) @binding(3) var t2: texture_2d<f32>;
struct Tam { @builtin(position) yer: vec4f, @location(0) u: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Tam { let u = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Tam(vec4f(u * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), u); }
fn al(u: vec2f) -> vec3f { return min(textureSampleLevel(t, o, u, 0.).rgb, vec3f(40.)); }
@fragment fn fs_kucult(a: Tam) -> @location(0) vec4f {
  let p = A.a.xy; var r = al(a.u) * 4.; r += al(a.u + p * vec2f(-1., -1.)) + al(a.u + p * vec2f(1., -1.)) + al(a.u + p * vec2f(-1., 1.)) + al(a.u + p * vec2f(1., 1.)); r /= 8.;
  if (A.b.w > .5) { let l = max(r.r, max(r.g, r.b)); r *= smoothstep(.55, 1.6, l); } return vec4f(r, 1.);
}
@fragment fn fs_yay(a: Tam) -> @location(0) vec4f {
  let p = A.a.xy; var r = al(a.u) * 4.; r += (al(a.u + p * vec2f(-1., 0.)) + al(a.u + p * vec2f(1., 0.)) + al(a.u + p * vec2f(0., -1.)) + al(a.u + p * vec2f(0., 1.))) * 2.; r += al(a.u + p * vec2f(-1., -1.)) + al(a.u + p * vec2f(1., -1.)) + al(a.u + p * vec2f(-1., 1.)) + al(a.u + p * vec2f(1., 1.)); return vec4f(r / 16., 1.);
}
fn egri(x: vec3f) -> vec3f { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), vec3f(0.), vec3f(1.)); }
fn rast(p: vec2f) -> f32 { var q = fract(p * vec2f(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
@fragment fn fs_son(a: Tam) -> @location(0) vec4f {
  var r = textureSampleLevel(t, o, a.u, 0.).rgb + textureSampleLevel(t2, o, a.u, 0.).rgb * A.a.z; r = egri(r * A.a.w);
  let q = a.u - .5; r *= 1. - dot(q, q) * A.b.x; r = select(r * 12.92, 1.055 * pow(r, vec3f(1. / 2.4)) - .055, r > vec3f(.0031308));
  r += (rast(a.yer.xy + fract(A.b.z) * 61.) - .5) * A.b.y; return vec4f(clamp(r, vec3f(0.), vec3f(1.)), 1.);
}
// Yarım boy huzmeyi yumuşatır: 4x4 komşu, yalnız aynı uzaklıktakiler (a: uzaklık)
@fragment fn fs_huzme_yay(a: Tam) -> @location(0) vec4f {
  let b = vec2i(textureDimensions(t)); let p = vec2i(a.yer.xy); let z = textureLoad(t, min(p, b - 1), 0).a; var r = vec3f(0.); var w = 0.;
  for (var y = -2; y < 2; y++) { for (var x = -2; x < 2; x++) { let q = textureLoad(t, clamp(p + vec2i(x, y), vec2i(0), b - 1), 0); let k = exp(-abs(q.a - z) / (z * .06 + .12)) + 1e-4; r += q.rgb * k; w += k; } } return vec4f(r / w, z);
}
// ve tam boy resme ekler: kenarlarda en yakın uzaklıktaki komşuya yaslanır (t2: tam boy uzaklık)
@fragment fn fs_huzme_ekle(a: Tam) -> @location(0) vec4f {
  let b = vec2i(textureDimensions(t)); let f = a.yer.xy * .5 - .5; let i = vec2i(floor(f)); let u = f - floor(f); let z = textureLoad(t2, vec2i(a.yer.xy), 0).r; var r = vec3f(0.); var w = 0.;
  for (var n = 0; n < 4; n++) { let o = vec2i(n & 1, n >> 1u); let q = textureLoad(t, clamp(i + o, vec2i(0), b - 1), 0); let k = (select(1. - u.x, u.x, o.x == 1) * select(1. - u.y, u.y, o.y == 1) + .002) * (exp(-abs(q.a - z) / (z * .05 + .08)) + 1e-4); r += q.rgb * k; w += k; } return vec4f(r / w, 0.);
}
