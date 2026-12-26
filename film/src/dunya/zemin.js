// Asfalt (düzlemsel yansımalı, su birikintili) ve orman zemini.
import { BufferGeometry, BufferAttribute, Mesh, InstancedMesh, Quaternion, Euler, Vector3, MeshStandardMaterial, Group, Matrix4, Vector2, Vector4, CanvasTexture, PlaneGeometry, BoxGeometry, CylinderGeometry, SRGBColorSpace, DoubleSide } from 'three';
import { YOL, SAHNE, dunyaya, yukseklik, zeminY } from './yol.js';
import { dokuPisir, ZEMIN_GLSL, ASFALT_GLSL } from '../yardimci/pisir.js';
import { ortak, KATMAN } from '../efekt/ortak.js';
import { rastgele, clamp, smoothstep, fbm2 } from '../yardimci/matematik.js';
import { GURULTU } from './malzeme.js';

export const yansimaUniform = {
  tYansima: { value: null }, uYansimaMat: { value: new Matrix4() }, uYansimaGuc: { value: 1 },
};

/** (s,d) ızgarasından şerit ağ */
function serit(sBas, sSon, sAdim, dler, atla = null) {
  const ns = Math.round((sSon - sBas) / sAdim) + 1, nd = dler.length;
  const P = new Float32Array(ns * nd * 3), U = new Float32Array(ns * nd * 2), I = [], g = {};
  for (let i = 0; i < ns; i++) for (let j = 0; j < nd; j++) {
    const s = sBas + i * sAdim, d = dler[j], k = i * nd + j;
    dunyaya(s, d, g);
    P[k * 3] = g.x; P[k * 3 + 1] = yukseklik(s, d); P[k * 3 + 2] = g.z;
    U[k * 2] = d; U[k * 2 + 1] = s;
    if (i < ns - 1 && j < nd - 1) {
      if (atla && atla(s + sAdim / 2, (d + dler[j + 1]) / 2)) continue;
      I.push(k, k + 1, k + nd, k + 1, k + nd + 1, k + nd);
    }
  }
  const b = new BufferGeometry();
  b.setAttribute('position', new BufferAttribute(P, 3)); b.setAttribute('uv', new BufferAttribute(U, 2)); b.setIndex(I);
  b.computeVertexNormals(); return b;
}

function asfaltMalzemesi(doku) {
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

export function zeminMalzemesi(doku, { olcek = 0.38, camurlu = null } = {}) {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uYagmur: ortak.uYagmur, tRenk: { value: doku.renk }, tNormal: { value: doku.normal } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDunya; varying vec3 vDN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vDunya = (modelMatrix*vec4(transformed,1.)).xyz; vDN = normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vDunya; varying vec3 vDN; uniform sampler2D tRenk, tNormal; uniform float uYagmur; uniform mat3 normalMatrix; ${GURULTU} float su2 = 0.; float camur = 0.;`)
      .replace('#include <map_fragment>', `
        vec2 q = vDunya.xz; float dik = smoothstep(.75,.35,abs(vDN.y));
        vec2 u1 = q*${olcek.toFixed(3)}, u2 = mat2(.8,-.6,.6,.8)*q*${(olcek * 0.43).toFixed(3)};
        if (dik > .5) { u1 = vec2(q.x+q.y, vDunya.y)*1.9; u2 = u1*.43; }
        float kar = smoothstep(.38,.62,fbm(q*.5));
        vec3 a = texture2D(tRenk,u1).rgb, b = texture2D(tRenk,u2).rgb; diffuseColor.rgb = mix(a,b,kar*.6);
        camur = smoothstep(.50,.66, fbm(q*.8+9.)) ; camur = max(camur, dik);${camurlu ? ` camur = max(camur, smoothstep(2.9,1.5, length(q-vec2(${camurlu[0].toFixed(2)},${camurlu[1].toFixed(2)})) + (fbm(q*2.)-.5)*1.4));` : ''}
        vec3 top = mix(vec3(.040,.028,.018), vec3(.022,.015,.010), fbm(vec2(q.x+q.y,vDunya.y*3.)*3.));
        diffuseColor.rgb = mix(diffuseColor.rgb, top, max(camur*.75, dik*.94));
        su2 = smoothstep(.62,.72,fbm(q*.8+9.)) * smoothstep(.9,.97,vDN.y);
        diffuseColor.rgb *= mix(1., .62, uYagmur); diffuseColor.rgb *= mix(1., .4, su2);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.92,.55,uYagmur), .10, su2*uYagmur); roughnessFactor = mix(roughnessFactor, .42, camur*.6*(1.-su2)*uYagmur);')
      .replace('#include <normal_fragment_maps>', `{ vec3 a = texture2D(tNormal,u1).xyz*2.-1., b = texture2D(tNormal,u2).xyz*2.-1.; vec2 e = mix(a.xy,b.xy,kar*.6)*(1.-su2*.96)*(1.-camur*.45)*(1.-dik*.35);
          vec3 t = dik > .5 ? normalize(cross(vDN, vec3(0,1,0))) : vec3(1,0,0); vec3 bt = normalize(cross(t, vDN)); if (dik <= .5) bt = vec3(0,0,1);
          normal = normalize(normalMatrix*normalize(vDN + (t*e.x + bt*e.y)*1.15)); }`);
  };
  m.customProgramCacheKey = () => 'zemin' + olcek + (camurlu || '');
  return m;
}

export function zeminKur(renderer) {
  const kok = new Group();
  const zemin = dokuPisir(renderer, 1024, ZEMIN_GLSL, { guc: 3.2 }), asfalt = dokuPisir(renderer, 1024, ASFALT_GLSL, { guc: 1.6 });
  const zm = zeminMalzemesi(zemin), am = asfaltMalzemesi(asfalt);

  const yolD = []; for (let d = -3.35; d <= 3.36; d += 0.67) yolD.push(d);
  const yol = new Mesh(serit(YOL.bas, YOL.son, 1, yolD), am);
  yol.receiveShadow = true; yol.frustumCulled = false; kok.add(yol);

  const yan = [3.3, 3.7, 4.1, 4.55, 5, 5.45, 5.9, 6.5, 7.3, 8.4, 10, 12, 14.5, 17.5, 21, 25, 30, 36, 43, 52, 63, 76];
  const H = { s0: -44, s1: 34, d1: 60 };
  for (const y of [1, -1]) {
    const dler = yan.map((d) => d * y); if (y < 0) dler.reverse();
    for (let s = YOL.bas; s < YOL.son - 1; s += 54) { // parça parça; görünmeyen elenir
      const atla = y > 0 ? (ss, dd) => ss > H.s0 && ss < H.s1 && dd < H.d1 + 3 : null;
      const e = Math.min(s + 54, YOL.son), g = serit(s, e, 2, dler, atla);
      if (!g.index.count) continue;
      const me = new Mesh(g, zm); me.receiveShadow = true; kok.add(me);
    }
  }
  // hikâye alanı: sık ağ
  const sik = []; for (let d = 3.3; d < 6.6; d += 0.3) sik.push(d); for (let d = 6.6; d <= 63.1; d += 0.45) sik.push(d);
  const c = SAHNE.cukur, delik = (s, d) => Math.hypot(-d - c.x, s - c.z) < 3.2;
  for (let s = H.s0; s < H.s1; s += 19.5) {
    const me = new Mesh(serit(s, s + 19.5, 0.5, sik, delik), zm); me.receiveShadow = true; kok.add(me);
  }

  // yol kenarı dikmeleri: farla parlayan reflektörler
  const dik = new MeshStandardMaterial({ color: 0x6d6b65, roughness: 0.6 }), siyah = new MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.6 });
  const ref = new MeshStandardMaterial({ color: 0xff5a30, roughness: 0.2, metalness: 0.2, emissive: 0x000000 });
  const govde = new BoxGeometry(0.11, 1.05, 0.05), band = new BoxGeometry(0.114, 0.2, 0.054), goz = new PlaneGeometry(0.055, 0.13);
  const r = rastgele(5), p = {}, yer = [];
  for (let s = YOL.bas + 14; s < YOL.son - 20; s += 26) for (const y of [1, -1]) {
    if (r() < 0.16 || Math.abs(s) < 16) continue;
    const d = y * 3.92; dunyaya(s, d, p); yer.push(new Matrix4().compose(new Vector3(p.x, yukseklik(s, d) + 0.47, p.z), new Quaternion().setFromEuler(new Euler((r() - 0.5) * 0.12, p.a, (r() - 0.5) * 0.16)), new Vector3(1, 1, 1)));
  }
  band.translate(0, 0.33, 0); goz.rotateY(Math.PI); goz.translate(0, 0.33, -0.029);
  for (const [g, m] of [[govde, dik], [band, siyah], [goz, ref]]) { const im = new InstancedMesh(g, m, yer.length); yer.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = m === dik; im.frustumCulled = false; im.layers.enable(KATMAN.YANSIMA); kok.add(im); }

  // "Karaçam 13" levhası
  const tuval = document.createElement('canvas'); tuval.width = 1024; tuval.height = 384; const t = tuval.getContext('2d');
  t.fillStyle = '#103a7c'; t.fillRect(0, 0, 1024, 384); t.strokeStyle = '#d9dcdc'; t.lineWidth = 14; t.beginPath(); t.roundRect(20, 20, 984, 344, 34); t.stroke();
  t.fillStyle = '#dcdfdf'; t.font = '700 190px "Barlow Condensed",sans-serif'; t.textBaseline = 'middle'; t.textAlign = 'left'; t.fillText('Karaçam', 76, 204); t.textAlign = 'right'; t.fillText('13', 946, 204);
  for (let i = 0; i < 900; i++) { const k = fbm2(i * 0.31, 2.2) * 0.5 + 0.5, x = r() * 1024, yy = Math.pow(r(), 0.6) * 384, b = 2 + r() * 13 * k; t.fillStyle = `rgba(${60 + r() * 50},${32 + r() * 16},14,${0.1 + r() * 0.3})`; t.beginPath(); t.ellipse(x, yy, b, b * (0.5 + r()), r() * 3, 0, 7); t.fill(); }
  for (let i = 0; i < 34; i++) { const x = r() * 1024; const g = t.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, 'rgba(50,28,14,.42)'); g.addColorStop(1, 'rgba(50,28,14,0)'); t.fillStyle = g; t.fillRect(x, 0, 2 + r() * 9, 384); }
  const lt = new CanvasTexture(tuval); lt.colorSpace = SRGBColorSpace; lt.anisotropy = 6;
  for (const [s, d] of [[-305, 4.75], [-512, 4.75]]) {
    dunyaya(s, d, p); const g = new Group(); g.position.set(p.x, yukseklik(s, d), p.z); g.rotation.set(0.02, p.a + Math.PI - 0.12, 0.035);
    const l = new Mesh(new PlaneGeometry(2.0, 0.75), new MeshStandardMaterial({ map: lt, roughness: 0.42, side: DoubleSide })); l.position.y = 2.05;
    const d1 = new Mesh(new CylinderGeometry(0.035, 0.035, 2.6, 8), dik), d2 = d1.clone(); d1.position.set(-0.6, 1.1, -0.05); d2.position.set(0.6, 1.1, -0.05);
    l.castShadow = d1.castShadow = d2.castShadow = true; g.add(l, d1, d2); g.children.forEach((o) => o.layers.enable(KATMAN.YANSIMA)); kok.add(g);
  }
  return { kok, zeminMat: zm, zeminDoku: zemin };
}
export { zeminY, clamp, smoothstep, Vector2, Vector4 };
