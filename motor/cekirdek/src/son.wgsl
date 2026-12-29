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
