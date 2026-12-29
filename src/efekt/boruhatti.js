// Görüntü hattı: yansıma > sahne > hacimsel ışık > bileşim > yağmur ve cam > hareket bulanıklığı > alan derinliği > bloom > film.
import {
  WebGLRenderTarget, HalfFloatType, UnsignedIntType, DepthTexture, DepthFormat, LinearFilter, NearestFilter, RGBAFormat, NoBlending,
  Data3DTexture, RedFormat, UnsignedByteType, RepeatWrapping, LinearMipmapLinearFilter, Matrix4, Vector2, Vector3, Vector4, Color, PerspectiveCamera, Plane,
} from 'three';
import { Gecis } from '../yardimci/pisir.js';
import { ortak, ISIK_GLSL, isikUniform, KATMAN } from './ortak.js';
import { yansimaUniform } from '../dunya/zemin.js';
import { rastgele } from '../yardimci/matematik.js';

/** Döşenebilir üç boyutlu sis dokusu */
function sisDokusu(n = 32) {
  const r = rastgele(77), veri = new Uint8Array(n * n * n), f = new Float32Array(n * n * n);
  for (const [p, g] of [[4, 0.55], [8, 0.28], [16, 0.17]]) {
    const k = new Float32Array(p * p * p).map(() => r());
    const al = (x, y, z) => k[(x % p) + (y % p) * p + (z % p) * p * p], y3 = (t) => t * t * (3 - 2 * t);
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = (x / n) * p, Y = (y / n) * p, Z = (z / n) * p, i = X | 0, j = Y | 0, l = Z | 0, u = y3(X - i), v = y3(Y - j), w = y3(Z - l);
      const m = (a, b, t) => a + (b - a) * t;
      f[x + y * n + z * n * n] += g * m(m(m(al(i, j, l), al(i + 1, j, l), u), m(al(i, j + 1, l), al(i + 1, j + 1, l), u), v), m(m(al(i, j, l + 1), al(i + 1, j, l + 1), u), m(al(i, j + 1, l + 1), al(i + 1, j + 1, l + 1), u), v), w);
    }
  }
  for (let i = 0; i < f.length; i++) veri[i] = Math.max(0, Math.min(255, f[i] * 255));
  const t = new Data3DTexture(veri, n, n, n);
  t.format = RedFormat; t.type = UnsignedByteType; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

const DERIN = /* glsl */ `
uniform highp sampler2D tDerinlik; uniform mat4 uTersVP; uniform vec3 uKam; uniform vec2 uYakinUzak;
float dogrusal(float d){ return uYakinUzak.x*uYakinUzak.y/(uYakinUzak.y - d*(uYakinUzak.y-uYakinUzak.x)); }
vec3 dunyaNokta(vec2 uv, float d){ vec4 p = uTersVP*vec4(uv*2.-1., d*2.-1., 1.); return p.xyz/p.w; }
float dizi(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }`;

const HACIM = (adim, ortamAdim) => /* glsl */ `
precision highp float; precision highp sampler3D;
varying vec2 vUv; ${DERIN} ${ISIK_GLSL}
uniform sampler3D tGurultu; uniform float uZaman, uSis, uTavan, uKare, uGolgeVar, uFenerVar, uKalin, uFenerBas; uniform vec3 uOrtam, uUfuk, uSimsekRenk;
uniform sampler2D uFarGolge, uFenerGolge; uniform mat4 uFarMat, uFenerMat; uniform vec3 uParlakNokta; uniform float uZeminY;
float coz(vec4 v){ return dot(v, vec4(255./256., 255./65536., 255./16777216., 1./16777216.)); }
float yogun(vec3 p){
  float h = exp(-max(p.y-uZeminY,0.)/uTavan);
  vec3 q = p*vec3(.031,.055,.031) + vec3(uZaman*.006, -uZaman*.002, uZaman*.009);
  float n = texture(tGurultu, q).r*.68 + texture(tGurultu, q*3.7+.31).r*.32;
  return uSis*h*mix(1., smoothstep(.30,.72,n)*2.1, uKalin);
}
float golge(sampler2D t, mat4 m, vec3 p){ vec4 c = m*vec4(p,1.); if(c.w<=0.) return 0.; c.xyz/=c.w; if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.) return 1.; return step(c.z-.0009, coz(texture2D(t,c.xy))); }
// Işın ile koninin kesişim aralığı
bool koni(vec3 o, vec3 d, vec3 A, vec3 D, float c2, float R, inout float t0, inout float t1){
  vec3 co=o-A; float dd=dot(d,D), cd=dot(co,D); if(abs(dd)<1e-4) dd = dd<0. ? -1e-4 : 1e-4;
  float ta=-cd/dd, tb=(R-cd)/dd; t0=max(t0,min(ta,tb)); t1=min(t1,max(ta,tb)); if(t0>=t1) return false;
  float a=dd*dd-c2, b=dd*cd-dot(d,co)*c2, c=cd*cd-dot(co,co)*c2, k=b*b-a*c;
  if(k<0.) return a>0.; float q=sqrt(k), r0=(-b-q)/a, r1=(-b+q)/a; if(r0>r1){float x=r0;r0=r1;r1=x;}
  if(a<0.){ t0=max(t0,r0); t1=min(t1,r1); } else if(dd>0.) t0=max(t0,r1); else t1=min(t1,r0);
  return t0<t1;
}
float faz(float c, float g){ return .22 + .78*(1.-g*g)/pow(1.+g*g-2.*g*c, 1.5); }
void main(){
  float dep = texture2D(tDerinlik, vUv).r; vec3 P = dunyaNokta(vUv, dep); vec3 v = P-uKam; float uz = length(v); vec3 d = v/uz;
  if (dep >= .99999) uz = 400.;
  float j = fract(dizi(gl_FragCoord.xy) + uKare*.61803);
  // --- ortam sisi ---
  float T = min(uz, 78.), tau = 0., on = 0.; vec3 S = vec3(0.); float gec = 1.;
  for(int i=0;i<${ortamAdim};i++){
    float u=(float(i)+j)/float(${ortamAdim}); float t=T*pow(u,1.6); float dt=T*1.6*pow(max(u,1e-3),.6)/float(${ortamAdim});
    vec3 p=uKam+d*t; float ro=yogun(p); float e=exp(-ro*dt);
    float yuk = smoothstep(-2., 26., p.y-uZeminY);
    vec3 isik = mix(uOrtam, uUfuk, yuk) + uSimsekRenk*(.35+.9*yuk);
    S += gec*(1.-e)*isik; gec *= e;
  }
  if (uz > T) { float k = max(d.y,.0)*(uz-T)/uTavan; float h = exp(-max(uKam.y+d.y*T-uZeminY,0.)/uTavan); float tt = uSis*h*(uz-T)*(k<1e-3?1.:(1.-exp(-k))/k); float e=exp(-min(tt,30.)); S += gec*(1.-e)*(mix(uOrtam,uUfuk,smoothstep(0.,.6,d.y+.15))+uSimsekRenk*(.5+.7*smoothstep(0.,.5,d.y))); gec*=e; }
  float sig = uSis;
  // --- far huzmeleri ---
  if (uFarRenk.r > .001) {
    vec3 A = (uFarPoz[0]+uFarPoz[1])*.5 - uFarYon*.5; float t0=0., t1=min(uz, 72.);
    if (koni(uKam, d, A, uFarYon, .64, 62., t0, t1)) {
      vec3 M = (uFarPoz[0]+uFarPoz[1])*.5; float tc = dot(M-uKam, d); float h = max(length(uKam+d*tc-M), .16);
      float a0 = atan((t0-tc)/h), a1 = atan((t1-tc)/h), da=(a1-a0)/float(${adim}); vec3 c = vec3(0.);
      for(int i=0;i<${adim};i++){
        float x = tan(a0+(float(i)+j)*da)*h; float t = tc+x; vec3 p = uKam+d*t; float r2 = h*h+x*x;
        float g = uGolgeVar>.5 ? golge(uFarGolge, uFarMat, p) : 1.; if (g<.01) continue;
        float I = 0.; for(int k=0;k<2;k++){ vec3 q=p-uFarPoz[k]; float R2=dot(q,q); vec3 y=q/sqrt(R2); I += farKoni(y)/(R2+.12)*faz(dot(y,-d), .4); }
        float ro = yogun(p); c += I*r2*ro*exp(-sig*(t+sqrt(r2))*.55)*g;
      }
      S += uFarRenk*c*da/h;
    }
  }
  // --- el feneri huzmesi ---
  if (uFenerVar > .5) {
    float t0=0., t1=min(uz, 46.); float cd = uFenerKoni.x-.03;
    if (koni(uKam, d, uFenerPoz-uFenerYon*.1, uFenerYon, cd*cd, 42., t0, t1)) {
      float tc = dot(uFenerPoz-uKam, d); float h = max(length(uKam+d*tc-uFenerPoz), .12);
      float a0 = atan((t0-tc)/h), a1 = atan((t1-tc)/h), da=(a1-a0)/float(${adim}); vec3 c = vec3(0.);
      for(int i=0;i<${adim};i++){
        float x = tan(a0+(float(i)+j)*da)*h; float t = tc+x; vec3 p = uKam+d*t; float r2 = h*h+x*x;
        float g = golge(uFenerGolge, uFenerMat, p); if (g<.01) continue;
        vec3 y = normalize(p-uFenerPoz); float yk = mix(1., smoothstep(.4,4.5,sqrt(r2)), uFenerBas); c += yk*fenerIsik(p)*r2*yogun(p)*faz(dot(y,-d), .5)*exp(-sig*(t+sqrt(r2))*.5);
      }
      S += c*da/h;
    }
  }
  // --- stop lambalarının kızıl halesi: kapalı formül ---
  if (uStopRenk.r > .0005) {
    float s = 0.; for(int i=0;i<2;i++){ vec3 a = uStopPoz + (i==0?uStopSag:-uStopSag) - uKam; float tc=dot(a,d), h=sqrt(max(dot(a,a)-tc*tc, .006)); s += (atan((min(uz,60.)-tc)/h)+atan(tc/h))/h; }
    S += uStopRenk*s*uSis*exp(-uSis*length(uStopPoz-uKam)*.5);
  }
  // --- serbest ışık haleleri ---
  for(int i=0;i<3;i++){ if(uNoktaRenk[i].r+uNoktaRenk[i].b<.0005) continue; vec3 a=uNoktaPoz[i]-uKam; float tc=dot(a,d), h=sqrt(max(dot(a,a)-tc*tc,.02)); float s=(atan((min(uz,60.)-tc)/h)+atan(tc/h))/h; S+=uNoktaRenk[i]*s*uSis*exp(-uSis*length(a)*.5); }
  gl_FragColor = vec4(min(S, vec3(40.)), gec);
}`;

const BULANIK = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform vec2 yon; ${DERIN}
void main(){ float z0 = dogrusal(texture2D(tDerinlik, vUv).r); vec4 s=vec4(0.); float w=0.;
  for(int i=-3;i<=3;i++){ vec2 u=vUv+yon*float(i); float z=dogrusal(texture2D(tDerinlik,u).r); float a=exp(-float(i*i)*.16)*exp(-abs(z-z0)*4./(z0*.35+.4)); s+=texture2D(t,u)*a; w+=a; }
  gl_FragColor = s/w; }`;

const BILESIM = /* glsl */ `
varying vec2 vUv; uniform sampler2D tSahne, tHacim; uniform vec2 uHacimPx; ${DERIN}
void main(){ float z0 = dogrusal(texture2D(tDerinlik, vUv).r); vec2 p = vUv/uHacimPx-.5; vec2 i=floor(p), f=p-i; vec4 s=vec4(0.); float w=1e-7;
  for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec2 g=vec2(x,y); vec2 u=(i+g+.5)*uHacimPx; float z=dogrusal(texture2D(tDerinlik,u).r); vec2 b=mix(1.-f,f,g); float a=(b.x*b.y+.002)*max(exp(-abs(z-z0)*5./(z0*.3+.3)), 2e-3); s+=texture2D(tHacim,u)*a; w+=a; }
  s/=w; vec3 c = texture2D(tSahne, vUv).rgb; gl_FragColor = vec4(max(c,0.)*s.a + s.rgb, 1.); }`;

const HAREKET = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform mat4 uOncekiVP, uArabaTers, uArabaOnceki; uniform float uGuc; ${DERIN}
void main(){ float dep=texture2D(tDerinlik,vUv).r; vec3 P=dunyaNokta(vUv,dep); vec3 y=(uArabaTers*vec4(P,1.)).xyz;
  if(all(lessThan(abs(y-vec3(0.,.72,0.)), vec3(1.02,.82,2.4)))) P=(uArabaOnceki*vec4(y,1.)).xyz;
  vec4 o=uOncekiVP*vec4(P,1.); vec2 h=(vUv-(o.xy/o.w*.5+.5))*uGuc; float l=length(h); if(l>.055) h*=.055/l;
  vec3 s=texture2D(t,vUv).rgb; if(l>.0006){ float j=dizi(gl_FragCoord.xy)-.5; s=vec3(0.); for(int i=0;i<9;i++){ s+=texture2D(t, vUv+h*((float(i)+j)/8.-.5)).rgb; } s/=9.; }
  gl_FragColor=vec4(s,1.); }`;

const ODAK_HAZIR = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float uOdak, uDiyafram; ${DERIN}
float coc(vec2 u){ float z=dogrusal(texture2D(tDerinlik,u).r); return clamp((z-uOdak)/z*uDiyafram, -1., 1.); }
void main(){ vec3 s=vec3(0.); float c=0., w=0.; for(int i=0;i<4;i++){ vec2 u=vUv+px*(vec2(i&1,i>>1)-.5); vec3 a=texture2D(t,u).rgb; float k=1./(1.+dot(a,vec3(.3))); s+=a*k; w+=k; c+=coc(u)*.25; } gl_FragColor=vec4(s/w, c); }`;
const ODAK = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float uYaricap;
void main(){ vec4 m=texture2D(t,vUv); vec3 s=m.rgb; float w=1.; float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))))*6.283;
  for(int i=1;i<ORNEK;i++){ a+=2.39996; float r=sqrt(float(i)/float(ORNEK))*uYaricap; vec4 c=texture2D(t, vUv+vec2(cos(a),sin(a))*r*px); float k=abs(c.a)*uYaricap; float b=c.a>m.a+.02?min(k,abs(m.a)*uYaricap+1.):k; float o=smoothstep(r-1.5,r+.5,b); s+=c.rgb*o; w+=o; }
  gl_FragColor=vec4(s/w, m.a); }`;

const INDIR = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float uIlk;
vec3 a(vec2 o){ return texture2D(t, vUv+o*px).rgb; } float k(vec3 c){ return 1./(1.+max(c.r,max(c.g,c.b))); }
void main(){ vec3 A=a(vec2(-1,-1)),B=a(vec2(1,-1)),C=a(vec2(-1,1)),D=a(vec2(1,1)),E=a(vec2(0)),F=a(vec2(-2,0)),G=a(vec2(2,0)),H=a(vec2(0,-2)),I=a(vec2(0,2)),J=a(vec2(-2,-2)),K=a(vec2(2,-2)),L=a(vec2(-2,2)),M=a(vec2(2,2)); vec3 s;
  if(uIlk>.5){ vec3 g0=(A+B+C+D)*.25,g1=(J+F+H+E)*.25,g2=(K+G+H+E)*.25,g3=(L+F+I+E)*.25,g4=(M+G+I+E)*.25; float w0=k(g0)*.5,w1=k(g1)*.125,w2=k(g2)*.125,w3=k(g3)*.125,w4=k(g4)*.125; s=(g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4); float l=max(s.r,max(s.g,s.b)); s*=smoothstep(.12,1.1,l); s=min(s,vec3(24.)); }
  else s=(A+B+C+D)*.125+(J+F+H+E+K+G+H+E+L+F+I+E+M+G+I+E)*.03125;
  gl_FragColor=vec4(s,1.); }`;
const CIKAR = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float uAg;
void main(){ vec3 s=texture2D(t,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); s+=texture2D(t,vUv+o*px).rgb; vec2 q=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1); s+=texture2D(t,vUv+q*px).rgb*2.; } gl_FragColor=vec4(s/16.*uAg,1.); }`;
const CIZGI = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float uAdim, uEsik;
void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-7;i<=7;i++){ float a=exp(-float(i*i)*.045); vec3 c=texture2D(t,vUv+vec2(float(i)*uAdim,0.)*px).rgb; if(uEsik>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(2.2,7.,l)*min(1.,5./(l+.01)); } s+=c*a; w+=a; } gl_FragColor=vec4(s/w,1.); }`;

const FILM = /* glsl */ `
varying vec2 vUv; uniform sampler2D tSahne, tBloom, tCizgi, tOdak; uniform vec2 uCoz; uniform float uZaman, uKare, uOdakVar;
uniform float uPoz, uBloom, uCizgi, uKroma, uVinyet, uGren, uDoygun, uKontrast, uKarar, uBeyaz, uDamla, uKan, uBukul, uTitrek, uNet;
uniform vec3 uGolgeR, uParlakR, uKanR;
vec3 k23(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yxz+33.33); return fract((a.xxy+a.yzz)*a.zyx); }
vec3 al(vec2 u){ vec3 c=texture2D(tSahne,u).rgb; if(uOdakVar>.5){ vec4 o=texture2D(tOdak,u); c=mix(c,o.rgb,smoothstep(.02,.22,abs(o.a))); } return c; }
vec3 aces(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
// Objektife düşen damlalar: birkaç iri, bulanık mercek
vec3 mercek(vec2 u, float s, float faz){ vec2 g=u*s; vec2 i=floor(g), f=fract(g)-.5; vec3 h=k23(i+faz); float t=uZaman*.11+h.z*9.; float ev=fract(t); vec3 b=k23(i+faz+floor(t)*3.7);
  vec2 d=f-(b.xy-.5)*.55; d.y*=.86; float r=mix(.05,.19,b.z*b.z)*smoothstep(0.,.08,ev)*smoothstep(1.,.6,ev); float l=length(d); float m=step(1.-uDamla*.55,h.x)*smoothstep(r,r*.55,l); return vec3(d/max(r,1e-3)*m,m); }
void main(){
  vec2 u=vUv, m=u-.5; float en=uCoz.x/uCoz.y; float r2=dot(m*vec2(en*.55,1.),m*vec2(en*.55,1.));
  u=.5+m*(1.+uBukul*r2);
  vec3 dm=vec3(0.);
  if(uDamla>.003){ vec2 q=vec2(vUv.x*en,vUv.y); dm=mercek(q,3.1,0.)+mercek(q,5.7,4.)+mercek(q*vec2(1.,.8),9.3,9.); u-=dm.xy*vec2(1./en,1.)*.075; }
  vec2 ka=m*uKroma*(.4+2.4*r2);
  vec3 c=vec3(al(u+ka).r, al(u).g, al(u-ka).b);
  if(uNet>.001){ vec2 e=1./uCoz; vec3 n=(al(u+vec2(e.x,0.))+al(u-vec2(e.x,0.))+al(u+vec2(0.,e.y))+al(u-vec2(0.,e.y)))*.25; c=max(c+(c-n)*uNet,0.); }
  vec3 bl=texture2D(tBloom,u).rgb; c=mix(c,bl,uBloom*.16)+bl*uBloom*.34; c+=texture2D(tCizgi,u).rgb*vec3(.42,.62,1.)*uCizgi;
  c+=dm.z*.03*texture2D(tBloom,u*.6+.2).rgb*6.;
  c*=uPoz*(1.+uTitrek*(k23(vec2(floor(uZaman*24.),3.)).x-.5));
  c+=uBeyaz*vec3(.72,.84,1.);
  float v=1.-uVinyet*smoothstep(.08,.62,r2); c*=v;
  c=aces(c);
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uDoygun);
  c=mix(c*uGolgeR,c*uParlakR,smoothstep(.0,.62,l)); c+= (uGolgeR-1.)*.012*(1.-l);
  c=pow(max(c,0.),vec3(1.)); c=mix(c,c*c*(3.-2.*c),uKontrast);
  if(uKan>.001){ vec2 q=vec2((vUv.x-.5)*en,vUv.y-.5); vec2 e=vec2(k23(floor(q*34.)).x-.5, k23(floor(q*34.)+9.).x-.5)*.004; float k=0., kal=0.;
    for(int i=0;i<18;i++){ vec3 h=k23(vec2(float(i)*3.7+2.,11.)), g=k23(vec2(float(i)*1.3,47.)); vec2 p=vec2((h.x-.5)*en*1.02,(h.y-.42)*1.0); if(length(p/vec2(en*.5,.5))<.42) p*=2.1; float r=(.006+.075*h.z*h.z*h.z*h.z)*uKan*step(g.x,.35+uKan*.75); vec2 d=q-p+e; float a=atan(d.y,d.x); r*=1.+.16*sin(a*2.+g.y*6.3)+.09*sin(a*5.+g.z*6.3)+.05*sin(a*11.+h.x*9.);
      float l=length(d); float m=smoothstep(r+.0022,r-.0022,l); float ak=smoothstep(r*.34,r*.14,abs(d.x+sin(d.y*31.+g.z*9.)*.0025))*step(d.y,0.)*smoothstep(-(.08+.24*g.y)*uKan,-.0,d.y)*step(.022,r); m=max(m,ak); k=max(k,m); kal=max(kal,m*smoothstep(r,0.,l)); }
    vec3 kn=uKanR*(.30+l*1.5)*(1.15-.55*kal); c=mix(c,kn,k*.94); }
  c*=1.-uKarar;
  c=pow(c,vec3(1./2.2));
  vec2 gp=gl_FragCoord.xy; float z=mod(floor(uZaman*24.),97.); vec2 zk=vec2(z*37.,z*71.); vec3 gr=k23(gp+zk)-.5; float g2=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1); vec2 q=gp*.55+zk.yx; vec2 f=fract(q); vec2 w=mix(1.-f,f,o); g2+=(k23(floor(q)+o).x-.5)*w.x*w.y; } float gl=gr.x*.45+g2*1.15;
  c+=gl*uGren*(.35+.65*(1.-smoothstep(.0,.8,l)))*(1.-uKarar*.75);
  gl_FragColor=vec4(c+(gr.z)/255.,1.); }`;

const KOPYA = 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, vUv); }';

export const KALITE = {
  dusuk: { ad: 'Düşük', piksel: 2.6e5, hacim: 0.34, adim: 9, ortam: 7, golge: 512, yansima: 0.25, odak: 0, hareket: false, ornek: 0, msaa: 0, yagmur: 0.45, mip: 4 },
  orta: { ad: 'Orta', piksel: 6.2e5, hacim: 0.42, adim: 14, ortam: 9, golge: 1024, yansima: 0.35, odak: 18, hareket: true, msaa: 0, yagmur: 0.7, mip: 5 },
  yuksek: { ad: 'Yüksek', piksel: 1.65e6, hacim: 0.5, adim: 20, ortam: 12, golge: 1024, yansima: 0.5, odak: 30, hareket: true, msaa: 4, yagmur: 1, mip: 6 },
};

export class BoruHatti {
  constructor(renderer, sahne, kamera) {
    this.r = renderer; this.sahne = sahne; this.kam = kamera; this.kare = 0;
    this.film = { poz: 1, bloom: 1, cizgi: 0.5, kroma: 0.004, vinyet: 0.7, gren: 0.07, doygun: 0.9, kontrast: 0.35, karar: 0, beyaz: 0, damla: 0, kan: 0, bukul: 0.03, titrek: 0.03, net: 0.12, golgeR: new Color(0.86, 0.99, 1.13), parlakR: new Color(1.06, 1.0, 0.92), kanR: new Color(0.16, 0.004, 0.003) };
    this.odak = { mesafe: 6, diyafram: 0 };
    this.sis = { yogunluk: 0.02, tavan: 9, kalin: 0.8, ortam: new Color(0.02, 0.028, 0.04), ufuk: new Color(0.016, 0.022, 0.034), simsek: new Color(0, 0, 0), zeminY: 0 };
    this.onCam = null; // {mesh, malzeme}
    this.arabaMat = new Matrix4(); this.arabaOnceki = new Matrix4(); this.oncekiVP = new Matrix4(); this.vp = new Matrix4(); this.tersVP = new Matrix4();
    this.yakinUzak = new Vector2(0.05, 400); this.gurultu = sisDokusu();
    this.aynaKam = new PerspectiveCamera(); this.aynaKam.layers.set(KATMAN.YANSIMA);
    this.hareketGucu = 0;
  }
  #hedef(w, h, ek = {}) { return new WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...ek }); }

  kur(w, h, k) {
    this.at(); this.k = k; this.w = w = Math.max(16, Math.round(w)); this.h = h = Math.max(16, Math.round(h));
    const dt = new DepthTexture(w, h, UnsignedIntType); dt.format = DepthFormat; dt.minFilter = dt.magFilter = NearestFilter;
    this.ana = this.#hedef(w, h, { depthBuffer: true, depthTexture: dt, samples: k.msaa });
    this.a = this.#hedef(w, h); this.b = this.#hedef(w, h);
    this.hw = Math.round(w * k.hacim); this.hh = Math.round(h * k.hacim);
    this.h1 = this.#hedef(this.hw, this.hh); this.h2 = this.#hedef(this.hw, this.hh);
    this.yans = this.#hedef(w * k.yansima, h * k.yansima, { depthBuffer: true, generateMipmaps: false });
    this.mip = []; for (let i = 0, x = w / 2, y = h / 2; i < k.mip; i++, x /= 2, y /= 2) this.mip.push(this.#hedef(x, y));
    this.mipU = this.mip.slice(0, -1).map((m) => this.#hedef(m.width, m.height)); // büyütülen kat
    this.mipT = this.mip.slice(0, -1).map((m) => this.#hedef(m.width, m.height)); // toplam
    this.c1 = this.#hedef(w / 4, h / 4); this.c2 = this.#hedef(w / 4, h / 4);
    if (k.odak) { this.o1 = this.#hedef(w / 2, h / 2); this.o2 = this.#hedef(w / 2, h / 2); }
    ortak.tDerinlik.value = dt; ortak.uCozunurluk.value.set(w, h); yansimaUniform.tYansima.value = this.yans.texture;

    const der = { tDerinlik: ortak.tDerinlik, uTersVP: { value: this.tersVP }, uKam: { value: new Vector3() }, uYakinUzak: { value: this.yakinUzak } };
    this.der = der;
    this.g = {
      hacim: new Gecis(HACIM(k.adim, k.ortam), { ...der, ...isikUniform(), tGurultu: { value: this.gurultu }, uZaman: ortak.uZaman, uSis: { value: 0 }, uTavan: { value: 9 }, uKalin: { value: 1 }, uKare: { value: 0 }, uGolgeVar: { value: 0 }, uFenerVar: { value: 0 }, uFenerBas: { value: 0 }, uOrtam: { value: this.sis.ortam }, uUfuk: { value: this.sis.ufuk }, uSimsekRenk: { value: this.sis.simsek }, uFarGolge: ortak.uFarGolge, uFenerGolge: ortak.uFenerGolge, uFarMat: ortak.uFarMat, uFenerMat: ortak.uFenerMat, uZeminY: { value: 0 } }),
      bulanik: new Gecis(BULANIK, { ...der, t: { value: null }, yon: { value: new Vector2() } }),
      bilesim: new Gecis(BILESIM, { ...der, tSahne: { value: null }, tHacim: { value: null }, uHacimPx: { value: new Vector2(1 / this.hw, 1 / this.hh) } }),
      hareket: new Gecis(HAREKET, { ...der, t: { value: null }, uOncekiVP: { value: this.oncekiVP }, uArabaTers: { value: new Matrix4() }, uArabaOnceki: { value: this.arabaOnceki }, uGuc: { value: 0 } }),
      indir: new Gecis(INDIR, { t: { value: null }, px: { value: new Vector2() }, uIlk: { value: 0 } }),
      cikar: new Gecis(CIKAR, { t: { value: null }, px: { value: new Vector2() }, uAg: { value: 1 } }, { transparent: true, blending: NoBlending }),
      topla: new Gecis('varying vec2 vUv; uniform sampler2D a, b; uniform float g; void main(){ gl_FragColor = vec4(texture2D(a,vUv).rgb + texture2D(b,vUv).rgb*g, 1.); }', { a: { value: null }, b: { value: null }, g: { value: 1 } }),
      cizgi: new Gecis(CIZGI, { t: { value: null }, px: { value: new Vector2() }, uAdim: { value: 1 }, uEsik: { value: 0 } }),
      kopya: new Gecis(KOPYA, { t: { value: null } }),
      film: new Gecis(FILM, { tSahne: { value: null }, tBloom: { value: null }, tCizgi: { value: null }, tOdak: { value: null }, uCoz: { value: new Vector2(w, h) }, uZaman: ortak.uZaman, uKare: { value: 0 }, uOdakVar: { value: 0 },
        ...Object.fromEntries(['Poz', 'Bloom', 'Cizgi', 'Kroma', 'Vinyet', 'Gren', 'Doygun', 'Kontrast', 'Karar', 'Beyaz', 'Damla', 'Kan', 'Bukul', 'Titrek', 'Net'].map((a) => ['u' + a, { value: 0 }])), uGolgeR: { value: this.film.golgeR }, uParlakR: { value: this.film.parlakR }, uKanR: { value: this.film.kanR } }),
    };
    if (k.odak) {
      this.g.odakHazir = new Gecis(ODAK_HAZIR, { ...der, t: { value: null }, px: { value: new Vector2(1 / w, 1 / h) }, uOdak: { value: 5 }, uDiyafram: { value: 0 } });
      this.g.odak = new Gecis(`#define ORNEK ${k.odak}\n` + ODAK, { t: { value: null }, px: { value: new Vector2(2 / w, 2 / h) }, uYaricap: { value: 8 } });
    }
  }
  at() {
    if (!this.ana) return;
    this.ana.depthTexture.dispose();
    for (const x of [this.ana, this.a, this.b, this.h1, this.h2, this.yans, this.c1, this.c2, this.o1, this.o2, ...this.mip, ...this.mipU, ...this.mipT]) x?.dispose();
    for (const x of Object.values(this.g)) x.malzeme.dispose();
    this.o1 = this.o2 = null;
  }

  #yansima() {
    const c = this.kam, a = this.aynaKam, y = this.aynaY || 0; if (c.matrixWorld.elements[13] <= y + 0.02) return false; a.layers.set(this.aynaKat ?? KATMAN.YANSIMA);
    const p = new Vector3().setFromMatrixPosition(c.matrixWorld), ileri = new Vector3(0, 0, -1).transformDirection(c.matrixWorld), ust = new Vector3(0, 1, 0).transformDirection(c.matrixWorld);
    a.position.set(p.x, 2 * y - p.y, p.z); a.up.set(ust.x, -ust.y, ust.z); a.lookAt(p.x + ileri.x, 2 * y - p.y - ileri.y, p.z + ileri.z);
    a.near = c.near; a.far = c.far; a.updateMatrixWorld(); a.projectionMatrix.copy(c.projectionMatrix);
    yansimaUniform.uYansimaMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(a.projectionMatrix).multiply(a.matrixWorldInverse);
    // zemin altını kırp
    const d = new Plane(new Vector3(0, 1, 0), -y - 0.0).applyMatrix4(a.matrixWorldInverse), k = new Vector4(d.normal.x, d.normal.y, d.normal.z, d.constant), P = a.projectionMatrix.elements;
    const q = new Vector4((Math.sign(k.x) + P[8]) / P[0], (Math.sign(k.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); k.multiplyScalar(2 / k.dot(q));
    P[2] = k.x; P[6] = k.y; P[10] = k.z + 1 - 0.002; P[14] = k.w; a.projectionMatrixInverse.copy(a.projectionMatrix).invert();
    const gz = this.aynaGizle; if (gz) gz.visible = false; this.r.setRenderTarget(this.yans); this.r.clear(); this.r.render(this.sahne, a); if (gz) gz.visible = true; return true;
  }

  /** dt: hareket bulanıklığı için geçen süre; son: hedef (null = ekran) */
  ciz({ yansima = true, dt = 0, far = null, fener = null, fenerVar = false, son = null } = {}) {
    const r = this.r, c = this.kam, g = this.g, k = this.k; this.kare++;
    r.autoClear = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    c.updateMatrixWorld(); this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.tersVP.copy(this.vp).invert();
    this.der.uKam.value.setFromMatrixPosition(c.matrixWorld); this.yakinUzak.set(c.near, c.far);

    // gölge haritaları ana çizimde güncellenir; yansıma önceki kareninkini kullanır
    c.layers.set(KATMAN.OPAK); r.setRenderTarget(this.ana); r.setClearColor(0x000000, 1); r.clear();
    const yGuc = yansimaUniform.uYansimaGuc; const yv = yansima && k.yansima > 0;
    if (yv) { r.shadowMap.needsUpdate = false; const t = yGuc.value; if (!this.#yansima()) yGuc.value = 0; else yGuc.value = t || 1; r.shadowMap.needsUpdate = true; r.setRenderTarget(this.ana); } else yGuc.value = 0;
    r.render(this.sahne, c); yGuc.value = 1;
    ortak.uFarGolge.value = far?.shadow.map?.texture ?? null; if (far) ortak.uFarMat.value.copy(far.shadow.matrix);
    ortak.uFenerGolge.value = fener?.shadow.map?.texture ?? null; if (fener) ortak.uFenerMat.value.copy(fener.shadow.matrix);

    const s = this.sis, h = g.hacim.u;
    h.uSis.value = s.yogunluk; h.uTavan.value = s.tavan; h.uKalin.value = s.kalin; h.uKare.value = this.kare % 64; h.uGolgeVar.value = ortak.uFarGolge.value ? 1 : 0; h.uFenerVar.value = fenerVar && ortak.uFenerGolge.value ? 1 : 0; h.uZeminY.value = s.zeminY; h.uFenerBas.value = this.fenerBas || 0;
    g.hacim.ciz(r, this.h1);
    g.bulanik.u.t.value = this.h1.texture; g.bulanik.u.yon.value.set(1 / this.hw, 0); g.bulanik.ciz(r, this.h2);
    g.bulanik.u.t.value = this.h2.texture; g.bulanik.u.yon.value.set(0, 1 / this.hh); g.bulanik.ciz(r, this.h1);
    g.bilesim.u.tSahne.value = this.ana.texture; g.bilesim.u.tHacim.value = this.h1.texture; g.bilesim.ciz(r, this.a);

    // saydam katman: camlar, yağmur, sıçrama, parıltı
    r.shadowMap.needsUpdate = false; c.layers.set(KATMAN.SAYDAM); r.setRenderTarget(this.a); r.render(this.sahne, c);
    let ust = this.a, yedek = this.b; const degis = () => { const t = ust; ust = yedek; yedek = t; };
    if (k.hareket && dt > 0 && this.hareketGucu > 0) {
      const m = g.hareket.u; m.t.value = ust.texture; m.uArabaTers.value.copy(this.arabaMat).invert(); m.uGuc.value = Math.min(3, (this.hareketGucu / 48) / dt); g.hareket.ciz(r, yedek); degis();
    }
    if (this.onCam?.mesh.visible) { // ön cam damlaları arkadaki görüntüyü kırar
      g.kopya.u.t.value = ust.texture; g.kopya.ciz(r, yedek); this.onCam.u.tSahne.value = yedek.texture; c.layers.set(KATMAN.ONCAM); r.setRenderTarget(ust); r.render(this.sahne, c);
    }
    this.oncekiVP.copy(this.vp); this.arabaOnceki.copy(this.arabaMat);

    // bloom
    const ind = g.indir.u; let kaynak = ust;
    this.mip.forEach((m, i) => { ind.t.value = kaynak.texture; ind.px.value.set(1 / kaynak.width, 1 / kaynak.height); ind.uIlk.value = i === 0 ? 1 : 0; g.indir.ciz(r, m); kaynak = m; });
    let alt = this.mip[this.mip.length - 1];
    for (let i = this.mip.length - 2; i >= 0; i--) { // çadır süzgeciyle büyütüp topla
      const e = this.mipU[i]; g.cikar.u.t.value = alt.texture; g.cikar.u.px.value.set(1 / alt.width, 1 / alt.height); g.cikar.u.uAg.value = 1; g.cikar.ciz(r, e);
      g.topla.u.a.value = this.mip[i].texture; g.topla.u.b.value = e.texture; g.topla.u.g.value = 0.82; g.topla.ciz(r, this.mipT[i]); alt = this.mipT[i];
    }
    // anamorfik yatay çizgi
    const cz = g.cizgi.u; cz.t.value = this.mip[1].texture; cz.px.value.set(1 / this.mip[1].width, 1 / this.mip[1].height); cz.uAdim.value = 1.6; cz.uEsik.value = 1; g.cizgi.ciz(r, this.c1);
    cz.t.value = this.c1.texture; cz.px.value.set(1 / this.c1.width, 0); cz.uAdim.value = 7; cz.uEsik.value = 0; g.cizgi.ciz(r, this.c2);

    const od = k.odak && this.odak.diyafram > 0.004;
    if (od) {
      const a = g.odakHazir.u; a.t.value = ust.texture; a.uOdak.value = this.odak.mesafe; a.uDiyafram.value = this.odak.diyafram; g.odakHazir.ciz(r, this.o1);
      g.odak.u.t.value = this.o1.texture; g.odak.u.uYaricap.value = Math.max(3, this.h * 0.0125); g.odak.ciz(r, this.o2);
    }
    const f = g.film.u, d = this.film; f.tSahne.value = ust.texture; f.tBloom.value = alt.texture; f.tCizgi.value = this.c2.texture; f.tOdak.value = od ? this.o2.texture : null; f.uOdakVar.value = od ? 1 : 0; f.uKare.value = this.kare;
    f.uPoz.value = d.poz; f.uBloom.value = d.bloom; f.uCizgi.value = d.cizgi; f.uKroma.value = d.kroma; f.uVinyet.value = d.vinyet; f.uGren.value = d.gren; f.uDoygun.value = d.doygun; f.uKontrast.value = d.kontrast; f.uKarar.value = d.karar; f.uBeyaz.value = d.beyaz; f.uDamla.value = d.damla; f.uKan.value = d.kan; f.uBukul.value = d.bukul; f.uTitrek.value = d.titrek; f.uNet.value = d.net;
    g.film.ciz(r, son);
  }
}
