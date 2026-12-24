// Dokuları ekran kartında bir kez "pişirir": renk + yükseklikten normal haritası.
import { WebGLRenderTarget, ShaderMaterial, Mesh, BufferGeometry, BufferAttribute, OrthographicCamera, Scene, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter, SRGBColorSpace, NoColorSpace, Vector2 } from 'three';

const ucgen = new BufferGeometry();
ucgen.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
ucgen.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const kam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** Tam ekran geçiş */
export class Gecis {
  constructor(fragman, uniforms = {}, ek = {}) {
    this.malzeme = new ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: fragman, ...ek,
    });
    this.u = uniforms;
    this.sahne = new Scene(); this.sahne.matrixAutoUpdate = false;
    const m = new Mesh(ucgen, this.malzeme); m.frustumCulled = false; this.sahne.add(m);
  }
  ciz(renderer, hedef) { renderer.setRenderTarget(hedef); renderer.render(this.sahne, kam); }
}

// Döşenebilir (periyodik) gürültüler
export const PERIYODIK = /* glsl */ `
vec2 h22(vec2 p, vec2 per){ p = mod(p, per); vec3 a = fract(p.xyx*vec3(.1031,.1030,.0973)); a += dot(a, a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float h21(vec2 p, vec2 per){ return h22(p, per).x; }
float dg(vec2 p, vec2 per){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i,per),h21(i+vec2(1,0),per),f.x), mix(h21(i+vec2(0,1),per),h21(i+vec2(1,1),per),f.x), f.y); }
float kat(vec2 p, vec2 per){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*dg(p,per); p*=2.; per*=2.; a*=.5; } return s; }
// F1, F2, hücre kimliği
vec3 hucre(vec2 p, vec2 per, float s){ vec2 i=floor(p), f=fract(p); float a=9., b=9., k=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=mix(vec2(.5), h22(i+g,per), s); float d=length(g+o-f); if(d<a){b=a;a=d;k=h21(i+g+7.,per);} else if(d<b) b=d; } return vec3(a,b,k); }
`;

export function dokuPisir(renderer, boy, glsl, { guc = 2 } = {}) {
  const [w, h] = Array.isArray(boy) ? boy : [boy, boy];
  const hedef = (cs) => {
    const r = new WebGLRenderTarget(w, h, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false, colorSpace: cs });
    r.texture.anisotropy = 6; return r;
  };
  const renk = hedef(SRGBColorSpace), normal = hedef(NoColorSpace);
  const eski = renderer.getRenderTarget();
  const a = new Gecis(`varying vec2 vUv; ${PERIYODIK} ${glsl} void main(){ gl_FragColor = doku(fract(vUv)); }`);
  a.ciz(renderer, renk);
  // rgb: normal, a: pürüz
  const b = new Gecis(`varying vec2 vUv; uniform vec2 px; ${PERIYODIK} ${glsl}
    void main(){ vec2 e = px; vec2 u = fract(vUv); float h = doku(u).a;
      float dx = doku(fract(u+vec2(e.x,0.))).a - doku(fract(u-vec2(e.x,0.))).a, dy = doku(fract(u+vec2(0.,e.y))).a - doku(fract(u-vec2(0.,e.y))).a;
      vec3 n = normalize(vec3(-dx, -dy, ${(1 / guc).toFixed(4)})); gl_FragColor = vec4(n*.5+.5, h); }`, { px: { value: new Vector2(1 / w, 1 / h) } });
  b.ciz(renderer, normal);
  renderer.setRenderTarget(eski); a.malzeme.dispose(); b.malzeme.dispose();
  return { renk: renk.texture, normal: normal.texture };
}

export const KABUK_GLSL = /* glsl */ `
vec4 doku(vec2 uv){ // karaçam kabuğu: derin dikey çatlaklar, pul pul levhalar
  vec2 p = uv*vec2(7.,5.); p.x += (kat(uv*vec2(4.,3.), vec2(4.,3.))-.5)*1.1; p.y += (kat(uv*vec2(5.,4.)+3., vec2(5.,4.))-.5)*1.3;
  vec3 c = hucre(p, vec2(7.,5.), .95); float yar = smoothstep(.02,.26, c.y-c.x);
  float ince = kat(uv*vec2(36.,9.), vec2(36.,9.)); float h = yar*(.62+.38*ince) + .12*kat(uv*24., vec2(24.));
  vec3 r = mix(vec3(.020,.015,.012), mix(vec3(.115,.082,.062), vec3(.165,.128,.104), c.z), yar*(.45+.75*ince));
  float yosun = smoothstep(.52,.74, kat(uv*vec2(5.,3.)+1.7, vec2(5.,3.))); r = mix(r, vec3(.055,.075,.032)*(.6+ince), yosun*.55);
  return vec4(r, clamp(h,0.,1.)); }`;

export const ZEMIN_GLSL = /* glsl */ `
vec4 doku(vec2 uv){ // çürümüş yaprak, çam iğnesi, çamur
  float t = kat(uv*6., vec2(6.)); vec3 r = mix(vec3(.030,.021,.014), vec3(.070,.049,.031), t); float h = t*.35;
  for(int i=0;i<4;i++){ float k = 13.+float(i)*6.; vec2 q = uv*k + float(i)*vec2(3.,5.); vec2 per = vec2(k);
    vec2 g = floor(q), f = fract(q)-.5; vec2 s = h22(g+float(i)*17., per); float a = s.x*6.283; f -= (s-.5)*.35;
    vec2 l = vec2(cos(a)*f.x+sin(a)*f.y, -sin(a)*f.x+cos(a)*f.y); float g1 = abs(l.y)/(.17*max(.0,1.-pow(abs(l.x)/.42,2.))+.0001);
    float m = smoothstep(1.,.82,g1)*step(abs(l.x),.42)*step(.36,s.y);
    vec3 yap = mix(vec3(.095,.052,.022), mix(vec3(.17,.095,.035), vec3(.075,.050,.032), s.y), h21(g+3.,per)); yap *= .75+.35*smoothstep(.0,.05,abs(l.y));
    r = mix(r, yap, m*.92); h = mix(h, .45+.13*float(i)+.18*(1.-g1*.6), m); }
  for(int i=0;i<3;i++){ float k = 26.+float(i)*9.; vec2 q = uv*k; vec2 per = vec2(k); vec2 g=floor(q), f=fract(q)-.5; vec2 s=h22(g+float(i)*31.+5.,per);
    float a = s.x*3.1416; vec2 l = vec2(cos(a)*f.x+sin(a)*f.y,-sin(a)*f.x+cos(a)*f.y); float m = smoothstep(.030,.012,abs(l.y+.05*l.x*l.x))*step(abs(l.x),.46);
    r = mix(r, vec3(.15,.092,.045)*(.6+s.y*.7), m*.85); h = max(h, m*(.75+.2*s.y)); }
  return vec4(r, clamp(h,0.,1.)); }`;

export const ASFALT_GLSL = /* glsl */ `
vec4 doku(vec2 uv){
  vec3 a = hucre(uv*88., vec2(88.), 1.), b = hucre(uv*41.+.3, vec2(41.), 1.);
  float tas = smoothstep(.55,.12,a.x)*.7 + smoothstep(.5,.1,b.x)*.35; float lek = kat(uv*4., vec2(4.));
  vec2 c = uv*5. + (kat(uv*9.,vec2(9.))-.5)*.55; vec3 k = hucre(c, vec2(5.), 1.); float catlak = smoothstep(.035,.0,k.y-k.x)*smoothstep(.45,.62,kat(uv*3.+4.,vec2(3.)));
  vec3 r = mix(vec3(.030,.031,.034), vec3(.068,.067,.066), tas*(.45+.75*a.z)); r *= .72+.55*lek; r = mix(r, vec3(.010), catlak);
  return vec4(r, clamp(tas*.6+lek*.25-catlak*.7+.12,0.,1.)); }`;

export const AHSAP_GLSL = /* glsl */ `
vec4 doku(vec2 uv){ // yan yana eskimiş tahtalar
  float n = 5.; float x = uv.x*n; float id = floor(x), f = fract(x); vec2 k = h22(vec2(id,3.), vec2(n,9.));
  float lif = kat(vec2(uv.x*42., uv.y*3.+k.x*7.), vec2(42.,3.))*.6 + kat(vec2(uv.x*110., uv.y*6.+k.y*5.), vec2(110.,6.))*.4; float dalga = .5+.5*sin((uv.y*2.+kat(uv*vec2(6.,3.)+k.x*3.,vec2(6.,3.))*2.2+k.y*6.)*18.849);
  vec3 r = mix(vec3(.060,.043,.030), vec3(.155,.115,.080), lif*.75+.25*dalga)*(.65+.6*k.x); float ara = smoothstep(.0,.035,f)*smoothstep(1.,.965,f); float ek = abs(fract(uv.y*1.+k.y)-.5); float ucu = smoothstep(.0,.006,abs(ek-.25));
  float cv = min(length((vec2(f,fract(uv.y+k.y)*n)-vec2(.2,.35))), length((vec2(f,fract(uv.y+k.y)*n)-vec2(.8,.35)))); r *= mix(1.,.25,smoothstep(.05,.02,cv)); r *= mix(.12,1.,ara*ucu); float kir = kat(uv*5.+2.,vec2(5.)); r *= .6+.7*kir;
  return vec4(r, clamp((.35+.5*lif)*ara*ucu+.08*k.x,0.,1.)); }`;

export const TAS_GLSL = /* glsl */ `
vec4 doku(vec2 uv){ // harçlı moloz taş duvar
  vec2 p = uv*vec2(5.,7.); p += (vec2(kat(uv*4.,vec2(4.)),kat(uv*4.+2.,vec2(4.)))-.5)*.9; vec3 c = hucre(p, vec2(5.,7.), .75); float ic = smoothstep(.03,.17,c.y-c.x); float d = kat(uv*22.,vec2(22.)), i = kat(uv*7.+c.z*4.,vec2(7.));
  vec3 tas = mix(vec3(.080,.078,.072), vec3(.185,.172,.150), c.z)*(.55+.7*d)*(.75+.5*i); vec3 harc = vec3(.060,.054,.046)*(.6+.7*d); vec3 r = mix(harc, tas, ic); float yosun = smoothstep(.55,.75,kat(uv*3.+7.,vec2(3.))); r = mix(r, vec3(.040,.055,.024)*(.6+d), yosun*.6);
  return vec4(r, clamp(ic*(.45+.35*d+.2*c.z)+.12*d,0.,1.)); }`;

export const SAC_GLSL = /* glsl */ `
vec4 doku(vec2 uv){ // oluklu, paslı saç
  float d = .5+.5*sin(uv.x*6.28318*12.); float p = kat(uv*vec2(6.,4.),vec2(6.,4.))*.65+kat(uv*vec2(26.,14.),vec2(26.,14.))*.35; float ak = kat(vec2(uv.x*36.,uv.y*2.),vec2(36.,2.)); float pas = smoothstep(.40,.62,p*.75+ak*.32);
  vec3 r = mix(vec3(.115,.120,.122)*(.7+.5*ak), mix(vec3(.105,.046,.020),vec3(.185,.083,.032),p), pas); r *= .55+.55*d; return vec4(r, clamp(d*.75+pas*.12+.06*p,0.,1.)); }`;
