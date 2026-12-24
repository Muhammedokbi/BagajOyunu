// Araba boyası, krom, cam, kauçuk ve ıslak yüzey malzemeleri.
import { MeshStandardMaterial, DoubleSide } from 'three';
import { ortak, DERINLIK_GLSL } from '../efekt/ortak.js';

const GURULTU = /* glsl */ `
float k21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
vec3 k23(vec2 p){ vec3 a = fract(p.xyx*vec3(443.897,441.423,437.195)); a += dot(a,a.yzx+19.19); return fract((a.xxy+a.yzz)*a.zyx); }
float g2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(k21(i),k21(i+vec2(1,0)),f.x), mix(k21(i+vec2(0,1)),k21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return g2(p)*.5 + g2(p*2.03+7.1)*.25 + g2(p*4.1-3.7)*.125 + g2(p*8.3+1.9)*.0625; }
// Boncuk damlalar: xy eğim, z örtme
vec3 boncuk(vec2 uv, float doluluk){
  vec2 id = floor(uv), f = fract(uv) - .5; vec3 h = k23(id);
  if (h.z > doluluk) return vec3(0.);
  float r = mix(.10, .36, h.x*h.x); vec2 d = f - (h.xy-.5)*(.9-2.*r)*.9; float l = length(d);
  float m = smoothstep(r, r*.72, l); return vec3(d/r*m, m);
}`;

/**
 * Islak boya. Kapı çizgileri, çamur ve su boncukları nesne uzayında hesaplanıyor;
 * böylece doku dosyası gerekmiyor.
 */
export function boyaMalzemesi({ cizgi = true, renk = 0xaba28b } = {}) {
  const m = new MeshStandardMaterial({ color: renk, roughness: 0.36, metalness: 0.0, envMapIntensity: 1.0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uZaman = ortak.uZaman; s.uniforms.uYagmur = ortak.uYagmur;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 color; varying vec3 vYerel; varying vec3 vYerelN; varying float vIc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYerel = position; vYerelN = normal; vIc = color.r;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vYerel; varying vec3 vYerelN; varying float vIc; uniform mat3 normalMatrix; uniform float uZaman, uYagmur;
        ${GURULTU}
        float cizgiKapa(float d, float w){ return 1. - smoothstep(w*.35, w, abs(d)); }
        float dogruya(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
        float kirlilik = 0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an = abs(vYerelN);
        float cz = 0.;
        ${cizgi ? `
        if (an.x > .55) {
          vec2 q = vYerel.zy;
          float w = .0055;
          cz = max(cz, cizgiKapa(dogruya(q, vec2(.64,.30), vec2(.64,.92)), w));
          cz = max(cz, cizgiKapa(dogruya(q, vec2(-.135,.30), vec2(-.135,1.33)), w));
          cz = max(cz, cizgiKapa(dogruya(q, vec2(-.135,.30), vec2(.64,.30)), w));
          cz = max(cz, cizgiKapa(dogruya(q, vec2(-.135,.30), vec2(-.76,.30)), w));
          cz = max(cz, cizgiKapa(dogruya(q, vec2(-.94,.80), vec2(-.94,.92)), w));
          float r = length(q - vec2(-1.17,.305)); if (q.x > -.95 && q.x < -.72 && q.y > .30 && q.y < .81) cz = max(cz, cizgiKapa(r - .425, w));
        } else if (an.y > .5 && vYerel.z > .8) {
          vec2 q = vYerel.xz;
          cz = max(cz, cizgiKapa(abs(q.x) - (.655 - max(q.y-1.2,0.)*.07), .0055) * step(.86, q.y));
          cz = max(cz, cizgiKapa(q.y - .862, .006) * step(abs(q.x), .66));
        }` : ''}
        diffuseColor.rgb *= 1. - cz*.93;
        // çamur: eteklerde yoğun, tekerlek arkasında sıçrama
        vec2 yuz = an.x > .55 ? vYerel.zy : (an.z > .6 ? vYerel.xy : vYerel.xz);
        float cam = fbm(yuz*vec2(9.,14.)) + .45*fbm(yuz*42.);
        kirlilik = smoothstep(.86, .16, vYerel.y + (cam-.6)*.42);
        kirlilik = max(kirlilik, .55*smoothstep(.62,.9,cam)*smoothstep(.95,.5,vYerel.y));
        float akinti = fbm(vec2(yuz.x*38., yuz.y*2.2 + 3.));
        kirlilik *= mix(1., .45 + akinti, .5);
        kirlilik = clamp(kirlilik, 0., .92) * step(an.y, .985);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.062,.045,.030), kirlilik);
        diffuseColor.rgb *= .9 + .16*fbm(yuz*3.1);
        // kabuğun iç yüzü: koyu döşeme, kuru
        float icte = smoothstep(.35, .65, vIc);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.030,.024,.020)*(.7+.6*fbm(yuz*60.)), icte);
        kirlilik *= 1. - icte;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(roughnessFactor, .82, kirlilik) + .06*fbm(yuz*26.), .9, icte);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 t1 = an.x > .55 ? vec3(0,0,1) : vec3(1,0,0);
          vec3 t2 = an.y > .55 ? vec3(0,0,1) : vec3(0,1,0);
          float us = an.y > .55 ? 1. : .72;
          vec3 b = boncuk(yuz*vec2(78.,78.), .62*us*uYagmur) + .8*boncuk(yuz*vec2(150.)+3.7, .55*us*uYagmur);
          // eğik yüzeyde aşağı süzülen damlalar
          vec2 ay = vec2(yuz.x*46., yuz.y*13.); float kol = k21(vec2(floor(ay.x), 3.)); ay.y += uZaman*(.35+kol*1.4) + kol*17.;
          if (an.y < .8) { vec3 a = boncuk(ay, .16*uYagmur); b += vec3(a.xy*vec2(1.,.4), a.z); }
          float uzak = smoothstep(9., 2.5, length(vViewPosition)) * (1. - icte);
          normal = normalize(normal + normalMatrix*(t1*b.x + t2*b.y)*.62*uzak);
          roughnessFactor = mix(roughnessFactor, .07, clamp(b.z,0.,1.)*uzak*.85);
        }`);
  };
  m.customProgramCacheKey = () => 'boya' + cizgi;
  return m;
}

/**
 * Sürülen arabanın tek malzemesi. Renk, pürüz ve metallik köşelerden okunur; boyalı köşeler malzemenin rengini alır,
 * böylece aynı model başka renge boyanabilir. Dış parçalarda çamur ve su boncukları nesne uzayında hesaplanır.
 */
export function modelMalzemesi({ renk = 0x3b3e44 } = {}) {
  const m = new MeshStandardMaterial({ color: renk, roughness: 0.3, metalness: 0.0, envMapIntensity: 1.35 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uZaman = ortak.uZaman; s.uniforms.uYagmur = ortak.uYagmur;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRenk, aYuzey; varying vec3 vYerel; varying vec3 vYerelN; varying vec4 vRenk; varying vec3 vYuzey;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYerel = position; vYerelN = normal; vRenk = aRenk; vYuzey = aYuzey.xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vYerel; varying vec3 vYerelN; varying vec4 vRenk; varying vec3 vYuzey; uniform mat3 normalMatrix; uniform float uZaman, uYagmur;
        ${GURULTU}
        float kirlilik = 0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an = abs(vYerelN); float disari = step(.5, vYuzey.z);
        diffuseColor.rgb = mix(vRenk.rgb*vRenk.rgb, diffuseColor.rgb, vRenk.a);
        // çamur: eteklerde yoğun, tekerlek arkasında sıçrama
        vec2 yuz = an.x > .55 ? vYerel.zy : (an.z > .6 ? vYerel.xy : vYerel.xz);
        float cam = fbm(yuz*vec2(9.,14.)) + .45*fbm(yuz*42.);
        kirlilik = smoothstep(.70, .10, vYerel.y + (cam-.6)*.42);
        kirlilik = max(kirlilik, .4*smoothstep(.66,.92,cam)*smoothstep(.85,.45,vYerel.y));
        float akinti = fbm(vec2(yuz.x*38., yuz.y*2.2 + 3.));
        kirlilik *= mix(1., .45 + akinti, .5);
        kirlilik = clamp(kirlilik, 0., .7) * step(an.y, .985) * disari * mix(.55, 1., vRenk.a);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.036,.028,.020), kirlilik);
        diffuseColor.rgb *= .92 + .14*fbm(yuz*3.1);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(vYuzey.x, .82, kirlilik) * mix(.94 + .12*fbm(yuz*70.), .96 + .1*fbm(yuz*26.), disari);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vYuzey.y * (1. - kirlilik);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (disari > .5) {
          vec3 t1 = an.x > .55 ? vec3(0,0,1) : vec3(1,0,0);
          vec3 t2 = an.y > .55 ? vec3(0,0,1) : vec3(0,1,0);
          float us = an.y > .55 ? 1. : .72;
          vec3 b = boncuk(yuz*vec2(78.,78.), .62*us*uYagmur) + .8*boncuk(yuz*vec2(150.)+3.7, .55*us*uYagmur);
          // eğik yüzeyde aşağı süzülen damlalar
          vec2 ay = vec2(yuz.x*46., yuz.y*13.); float kol = k21(vec2(floor(ay.x), 3.)); ay.y += uZaman*(.35+kol*1.4) + kol*17.;
          if (an.y < .8) { vec3 a = boncuk(ay, .16*uYagmur); b += vec3(a.xy*vec2(1.,.4), a.z); }
          float uzak = smoothstep(9., 2.5, length(vViewPosition));
          normal = normalize(normal + normalMatrix*(t1*b.x + t2*b.y)*.62*uzak);
          roughnessFactor = mix(roughnessFactor, .07, clamp(b.z,0.,1.)*uzak*.85);
        }`)
      // stop lambasının nokta ışığı kendi gövdesinde kırmızı bir leke gibi parlamasın
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 p = reflectedLight.directSpecular; reflectedLight.directSpecular *= mix(1., .1, smoothstep(2.5, 5., p.r/(p.g + 1e-4))); }`);
  };
  m.customProgramCacheKey = () => 'devriye';
  return m;
}

export const kromMalzemesi = () => new MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.2, metalness: 1.0, envMapIntensity: 1.6 });
export const lastikMalzemesi = () => new MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.62, metalness: 0 });
export const siyahMalzeme = (r = 0.55, c = 0x0a0a0b) => new MeshStandardMaterial({ color: c, roughness: r, metalness: 0.1 });

/** Dışarıdan bakılan cam: koyu, parlak, üzerinde damla */
export function camMalzemesi() {
  const m = new MeshStandardMaterial({ color: 0x05070a, roughness: 0.11, metalness: 0.0, transparent: true, opacity: 0.34, depthTest: false, depthWrite: false, side: DoubleSide, envMapIntensity: 2.2 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tDerinlik = ortak.tDerinlik; s.uniforms.uYagmur = ortak.uYagmur; s.uniforms.uZaman = ortak.uZaman;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vYerel;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYerel = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vYerel; uniform mat3 normalMatrix; uniform float uYagmur, uZaman; ${GURULTU} ${DERINLIK_GLSL} float damlaM = 0.;`)
      .replace('void main() {', 'void main() {\n derinlikSina();')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 q = vec2(vYerel.x + vYerel.z, vYerel.y);
          vec3 b = boncuk(q*70., .7*uYagmur) + boncuk(q*135.+5.1, .7*uYagmur);
          vec2 ay = vec2(q.x*38., q.y*11.); float kol = k21(vec2(floor(ay.x), 8.)); ay.y += uZaman*(.2+kol*1.1)+kol*13.;
          vec3 a = boncuk(ay, .24*uYagmur); b += a; b *= smoothstep(6.5, 1.8, length(vViewPosition)); damlaM = clamp(b.z, 0., 1.);
          normal = normalize(normal + normalMatrix*vec3(b.x*.5, b.y, b.x*.5)*.7); }`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(.55)); gl_FragColor.a = clamp(diffuseColor.a + damlaM*.25 + dot(gl_FragColor.rgb, vec3(.33))*.9, 0., 1.);');
  };
  return m;
}
export { GURULTU };
