// Ön cam: damlalar arkadaki görüntüyü kırar, silecek geçtikçe temizlenir.
// Her noktanın en son ne zaman silindiği silecek evresinden hesaplanır; geri sarınca da doğru kalır.
import { Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, DoubleSide } from 'three';
import { ortak, KATMAN, DERINLIK_GLSL } from './ortak.js';
import { camNokta } from '../dunya/devriyeModel.js';
import { SILECEK } from '../dunya/devriye.js';

export class OnCam {
  constructor() {
    const P = [], U = [], I = [], nx = 34, ny = 18;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = (j / ny) * 0.97, x = (i / nx - 0.5) * 2 * (0.81 - v * 0.17); P.push(...camNokta(x, v, -0.006)); U.push(x, v); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I);
    this.u = { tSahne: { value: null }, tDerinlik: ortak.tDerinlik, uCoz: ortak.uCozunurluk, uZaman: ortak.uZaman, uYagmur: { value: 1 }, uEvre: { value: 0 }, uPeriyot: { value: 1.25 }, uCalis: { value: 1 }, uHiz: { value: 0 }, uIc: { value: 0 } };
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: this.u, side: DoubleSide, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vC; void main(){ vC = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */ `${DERINLIK_GLSL} varying vec2 vC; uniform sampler2D tSahne; uniform vec2 uCoz; uniform float uZaman, uYagmur, uEvre, uPeriyot, uCalis, uHiz, uIc;
        vec3 k23(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yxz+33.33); return fract((a.xxy+a.yzz)*a.zyx); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(k23(i).x,k23(i+vec2(1,0)).x,f.x),mix(k23(i+vec2(0,1)).x,k23(i+vec2(1,1)).x,f.x),f.y); }
        float yasBul(vec2 p){ float en=9.; if(uCalis<.5) return en;
          for(int k=0;k<2;k++){ vec2 q=p-(k==0?vec2(${SILECEK.kol[0].join(',')}):vec2(${SILECEK.kol[1].join(',')})); float r=length(q); if(r<${SILECEK.ic.toFixed(3)}||r>${SILECEK.dis.toFixed(3)}) continue; float a=atan(q.y,-q.x); float u=(a-${SILECEK.min.toFixed(3)})/${(SILECEK.max - SILECEK.min).toFixed(3)}; if(u<=0.||u>=1.) continue;
            float f=acos(1.-2.*u)/6.2831853, e=fract(uEvre); float t1=e-f; t1+=step(t1,0.); float t2=e-1.+f; t2+=step(t2,0.); en=min(en,min(t1,t2)*uPeriyot); } return en; }
        vec3 boncuk(vec2 p, float s, float faz, float yas){ vec2 g=p*s; vec2 i=floor(g), f=fract(g)-.5; vec3 h=k23(i+faz), h2=k23(i*1.7+faz+9.); float tekrar=h2.x*3.; float dogum=h.z*1.5; float b=smoothstep(dogum,dogum+.18,yas)*step(h2.y,.80);
          float r=mix(.10,.40,h.x*h.x*h.x)*b*(.7+.3*smoothstep(0.,2.5,yas-dogum+tekrar*.0)); vec2 d=f-(h.xy-.5)*(1.-2.*max(r,.1)); d.y*=.92; float l=length(d); float m=smoothstep(r,r*.45,l)*step(.012,r); return vec3(d/(r+1e-3)*m,m); }
        vec3 akinti(vec2 p, float yas){ // rüzgârla cam boyunca kayan iri damlalar
          vec2 g=vec2(p.x*24.,p.y*5.); float kol=floor(g.x); vec3 h=k23(vec2(kol,3.)); float hz=mix(-.35,.9,smoothstep(3.,14.,uHiz)); g.y-=uZaman*hz*(.6+h.x)+h.y*19.; float ic=floor(g.y); vec2 f=fract(g)-.5; vec3 q=k23(vec2(kol,ic)); if(q.z>.42) return vec3(0.); float eg=sin(p.y*46.+h.z*20.)*.16; vec2 d=vec2(f.x-eg-(q.x-.5)*.3,(f.y-(q.y-.5)*.4)*4.2); float l=length(d); float r=.13+.11*q.x; float m=smoothstep(r,r*.5,l)*smoothstep(.35,.9,yas);
          return vec3(d/r*m,m); }
        void main(){ derinlikSina(); vec2 uv=gl_FragCoord.xy/uCoz; float yas=yasBul(vC); vec2 p=vC;
          vec3 b=boncuk(p,64.,0.,yas); vec3 b2=boncuk(p+.37,118.,5.,yas); vec3 b3=boncuk(p+.11,205.,11.,yas*1.6); vec3 a=akinti(p,yas);
          vec3 t=b; if(b2.z>t.z) t=b2; t.xy+=b3.xy*(1.-t.z)*.6; t.z=max(t.z,b3.z*.6); if(a.z>.02) t=mix(t,a,a.z); t*=uYagmur;
          // sileceğin değmediği kenarda su filmi, geçtiği yerde ince iz
          float film=smoothstep(2.,8.,yas)*uYagmur; vec2 akis=vec2(n2(p*vec2(70.,16.)+vec2(0.,uZaman*1.4)),n2(p*vec2(52.,12.)+vec2(7.,uZaman*1.1)))-.5; float iz=exp(-yas*7.)*uYagmur*step(yas,1.);
          vec2 n=t.xy*vec2(-1.,1.)*t.z; vec2 of=(n*.052 + akis*vec2(-1.,1.)*(film*.020+iz*.009))*vec2(uCoz.y/uCoz.x*1.6,1.6);
          vec3 c=texture2D(tSahne,uv+of).rgb; if(film>.01){ vec2 e=vec2(.004,.007)*film; c=(c+texture2D(tSahne,uv+of+e).rgb+texture2D(tSahne,uv+of-e).rgb+texture2D(tSahne,uv+of+vec2(e.x,-e.y)).rgb+texture2D(tSahne,uv+of+vec2(-e.x,e.y)).rgb)*.2; }
          float ken=t.z*smoothstep(.45,1.,length(t.xy)); c*=1.-ken*.55; vec3 ust=texture2D(tSahne,vec2(uv.x,min(.98,uv.y+.16))).rgb; c+=t.z*smoothstep(.2,.95,n.y)*(ust*.5+vec3(.010,.013,.018));
          c+=vec3(.9,.5,.2)*uIc*t.z*smoothstep(.3,1.,-n.y)*.012;
          float bug=smoothstep(.12,.0,vC.y)*.5+smoothstep(.62,.86,abs(vC.x)+.12*n2(p*9.))*.5; c=mix(c,vec3(dot(c,vec3(.33)))*.8+vec3(.006,.008,.011),bug*.35);
          gl_FragColor=vec4(c,1.); }`,
    }));
    this.mesh.layers.set(KATMAN.ONCAM); this.mesh.visible = false; this.mesh.frustumCulled = false;
  }
}
