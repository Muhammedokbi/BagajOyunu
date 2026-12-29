// Islak asfalt (düzlemsel yansımalı) ve orman zemini malzemeleri.
import { MeshStandardMaterial, Matrix4 } from 'three';
import { ortak } from '../efekt/ortak.js';
import { GURULTU } from './malzeme.js';

export const yansimaUniform = { tYansima: { value: null }, uYansimaMat: { value: new Matrix4() }, uYansimaGuc: { value: 1 } };

export function asfaltMalzemesi(doku) {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, yansimaUniform, { uZaman: ortak.uZaman, uYagmur: ortak.uYagmur, tRenk: { value: doku.renk }, tNormal: { value: doku.normal } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vYol; varying vec3 vDunya; varying vec4 vYans; uniform mat4 uYansimaMat;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vYol = uv; vec4 dp = modelMatrix*vec4(transformed,1.); vDunya = dp.xyz; vYans = uYansimaMat*dp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vYol; varying vec3 vDunya; varying vec4 vYans; uniform mat3 normalMatrix;
      uniform sampler2D tRenk, tNormal, tYansima; uniform float uZaman, uYagmur, uYansimaGuc; ${GURULTU}
      vec2 halka(vec2 p, float hiz, float faz){ vec2 i=floor(p), f=fract(p)-.5; vec3 h=k23(i+faz); float t=fract(uZaman*hiz + h.z*7.); vec2 d=f-(h.xy-.5)*.5; float l=length(d);
        float r=t*.42; float e=(l-r)*26.; return d/(l+1e-4)*sin(e)*exp(-e*e*.35)*(1.-t)*smoothstep(.5,.4,l); }
      float su = 0., cizgiB = 0.; vec3 nY = vec3(0.,1.,0.);`)
      .replace('#include <map_fragment>', `
        vec2 q = vDunya.xz; float uz = length(vViewPosition);
        vec3 asf = texture2D(tRenk, vYol*.47).rgb; vec3 asf2 = texture2D(tRenk, vYol.yx*.131+.3).rgb; asf = mix(asf, asf2, .4);
        float ge = fbm(q*.35), kucuk = fbm(q*1.7+3.);
        float iz = exp(-pow((abs(abs(vYol.x)-1.55)-.68)/.26, 2.)); // teker izleri
        su = smoothstep(.50,.62, ge*.72 + kucuk*.22 + iz*.115 + smoothstep(2.4,3.2,abs(vYol.x))*.08);
        // aşınmış orta çizgi
        float kes = smoothstep(.0,.05,mod(vYol.y,9.)) * smoothstep(3.6,3.5,mod(vYol.y,9.));
        cizgiB = smoothstep(.075,.055,abs(vYol.x)) * kes * smoothstep(.22,.5, fbm(vYol*vec2(23.,7.))+.12);
        asf = mix(asf, vec3(.42,.42,.39), cizgiB*.82);
        // kenarda çamur ve yaprak
        float ken = smoothstep(2.75,3.35, abs(vYol.x) + (fbm(q*2.3)-.5)*1.1); asf = mix(asf, vec3(.036,.027,.018), ken*.9);
        diffuseColor.rgb = asf * mix(1., .42, su*uYagmur) * mix(1., .72, uYagmur);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(.80, mix(.40, .055, su), uYagmur); roughnessFactor = mix(roughnessFactor, .8, ken*.7*(1.-su));`)
      .replace('#include <normal_fragment_maps>', `
        { vec3 a = texture2D(tNormal, vYol*.47).xyz*2.-1.; vec2 e = a.xy*mix(1., .06, su*uYagmur)*smoothstep(26., 4., uz);
          float yk = smoothstep(17., 3., uz)*uYagmur;
          if (yk > .01) { vec2 r = halka(q*3.1, .9, 0.) + halka(q*4.3+.37, 1.15, 5.) + halka(q*2.2+.71, .7, 11.); e += r*yk*mix(.05,.30,su); }
          nY = normalize(vec3(e.x*.55, 1., e.y*.55)); normal = normalize(normalMatrix*nY); }`)
      .replace('#include <opaque_fragment>', `
        { // düzlemsel yansıma: birikintide ayna, ıslak asfaltta dikey uzayan leke
          vec3 V = normalize(cameraPosition - vDunya); float f = .02 + .98*pow(1.-max(dot(nY,V),0.), 5.);
          vec2 u = vYans.xy/vYans.w + nY.xz*vec2(.09,.16); vec3 y = vec3(0.); float yay = mix(.052, .006, su), top = 0.; float jt = k21(gl_FragCoord.xy + fract(uZaman)*61.) - .5;
          for (int i=-3;i<=3;i++){ float o = (float(i)+jt)/3.; float w = exp(-o*o*1.7); y += texture2D(tYansima, u + vec2((jt*.5)*yay*.35, o*yay)).rgb*w; top += w; }
          y = min(y/top, vec3(5.)); outgoingLight += y * f * mix(.62, 1., su) * uYagmur * uYansimaGuc * (1.-ken*.6); }
        #include <opaque_fragment>`);
  };
  return m;
}

/** Orman birikintisi: yağmur halkaları, yüzen yapraklar, suya vuran gövdeler */
const BIRIKINTI = /* glsl */ `
      vec2 halkaS(vec2 p, float hiz, float faz){ vec2 i=floor(p), f=fract(p)-.5; vec3 h=k23(i+faz); float t=fract(uZaman*hiz + h.z*7.); vec2 d=f-(h.xy-.5)*.5; float l=length(d), e=(l-t*.42)*26.; return d/(l+1e-4)*sin(e)*exp(-e*e*.35)*(1.-t)*smoothstep(.5,.4,l); }
      float yaprakS(vec2 p, out vec3 r){ vec2 i=floor(p), f=fract(p)-.5; vec3 h=k23(i+31.); r=mix(vec3(.15,.075,.022),vec3(.07,.052,.02),fract(h.z*9.)); if(h.z>.34) return 0.; vec2 d=f-(h.xy-.5)*.42; float a=h.x*17., c=cos(a), s=sin(a); d=mat2(c,-s,s,c)*d; return smoothstep(.235,.20,length(d*vec2(1.,2.5+h.y)))*(.72+.28*smoothstep(.0,.03,abs(d.y))); }
      // suya vuran orman: yansıma ışını boyunca gövdeler ve üstlerinde dallar; 1 açık gök, 0 ağaç
      float agacS(vec2 o, vec3 R){ float L=length(R.xz)+1e-4, egim=R.y/L, a=1.; vec2 y=R.xz/L, n=vec2(-y.y,y.x); for(int i=0;i<6;i++){ vec2 p=o+y*(2.6+float(i)*3.1), c=floor(p/3.1); vec3 h=k23(c+77.); vec2 k=(c+.5+(h.xy-.5)*.75)*3.1-o; float t=dot(k,y); if(t<1.) continue; float s=abs(dot(k,n)), z=egim*t, b=9.+h.z*9., w=.11+h.x*.13; float g=smoothstep(w+.05,w,s)*step(z,b), d=max(0.,b-z)*.15*step(2.4,z); g=max(g, smoothstep(d,d*.55,s+(k21(floor(vec2(s*5.,z*3.4))+c)-.5)*d*.7)*step(.01,d)*.86); a=min(a,1.-g*mix(1.,.45,float(i)/6.)); } return a; }`;

export function zeminMalzemesi(doku, { olcek = 0.38, camurlu = null, patika = false } = {}) {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uYagmur: ortak.uYagmur, uZaman: ortak.uZaman, tRenk: { value: doku.renk }, tNormal: { value: doku.normal } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vDunya; varying vec3 vDN; ${patika ? 'attribute float patika; varying float vPat;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n ${patika ? 'vPat = patika;' : ''} vDunya = (modelMatrix*vec4(transformed,1.)).xyz; vDN = normalize(mat3(modelMatrix)*normal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vDunya; varying vec3 vDN; ${patika ? 'varying float vPat;' : ''} uniform sampler2D tRenk, tNormal; uniform float uYagmur, uZaman; uniform mat3 normalMatrix; ${GURULTU} ${BIRIKINTI} float su2 = 0., camur = 0., islakS = 0., derinS = 0., yapS = 0., kazik = 0.; vec3 nSu = vec3(0.,1.,0.);`)
      .replace('#include <map_fragment>', `
        vec2 q = vDunya.xz; float dik = smoothstep(.75,.35,abs(vDN.y));
        vec2 u1 = q*${olcek.toFixed(3)}, u2 = mat2(.8,-.6,.6,.8)*q*${(olcek * 0.43).toFixed(3)};
        if (dik > .5) { u1 = vec2(q.x+q.y, vDunya.y)*1.9; u2 = u1*.43; }
        float kar = smoothstep(.38,.62,fbm(q*.5));
        vec3 a = texture2D(tRenk,u1).rgb, b = texture2D(tRenk,u2).rgb; diffuseColor.rgb = mix(a,b,kar*.6);
        camur = smoothstep(.50,.66, fbm(q*.8+9.)) ; camur = max(camur, dik);${patika ? ' float pt = smoothstep(.25,.75, vPat + (fbm(q*1.7)-.5)*.5); camur = max(camur, pt*.9);' : ''}${camurlu ? ` camur = max(camur, smoothstep(2.9,1.5, length(q-vec2(${camurlu[0].toFixed(2)},${camurlu[1].toFixed(2)})) + (fbm(q*2.)-.5)*1.4)); kazik = max(smoothstep(2.5,1.4, length(q-vec2(${camurlu[0].toFixed(2)},${camurlu[1].toFixed(2)})) + (fbm(q*2.)-.5)), dik);` : ''}
        vec3 top = mix(vec3(.040,.028,.018), vec3(.022,.015,.010), fbm(vec2(q.x+q.y,vDunya.y*3.)*3.));
        diffuseColor.rgb = mix(diffuseColor.rgb, top, max(max(camur*.75, dik*.94), kazik*.95));${camurlu ? ' { /* yeni kazılmış toprak: topak topak, mat */ vec2 kq = dik > .5 ? vec2(q.x+q.y, vDunya.y) : q; float tp = fbm(kq*9.), ts = fbm(kq*31.+3.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.052,.034,.020)*(.35+1.1*tp)*(.7+.6*ts), kazik*.8); }' : ''}
        float duzS = smoothstep(.955,.985,vDN.y)*uYagmur, suH = fbm(q*.62+9.) + (fbm(q*2.6+4.)-.5)*.13${patika ? ' + vPat*.028' : ''};
        islakS = smoothstep(.545,.628,suH)*duzS; su2 = smoothstep(.622,.634,suH)*duzS; derinS = smoothstep(.628,.735,suH);
        diffuseColor.rgb *= mix(1., .62, uYagmur); diffuseColor.rgb *= mix(1., .52, islakS);
        if (su2 > .003) { vec3 yR; float uzS = length(vViewPosition); yapS = yaprakS(q*5.2, yR)*smoothstep(.02,.35,derinS)*smoothstep(15.,8.,uzS); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb*.62, vec3(.0052,.0050,.0042), derinS*.93), su2); diffuseColor.rgb = mix(diffuseColor.rgb, yR*.36, yapS*su2);
          float yk = smoothstep(16.,3.,uzS); vec2 r = vec2(fbm(q*1.9+uZaman*.21)-.5, fbm(q*1.9-uZaman*.18+7.)-.5)*.022; if (yk > .01) r += (halkaS(q*3.0,.85,0.) + halkaS(q*4.6+.37,1.1,5.) + halkaS(q*2.1+.71,.65,11.))*yk*.13; nSu = normalize(vec3(r.x*(1.-yapS), 1., r.y*(1.-yapS))); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.92,.55,uYagmur); roughnessFactor = mix(roughnessFactor, .42, camur*.6*uYagmur); roughnessFactor = mix(roughnessFactor, .30, islakS*.8); roughnessFactor = mix(roughnessFactor, .88, kazik); roughnessFactor = mix(roughnessFactor, mix(.075,.5,yapS), su2);')
      .replace('#include <normal_fragment_maps>', `{ vec3 a = texture2D(tNormal,u1).xyz*2.-1., b = texture2D(tNormal,u2).xyz*2.-1.; vec2 e = mix(a.xy,b.xy,kar*.6)*(1.-su2*.96)*(1.-camur*.45)*(1.-dik*.35);${camurlu ? ' if (kazik > .01) { vec2 kq = dik > .5 ? vec2(q.x+q.y, vDunya.y) : q; e = mix(e, vec2(fbm(kq*13.)-fbm(kq*13.+vec2(.35,0.)), fbm(kq*13.)-fbm(kq*13.+vec2(0.,.35)))*2.6 + vec2(fbm(kq*41.)-.5, fbm(kq*41.+7.)-.5)*.7, kazik); }' : ''}
          vec3 t = dik > .5 ? normalize(cross(vDN, vec3(0,1,0))) : vec3(1,0,0); vec3 bt = normalize(cross(t, vDN)); if (dik <= .5) bt = vec3(0,0,1);
          normal = normalize(normalMatrix*normalize(mix(vDN + (t*e.x + bt*e.y)*1.15, nSu, su2))); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (su2 > .003) { vec3 V = normalize(cameraPosition-vDunya); float uzS = length(vViewPosition), g = uzS < 30. ? mix(.5, agacS(vDunya.xz, reflect(-V, nSu)), smoothstep(30.,13.,uzS)) : .5; reflectedLight.indirectSpecular *= mix(1., mix(.10, 1.9, g)*(1.-yapS*.8), su2); }`);
  };
  m.customProgramCacheKey = () => 'zemin' + olcek + (camurlu || '') + patika;
  return m;
}
