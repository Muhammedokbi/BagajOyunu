// Sarnıçtaki durgun su: dibi kırılarak görünür, yüzü kıpırdar; damlalar ve yürüyenler halka açar.
import { Mesh, PlaneGeometry, MeshStandardMaterial, Vector4, Vector3, Group, SphereGeometry, MeshBasicMaterial } from 'three';
import { ortak } from '../efekt/ortak.js';
import { yansimaUniform } from '../dunya/zemin.js';

const N = 10;
export class DurgunSu {
  /** taban: dip dokusu; en, boy: yerel ölçü; damlaYeri: [x, z] yerel; tavan: damlanın düştüğü yükseklik */
  constructor(k, x, y, z, en, boy, taban, damlaYeri, tavan) {
    this.k = k; this.t = 0; this.i = 0; this.h = Array.from({ length: N }, () => new Vector4(0, 0, -99, 0)); this.y = y; this.p = k.v(x, y, z); this.hx = en / 2; this.hz = boy / 2; this.adimT = 0;
    const m = new MeshStandardMaterial({ map: taban, roughness: 0.05, envMapIntensity: 1.7 }), U = { uHalka: { value: this.h }, uZaman: ortak.uZaman, ...yansimaUniform };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSu; varying vec4 vYans; uniform mat4 uYansimaMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 dSu = modelMatrix*vec4(position,1.); vSu = dSu.xyz; vYans = uYansimaMat*dSu;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vSu; varying vec4 vYans; uniform sampler2D tYansima; uniform float uYansimaGuc; uniform vec4 uHalka[${N}]; uniform float uZaman; vec2 gEg;
        float sh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float sn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y); }
        float sy(vec2 p){ return .55*sn(p*1.1+vec2(uZaman*.10,-uZaman*.07)) + .28*sn(p*2.7-vec2(uZaman*.13,uZaman*.05)) + .10*sn(p*7.+vec2(-uZaman*.21,uZaman*.17)); }
        vec2 egim(vec2 p){ const float e=.02; vec2 g = vec2(sy(p+vec2(e,0.))-sy(p-vec2(e,0.)), sy(p+vec2(0.,e))-sy(p-vec2(0.,e)))/(2.*e)*.030;
          for(int i=0;i<${N};i++){ vec4 d=uHalka[i]; float a=uZaman-d.z; if(a<0.||a>4.5) continue; vec2 v=p-d.xy; float r=length(v), q=r-a*.52; g += v/max(r,.02)*sin(q*38.)*exp(-q*q*26.)*exp(-a*.95)*d.w*1.5*smoothstep(0.,.08,r); } return g; }`)
        .replace('#include <map_fragment>', 'gEg = egim(vSu.xz); { vec3 dip = texture2D(map, vSu.xz*.42 + gEg*.11).rgb; float kir = sn(vSu.xz*9.+gEg*3.)*.5+.5; diffuseColor.rgb = dip*vec3(.16,.235,.205)*kir + vec3(.0035,.0065,.0055); }')
        .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix)*normalize(vec3(-gEg.x*1.5, 1., -gEg.y*1.5)));')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = .045 + min(.20, dot(gEg,gEg)*1.4);')
        /* sütunlar, duvarlar ve ışıklar suda yansır; eğim görüntüyü kaydırır */ .replace('#include <opaque_fragment>', 'if (uYansimaGuc > .5) { vec2 yu = vYans.xy/vYans.w + vec2(gEg.x, -gEg.y)*.16/(1.+vYans.w*.12); vec3 ya = texture2D(tYansima, clamp(yu, .002, .998)).rgb; float fr = .05+.95*pow(1.-clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 4.); outgoingLight = outgoingLight*(1.-fr*.8) + min(ya, vec3(3.))*clamp(fr*1.25+.27, 0., .95); }\n#include <opaque_fragment>');
    };
    this.ag = new Mesh(new PlaneGeometry(en, boy), m); this.ag.rotation.x = -Math.PI / 2; this.ag.position.set(x, y, z); this.ag.receiveShadow = true;
    const g = (this.g = new Group()), dm = new MeshBasicMaterial({ color: 0x9fb4c4, transparent: true, opacity: 0.55 }), dg = new SphereGeometry(0.008, 8, 6); this.dam = damlaYeri.map(([dx, dz], i) => { const o = new Mesh(dg, dm); o.visible = false; g.add(o); const sic = [0, 1, 2, 3].map(() => { const q = new Mesh(dg, dm); q.scale.setScalar(0.5); q.visible = false; g.add(q); return q; }); return { o, sic, x: dx, z: dz, t: -0.8 - i * 0.9, ust: tavan, vur: 9 }; }); this.a = new Vector3();
  }
  /** Yeni halka: dünya x, z */
  halka(x, z, g = 0.4) { this.h[this.i].set(x, z, ortak.uZaman.value, g); this.i = (this.i + 1) % N; }
  /** kisiler: suda yürüyenler [{x, z, hiz}] */
  adim(dt, sesler, dinle, kisiler = []) {
    const Y = 0.5 * 9.8; for (const d of this.dam) { d.t += dt; d.vur += dt; const H = d.ust - this.y; if (d.t > 0) { const y = d.ust - Y * d.t * d.t; if (y <= this.y) { d.t = -1.1 - Math.random() * 3.4; d.vur = 0; const p = this.k.d(d.x, d.z); this.halka(p[0], p[1], 0.62); d.o.visible = false; if (sesler && dinle && Math.hypot(p[0] - dinle.x, p[1] - dinle.z) < 14) sesler.o('damla', this.a.set(p[0], this.p.y, p[1]), 0.55, 0.85 + Math.random() * 0.4); } else { d.o.visible = true; d.o.position.set(d.x, y, d.z); d.o.scale.set(0.8, 1 + d.t * 2.6, 0.8); } } else if (d.t > -0.7) { /* uçta birikir */ d.o.visible = true; d.o.position.set(d.x, d.ust, d.z); d.o.scale.setScalar(0.35 + (d.t + 0.7) * 0.9); } void H;
      d.sic.forEach((q, i) => { const u = d.vur; q.visible = u < 0.34; if (!q.visible) return; const a = i * 1.6 + d.x * 7; q.position.set(d.x + Math.cos(a) * u * 0.22, this.y + u * 1.15 - 4.9 * u * u * 0.7, d.z + Math.sin(a) * u * 0.22); }); }
    if ((this.adimT -= dt) < 0) { this.adimT = 0.3; for (const o of kisiler) if (o.hiz > 0.4 && Math.abs(o.x - this.p.x) < this.hx && Math.abs(o.z - this.p.z) < this.hz) this.halka(o.x + (Math.random() - 0.5) * 0.2, o.z + (Math.random() - 0.5) * 0.2, 0.35 + Math.min(0.6, o.hiz * 0.14)); }
  }
}
