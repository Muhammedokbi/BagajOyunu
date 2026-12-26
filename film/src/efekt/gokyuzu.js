// Gece göğü: bulut dokusu, şimşekle içten aydınlanan bulutlar, tek bir dallı yıldırım.
import { Mesh, SphereGeometry, ShaderMaterial, BackSide, DoubleSide, Color, Vector3, BufferGeometry, BufferAttribute, AdditiveBlending } from 'three';
import { ortak, KATMAN, DERINLIK_GLSL } from './ortak.js';
import { rastgele } from '../yardimci/matematik.js';

export class Gokyuzu {
  constructor() {
    this.u = { uZaman: ortak.uZaman, uSimsek: { value: 0 }, uSimsekYon: { value: new Vector3(-0.5, 0.75, -0.3).normalize() }, uAlt: { value: new Color(0.013, 0.018, 0.027) }, uUst: { value: new Color(0.007, 0.010, 0.017) } };
    this.ag = new Mesh(new SphereGeometry(190, 32, 20), new ShaderMaterial({
      uniforms: this.u, side: BackSide, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec3 vY; void main(){ vY = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */ `varying vec3 vY; uniform float uZaman, uSimsek; uniform vec3 uSimsekYon, uAlt, uUst;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.7; a*=.5; } return s; }
        void main(){ vec3 d=normalize(vY); float y=max(d.y,.03); vec2 q=d.xz/(y+.28)*1.5+uZaman*.006; float b=fbm(q+fbm(q*1.7)*.7); vec3 c=mix(uAlt,uUst,smoothstep(0.,.7,d.y)); c*=.55+1.1*smoothstep(.3,.8,b);
          float o=pow(max(dot(d,uSimsekYon),0.),5.); float ic=smoothstep(.35,.85,1.-b)*.6+.5; c+=vec3(.62,.72,1.)*uSimsek*(.16+1.5*o)*ic; gl_FragColor=vec4(c,1.); }`,
    }));
    this.ag.frustumCulled = false; this.ag.renderOrder = -10; this.ag.layers.enable(KATMAN.YANSIMA);

    // yıldırım
    const r = rastgele(71), p = [], ucg = [];
    const kol = (x, y, z, dx, dz, boy, kal, d) => {
      const n = Math.round(boy / 3.4); let a = [x, y, z];
      for (let i = 0; i < n; i++) {
        const b = [a[0] + dx * 3 + (r() - 0.5) * 4.4, a[1] - 2.2 - r() * 2, a[2] + dz * 3 + (r() - 0.5) * 4.4], k = kal * (1 - (i / n) * 0.7), t = p.length / 5;
        for (const [q, s] of [[a, -1], [a, 1], [b, 1], [b, -1]]) p.push(q[0], q[1], q[2], s, k);
        ucg.push(t, t + 1, t + 2, t, t + 2, t + 3); a = b;
        if (d < 3 && r() < 0.24) kol(a[0], a[1], a[2], (r() - 0.5) * 2, (r() - 0.5) * 2, boy * (0.25 + r() * 0.3), k * 0.5, d + 1);
      }
    };
    kol(-46, 96, -30, 0.05, 0, 84, 0.34, 0);
    const n = p.length / 5, P = new Float32Array(n * 3), E = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { P.set(p.slice(i * 5, i * 5 + 3), i * 3); E.set(p.slice(i * 5 + 3, i * 5 + 5), i * 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('ek', new BufferAttribute(E, 2)); g.setIndex(ucg);
    this.bolt = new Mesh(g, new ShaderMaterial({
      uniforms: { uGuc: { value: 0 }, tDerinlik: ortak.tDerinlik }, side: DoubleSide, transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute vec2 ek; varying float vK; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); p.x += ek.x*ek.y; vK = ek.x; gl_Position = projectionMatrix*p; }',
      fragmentShader: `${DERINLIK_GLSL} uniform float uGuc; varying float vK; void main(){ derinlikSina(); gl_FragColor = vec4(vec3(.75,.85,1.)*uGuc*(1.-vK*vK)*14., 1.); }`,
    }));
    this.bolt.layers.set(KATMAN.SAYDAM); this.bolt.frustumCulled = false; this.bolt.visible = false; this.bolt.renderOrder = 0;
  }
}
