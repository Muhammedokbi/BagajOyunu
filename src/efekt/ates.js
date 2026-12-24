// Alevler, korlar ve kıvılcımlar: kameraya dönen kartlar, tamamen gölgelendiricide.
import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, ShaderMaterial, Mesh, AdditiveBlending, DoubleSide } from 'three';
import { ortak, KATMAN, DERINLIK_GLSL } from './ortak.js';

export class Ates {
  constructor(sayi = 24) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.poz = new InstancedBufferAttribute(new Float32Array(sayi * 4), 4); this.ek = new InstancedBufferAttribute(new Float32Array(sayi * 4), 4); g.setAttribute('ip', this.poz); g.setAttribute('ie', this.ek); g.instanceCount = 0; this.g = g; this.sayi = sayi; this.n = 0;
    this.ag = new Mesh(g, new ShaderMaterial({
      uniforms: { uZaman: ortak.uZaman, tDerinlik: ortak.tDerinlik }, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, toneMapped: false,
      vertexShader: /* glsl */ `attribute vec4 ip, ie; varying vec2 vQ; varying vec4 vE;
        void main(){ vec3 sag=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); sag=normalize(vec3(sag.x,0.,sag.z)); vec3 w=ip.xyz+sag*position.x*ip.w*ie.x+vec3(0.,1.,0.)*(position.y*1.12-.10)*ip.w*2.2; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); vQ=vec2(position.x,position.y); vE=ie; }`,
      fragmentShader: /* glsl */ `${DERINLIK_GLSL} uniform float uZaman; varying vec2 vQ; varying vec4 vE;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.28+n(p*4.3+7.)*.17; }
        void main(){ derinlikSina(); float t=uZaman*vE.w+vE.z*17.; vec2 q=vQ; q.x+=(fbm(vec2(q.x*1.6+vE.z*9.,q.y*2.4-t*1.7))-.5)*.75*q.y; float yan=1.-abs(q.x)/(1.02-q.y*.86); float k=fbm(vec2(q.x*3.1+vE.z*5.,q.y*2.7-t*2.6));
          float a=smoothstep(.0,.55,yan)*smoothstep(1.02,.25,q.y+(k-.5)*.55)*smoothstep(-.02,.12,q.y); a*=.55+.9*k; vec3 c=mix(vec3(1.9,.34,.04),vec3(2.6,1.35,.42),smoothstep(.35,.95,a*(1.25-q.y))); gl_FragColor=vec4(c*a*a*vE.y*2.2,1.); }`,
    }));
    this.ag.frustumCulled = false; this.ag.layers.set(KATMAN.SAYDAM); this.ag.renderOrder = 2;
  }
  basla() { this.n = 0; }
  /** boy: alev yarı eni (m); guc: parlaklık; dar: en oranı; hiz: titreşim hızı */
  koy(x, y, z, boy, guc = 1, dar = 1, hiz = 1) { if (this.n >= this.sayi || guc < 0.01) return; const i = this.n++; this.poz.setXYZW(i, x, y, z, boy); this.ek.setXYZW(i, dar, guc, (x * 0.37 + z * 0.61) % 1, hiz); }
  bitir() { this.g.instanceCount = this.n; this.ag.visible = this.n > 0; this.poz.needsUpdate = this.ek.needsUpdate = true; }
}

/** Kıvılcım: ateşten yükselen ya da fişekten saçılan ince parçacıklar (zamandan hesaplanır) */
export class Kivilcim {
  constructor(sayi = 90) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(sayi * 4); for (let i = 0; i < a.length; i++) a[i] = Math.abs(Math.sin(i * 127.1 + 3.3) * 43758.5453) % 1; g.setAttribute('rast', new InstancedBufferAttribute(a, 4)); g.instanceCount = sayi;
    this.u = { uZaman: ortak.uZaman, tDerinlik: ortak.tDerinlik, uKay: { value: new Float32Array(12) }, uGuc: { value: new Float32Array(3) } };
    this.ag = new Mesh(g, new ShaderMaterial({
      uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
      vertexShader: /* glsl */ `attribute vec4 rast; uniform float uZaman, uKay[12], uGuc[3]; varying vec2 vQ; varying float vA;
        void main(){ int k=gl_InstanceID%3; vec4 K=vec4(uKay[k*4],uKay[k*4+1],uKay[k*4+2],uKay[k*4+3]); float g=uGuc[k]; if(g<.01){ gl_Position=vec4(2.,2.,2.,1.); return; }
          float omur=1.1+rast.w*1.7, f=uZaman/omur+rast.x*9., t=fract(f), n=floor(f); vec3 r=fract(rast.yzw*vec3(7.1,3.3,5.7)+n*vec3(.37,.71,.13))-.5; vec3 p=K.xyz+vec3(r.x*K.w,0.,r.z*K.w)+vec3(sin(t*7.+rast.y*20.)*.12+r.x*t*1.1,t*(1.1+rast.z*1.6),cos(t*6.+rast.z*20.)*.12+r.z*t*1.1);
          vec4 c=viewMatrix*vec4(p,1.); c.xy+=position.xy*(.006+.006*rast.w); gl_Position=projectionMatrix*c; vQ=position.xy; vA=g*(1.-t)*smoothstep(0.,.08,t); }`,
      fragmentShader: `${DERINLIK_GLSL} varying vec2 vQ; varying float vA; void main(){ derinlikSina(); float r=dot(vQ,vQ); gl_FragColor=vec4(vec3(3.6,1.15,.22)*vA*max(0.,1.-r),1.); }`,
    }));
    this.ag.frustumCulled = false; this.ag.layers.set(KATMAN.SAYDAM); this.ag.renderOrder = 3;
  }
  kaynak(i, x, y, z, yay, guc) { this.u.uKay.value.set([x, y, z, yay], i * 4); this.u.uGuc.value[i] = guc; this.ag.visible = this.u.uGuc.value.some((g) => g > 0.01); }
}
