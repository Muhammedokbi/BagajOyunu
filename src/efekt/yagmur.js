// Yağmur çizgileri, yere vuran damlalar, tekerlek serpintisi, egzoz ve lamba parıltıları.
import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, ShaderMaterial, Mesh, Vector3, AdditiveBlending, Vector2, Vector4, CustomBlending, AddEquation, OneFactor, OneMinusSrcAlphaFactor, Color, DoubleSide } from 'three';
import { ortak, ISIK_GLSL, isikUniform, KATMAN, DERINLIK_GLSL } from './ortak.js';
import { rastgele } from '../yardimci/matematik.js';

function ornekli(sayi, tohum) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const r = rastgele(tohum), a = new Float32Array(sayi * 4); for (let i = 0; i < a.length; i++) a[i] = r();
  g.setAttribute('rast', new InstancedBufferAttribute(a, 4)); g.instanceCount = sayi; return g;
}
const premul = { side: DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, toneMapped: false };
const sahneyeKat = (m, sira) => { m.frustumCulled = false; m.layers.set(KATMAN.SAYDAM); m.renderOrder = sira; return m; };

export class Yagmur {
  constructor(sayi = 7000) {
    this.tam = sayi;
    this.u = {
      ...isikUniform(), tDerinlik: ortak.tDerinlik, uZaman: ortak.uZaman, uCoz: ortak.uCozunurluk,
      uHiz: { value: new Vector3(0.9, -10.5, 0.5) }, uKamHiz: { value: new Vector3() }, uKutu: { value: new Vector3(17, 13, 17) }, uGuc: { value: 1 },
      uOrtamR: { value: new Color(0.02, 0.026, 0.034) }, uSimsekR: { value: new Color(0, 0, 0) },
      uArabaTers: { value: null }, uKasa: { value: new Vector4(0.8, 2.1, 0, 0.93) }, uTavan: { value: new Vector3(-0.2, 1.05, 1.4) }, uArabaIci: { value: 0 }, uKuruTers: ortak.uKuruTers, uKuruBoy: ortak.uKuruBoy, uZeminY: { value: 0 }, uMerkez: { value: new Vector3() }, tArazi: { value: null }, uArazi: { value: new Vector4(0, 0, 1, 1) },
    };
    const ortakVS = /* glsl */ `attribute vec4 rast; uniform float uZaman, uGuc, uArabaIci, uZeminY; uniform vec3 uHiz, uKamHiz, uKutu, uOrtamR, uSimsekR, uMerkez; uniform vec2 uCoz; uniform mat4 uArabaTers, uKuruTers[2]; uniform vec4 uKasa; uniform vec3 uTavan; uniform vec3 uKuruBoy[2]; uniform highp sampler2D tArazi; uniform vec4 uArazi; ${ISIK_GLSL}
      float araziY(vec2 p){ if(abs(p.x)<3.2) return 0.; vec2 q=(p-uArazi.xy)/uArazi.z; ivec2 i=ivec2(floor(q)); vec2 f=fract(q); float a=texelFetch(tArazi,i,0).r,b=texelFetch(tArazi,i+ivec2(1,0),0).r,c=texelFetch(tArazi,i+ivec2(0,1),0).r,d=texelFetch(tArazi,i+ivec2(1,1),0).r; return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      bool arabada(vec3 p){ for(int i=0;i<2;i++){ vec3 k=(uKuruTers[i]*vec4(p,1.)).xyz; if(all(lessThan(abs(k),uKuruBoy[i]))) return true; } vec3 q=(uArabaTers*vec4(p,1.)).xyz; return abs(q.x)<uKasa.x && abs(q.z-uKasa.z)<uKasa.y && q.y>.1 && q.y<(abs(q.z-uTavan.x)<uTavan.y?uTavan.z:uKasa.w); }`;
    this.cizgi = sahneyeKat(new Mesh(ornekli(sayi, 1), new ShaderMaterial({
      uniforms: this.u, ...premul,
      vertexShader: /* glsl */ `${ortakVS} varying vec3 vR; varying vec2 vQ; varying float vA;
        void main(){
          vec3 h=uHiz*(.82+.36*rast.w); vec3 p=rast.xyz*uKutu + h*uZaman; p = cameraPosition + mod(p-cameraPosition+uKutu*.5, uKutu)-uKutu*.5;
          vec3 bag=(h-uKamHiz)/52.; vec3 a=p-bag, b=p; if(arabada(p)||p.y<uZeminY-.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec4 ca=projectionMatrix*viewMatrix*vec4(a,1.), cb=projectionMatrix*viewMatrix*vec4(b,1.);
          if(ca.w<.12||cb.w<.12){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec2 sa=ca.xy/ca.w*uCoz, sb=cb.xy/cb.w*uCoz; vec2 d=sb-sa; float l=length(d); d=l>1e-3?d/l:vec2(0.,1.); vec2 n=vec2(-d.y,d.x);
          float w=mix(ca.w,cb.w,.5); float kal=.0015*(.6+rast.w*.8)*projectionMatrix[1][1]*uCoz.y/w; float g=max(kal, 1.15); float inc=min(1., kal/1.15);
          vec4 c=mix(ca,cb,position.y); c.xy+=n*position.x*g/uCoz*c.w; gl_Position=c;
          vQ=vec2(position.x,position.y); float uz=distance(p,cameraPosition);
          vec3 v=normalize(p-cameraPosition); vec3 L=farIsik(p)*(.35+1.5*pow(max(0.,-dot(v,uFarYon)),3.)) + fenerIsik(p)*(.45+1.2*pow(max(0.,-dot(v,uFenerYon)),3.)) + stopIsik(p)*.55 + noktaIsik(p)*.5;
          vR=(L*1.5+uOrtamR*3.0+uSimsekR*1.3)*inc; vA=(1.1*uGuc)*smoothstep(uKutu.x*.5,uKutu.x*.28,uz)*smoothstep(.5,2.6,uz)*inc;
        }`,
      fragmentShader: /* glsl */ `${DERINLIK_GLSL} varying vec3 vR; varying vec2 vQ; varying float vA;
        void main(){ derinlikSina(); float k=(1.-vQ.x*vQ.x)*smoothstep(0.,.25,vQ.y)*smoothstep(1.,.7,vQ.y); gl_FragColor=vec4(min(vR,vec3(6.))*k*vA, k*vA*.10); }`,
    })), 3);

    // yere vuran damlaların tacı
    this.sicra = sahneyeKat(new Mesh(ornekli(1500, 2), new ShaderMaterial({
      uniforms: this.u, ...premul,
      vertexShader: /* glsl */ `${ortakVS} varying vec3 vR; varying vec2 vQ; varying float vT, vS;
        float k1(float n){ return fract(sin(n*127.1)*43758.5453); }
        void main(){ float per=.42+.3*rast.w; float f=uZaman/per+rast.z*7.; float n=floor(f), t=fract(f); vec2 r=vec2(k1(n*1.7+rast.x*91.), k1(n*2.3+rast.y*57.));
          vec2 k=vec2(17.); vec2 q=r*k; q=uMerkez.xz+mod(q-uMerkez.xz+k*.5,k)-k*.5; vec3 p=vec3(q.x,araziY(q)+.004,q.y); float onAr=0.; for(int i=0;i<2;i++){ vec3 k=(uKuruTers[i]*vec4(p+vec3(0.,.3,0.),1.)).xyz; if(all(lessThan(abs(k),uKuruBoy[i]))){ gl_Position=vec4(2.,2.,2.,1.); return; } }
          vec3 ar=(uArabaTers*vec4(p,1.)).xyz; if(abs(ar.x)<.76&&abs(ar.z)<2.05){ vec3 yu=vec3(ar.x,(abs(ar.z+.2)<.45?1.375:(ar.z>.86||ar.z<-1.16)?.905:-1.),ar.z); if(yu.y<0.){gl_Position=vec4(2.,2.,2.,1.);return;} p=(inverse(uArabaTers)*vec4(yu,1.)).xyz; onAr=1.; }
          vec3 sag=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); float s=(.016+.026*rast.w*rast.w)*(onAr>.5?.6:1.)*(.5+t*.8); vec3 w=p+sag*position.x*s+vec3(0.,1.,0.)*position.y*s*1.5;
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); vQ=position.xy; vT=t; vS=rast.x; float uz=distance(p,cameraPosition);
          vec3 v=normalize(p-cameraPosition); vec3 pp=p+vec3(0.,.05,0.); vR=(farIsik(pp)*(.4+1.4*pow(max(0.,-dot(v,uFarYon)),2.)) + fenerIsik(pp)*.8 + stopIsik(pp)*.8 + noktaIsik(pp)*.6 + uOrtamR*2.6 + uSimsekR*2.)*uGuc*smoothstep(9.,4.,uz)*step(.3,uz); }`,
      fragmentShader: /* glsl */ `${DERINLIK_GLSL} varying vec3 vR; varying vec2 vQ; varying float vT, vS;
        void main(){ derinlikSina(); // kısa ömürlü su sütunu ve yayılan ince halka
          float kol=smoothstep(.16,.0,abs(vQ.x))*smoothstep(.95*(1.-vT)+.05,.0,vQ.y)*(1.-vT); float r=.25+vT*.7; float hal=smoothstep(.14,.0,abs(length(vec2(vQ.x,(vQ.y-.06)*4.5))-r))*(1.-vT)*.5;
          float a=(kol+hal)*smoothstep(1.,.8,vT); gl_FragColor=vec4(min(vR,vec3(3.))*a*.42, a*.05); }`,
    })), 2);
    this.sicraTam = 1500;
  }
  yogunluk(k, guc) { this.cizgi.geometry.instanceCount = Math.round(this.tam * k * Math.min(1, 0.25 + guc)); this.sicra.geometry.instanceCount = Math.round(this.sicraTam * k * guc); this.u.uGuc.value = guc; this.cizgi.visible = this.sicra.visible = guc > 0.01; }
}

/** Yumuşak duman ve serpinti: verilen kaynaklardan yayılan parçacıklar (zamandan hesaplanır, birikmez) */
export class Buhar {
  constructor() {
    const N = 90;
    this.u = { ...isikUniform(), tDerinlik: ortak.tDerinlik, uZaman: ortak.uZaman, uKaynak: { value: [new Vector3(), new Vector3(), new Vector3()] }, uYon: { value: new Vector3() }, uSerpinti: { value: 0 }, uEgzoz: { value: 0 }, uHiz: { value: 0 }, uOrtamR: { value: new Color() }, uYakinUzak: { value: new Vector2(0.05, 400) } };
    this.ag = sahneyeKat(new Mesh(ornekli(N, 3), new ShaderMaterial({
      uniforms: this.u, ...premul,
      vertexShader: /* glsl */ `attribute vec4 rast; uniform float uZaman, uSerpinti, uEgzoz, uHiz; uniform vec3 uKaynak[3], uYon, uOrtamR; ${ISIK_GLSL} varying vec3 vR; varying vec2 vQ; varying float vA, vS;
        void main(){ int id=int(floor(float(gl_InstanceID)/30.)); bool eg=id==2; float omur=eg?1.9:.75+rast.w*.5; float t=fract(uZaman/omur+rast.x); float n=floor(uZaman/omur+rast.x);
          vec3 k=id==0?uKaynak[0]:(id==1?uKaynak[1]:uKaynak[2]); vec3 rr=fract(rast.yzw*vec3(7.1,3.3,5.7)+n*vec3(.37,.71,.13))-.5; vec3 p; float s; float a;
          if(eg){ p=k-uYon*(t*(.55+uHiz*.10))+vec3(0.,t*.28,0.)+rr*t*.5; s=.08+t*.62; a=uEgzoz*.075*smoothstep(0.,.12,t)*(1.-t); }
          else { p=k-uYon*(t+rast.z*.12)*uHiz*.34+vec3(rr.x*1.3*(t+.15),.03+(.55+rr.y)*t*(1.1-t)*1.25,rr.z*1.1*(t+.1)); s=.22+t*1.1; a=uSerpinti*.085*smoothstep(0.,.14,t)*(1.-t)*(1.-t); }
          if(a<.0015){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec4 c=viewMatrix*vec4(p,1.); float w=rast.y*6.28+t*1.4; mat2 m=mat2(cos(w),sin(w),-sin(w),cos(w)); vec2 q=vec2(position.x,position.y*2.-1.); vQ=q; c.xy+=m*q*s; gl_Position=projectionMatrix*c; vA=a; vS=rast.z*9.;
          vR=farIsik(p)*.5+min(stopIsik(p),vec3(1.1))*.9+fenerIsik(p)*.6+noktaIsik(p)*.7+uOrtamR*1.6; vR=min(vR,vec3(2.5)); }`,
      fragmentShader: /* glsl */ `uniform highp sampler2D tDerinlik; uniform vec2 uYakinUzak; varying vec3 vR; varying vec2 vQ; varying float vA, vS;
        float L(float d){ return uYakinUzak.x*uYakinUzak.y/(uYakinUzak.y-d*(uYakinUzak.y-uYakinUzak.x)); }
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float z=L(texelFetch(tDerinlik,ivec2(gl_FragCoord.xy),0).r), zp=L(gl_FragCoord.z); float yum=clamp((z-zp)/.35,0.,1.)*smoothstep(.25,.9,zp); float r=dot(vQ,vQ); if(r>1.||yum<=0.) discard;
          float d=n(vQ*2.1+vS)*.6+n(vQ*4.7-vS)*.4; float a=vA*yum*(1.-r)*(1.-r)*smoothstep(.25,.8,d)*1.6; gl_FragColor=vec4(vR*a,a*.75); }`,
    })), 2);
  }
}

/** Far, stop ve fener için mercek parıltısı. Derinlik dokusundan görünürlük sınanır. */
export class Parilti {
  constructor(sayi) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.poz = new InstancedBufferAttribute(new Float32Array(sayi * 3), 3); this.yon = new InstancedBufferAttribute(new Float32Array(sayi * 3), 3); this.renk = new InstancedBufferAttribute(new Float32Array(sayi * 3), 3); this.boy = new InstancedBufferAttribute(new Float32Array(sayi * 2), 2);
    g.setAttribute('ip', this.poz); g.setAttribute('iy', this.yon); g.setAttribute('ir', this.renk); g.setAttribute('ib', this.boy); g.instanceCount = sayi; this.g = g;
    this.ag = sahneyeKat(new Mesh(g, new ShaderMaterial({
      uniforms: { tDerinlik: ortak.tDerinlik, uZaman: ortak.uZaman, uCoz: ortak.uCozunurluk }, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
      vertexShader: /* glsl */ `attribute vec3 ip, iy, ir; attribute vec2 ib; uniform highp sampler2D tDerinlik; uniform vec2 uCoz; varying vec2 vQ; varying vec3 vR; varying float vC;
        void main(){ vec4 c=projectionMatrix*viewMatrix*vec4(ip,1.); if(c.w<.05||ib.x<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 n=c.xyz/c.w; if(any(greaterThan(abs(n.xy),vec2(1.15)))){ gl_Position=vec4(2.,2.,2.,1.); return; }
          float g=0.; for(int i=0;i<9;i++){ float a=float(i)*2.4; vec2 o=vec2(cos(a),sin(a))*sqrt(float(i)/9.)*.028*projectionMatrix[1][1]/c.w*vec2(uCoz.y/uCoz.x,1.); vec2 u=clamp((n.xy+o)*.5+.5,0.,.9999); vec4 zc=projectionMatrix*(viewMatrix*vec4(ip,1.)+vec4(0.,0.,.09,0.)); g+=step(zc.z/zc.w*.5+.5, texelFetch(tDerinlik,ivec2(u*uCoz),0).r); } g/=9.;
          vec3 v=normalize(cameraPosition-ip); float ac=max(dot(v,iy),0.); vC=ac; float k=g*(ib.y<.5?1.:pow(ac,ib.y)); vR=ir*k; vQ=position.xy; float uz=c.w; float s=ib.x*(.35+.65*min(1.,6./uz)); gl_Position=vec4(n.xy+position.xy*s*vec2(uCoz.y/uCoz.x,1.),0.,1.); if(k<.002) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 vQ; varying vec3 vR; varying float vC;
        void main(){ float r=length(vQ); float a=atan(vQ.y,vQ.x); float cek=exp(-r*r*70.)*2.2+exp(-r*9.)*.55+exp(-r*3.6)*.085; float isin=pow(abs(cos(a*3.+.5)),90.)*exp(-r*4.6)*.32+pow(abs(cos(a*2.+1.1)),160.)*exp(-r*3.8)*.22;
          float hal=exp(-pow((r-.62)*13.,2.))*.022; float s=(cek+isin+hal)*smoothstep(1.,.55,r); gl_FragColor=vec4(vR*s,1.); }`,
    })), 5);
  }
  yaz(i, p, y, r, guc, boy, us = 2) { this.poz.setXYZ(i, p.x, p.y, p.z); this.yon.setXYZ(i, y.x, y.y, y.z); this.renk.setXYZ(i, r.r * guc, r.g * guc, r.b * guc); this.boy.setXY(i, guc > 0.001 ? boy : 0, us); }
  bitir() { this.poz.needsUpdate = this.yon.needsUpdate = this.renk.needsUpdate = this.boy.needsUpdate = true; }
}
