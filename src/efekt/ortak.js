// Bütün malzemelerin ve efekt geçişlerinin paylaştığı değerler.
import { Vector2, Vector3, Vector4, Matrix4, Color } from 'three';

// Çizim katmanları: sis bileşiminden önce / sonra / yansımada / ön cam
export const KATMAN = { OPAK: 0, SAYDAM: 1, YANSIMA: 2, ONCAM: 3 };

export const ortak = {
  uZaman: { value: 0 },          // sekans zamanı; durdurulunca yağmur havada asılı kalır
  uYagmur: { value: 1 },
  uSimsek: { value: 0 },
  uOrtam: { value: new Color(0.03, 0.04, 0.055) }, // sisin gece ışığı
  tDerinlik: { value: null },
  uCozunurluk: { value: new Vector2(1, 1) },
  // farlar
  uFarPoz: { value: [new Vector3(), new Vector3()] },
  uFarYon: { value: new Vector3(0, 0, 1) },
  uFarRenk: { value: new Color(0, 0, 0) },
  uFarMat: { value: new Matrix4() },
  uFarGolge: { value: null },
  // el feneri
  uFenerPoz: { value: new Vector3(0, -50, 0) },
  uFenerYon: { value: new Vector3(0, 0, 1) },
  uFenerRenk: { value: new Color(0, 0, 0) },
  uFenerMat: { value: new Matrix4() },
  uFenerGolge: { value: null },
  uFenerKoni: { value: new Vector2(0.94, 0.985) }, // dış ve iç koni kosinüsü
  // stop lambaları
  uStopPoz: { value: new Vector3(0, -50, 0) },
  uStopSag: { value: new Vector3(1, 0, 0) },
  uStopRenk: { value: new Color(0, 0, 0) },
  // sis içinde hale yapan serbest ışıklar (fişek, ateş, lamba)
  uNoktaPoz: { value: [new Vector3(0, -99, 0), new Vector3(0, -99, 0), new Vector3(0, -99, 0)] },
  uNoktaRenk: { value: [new Color(0, 0, 0), new Color(0, 0, 0), new Color(0, 0, 0)] },
  // yağmur almayan hacimler (çatı altı): ters matris ve yarı boy
  uKuruTers: { value: [new Matrix4(), new Matrix4()] }, uKuruBoy: { value: [new Vector3(), new Vector3()] },
  // rüzgâr
  uRuzgar: { value: new Vector4(0.6, 0, 0.3, 1) },
};

/** Yağmur, su sıçraması ve sis için ortak, gölgesiz ışık hesabı */
export const ISIK_GLSL = /* glsl */ `
uniform vec3 uFarPoz[2]; uniform vec3 uFarYon; uniform vec3 uFarRenk;
uniform vec3 uFenerPoz; uniform vec3 uFenerYon; uniform vec3 uFenerRenk; uniform vec2 uFenerKoni;
uniform vec3 uStopPoz; uniform vec3 uStopSag; uniform vec3 uStopRenk; uniform vec3 uNoktaPoz[3]; uniform vec3 uNoktaRenk[3];
vec3 noktaIsik(vec3 p){ vec3 t=vec3(0.); for(int i=0;i<3;i++){ vec3 d=p-uNoktaPoz[i]; t+=uNoktaRenk[i]/(dot(d,d)+.12); } return t; }
float farKoni(vec3 yon){
  float c = dot(yon, uFarYon);
  float h = smoothstep(.80, .985, c);
  // alçak ışık: üst yarı daha çabuk kesilir
  float yuk = yon.y - uFarYon.y;
  return h * mix(1., smoothstep(.24, -.02, yuk), .72) * (0.35 + 1.65 * smoothstep(.93, .999, c));
}
vec3 farIsik(vec3 p){
  vec3 t = vec3(0.);
  for(int i=0;i<2;i++){ vec3 d = p - uFarPoz[i]; float r2 = dot(d,d); float r = sqrt(r2); t += farKoni(d/r) / (r2 + .35); }
  return t * uFarRenk;
}
vec3 fenerIsik(vec3 p){
  vec3 d = p - uFenerPoz; float r2 = dot(d,d); float c = dot(d/sqrt(r2), uFenerYon);
  float k = smoothstep(uFenerKoni.x, uFenerKoni.y, c);
  return uFenerRenk * (k*k*.85 + .15*smoothstep(uFenerKoni.x-.05, uFenerKoni.x+.02, c)) / (r2 + .12);
}
vec3 stopIsik(vec3 p){
  vec3 a = p - uStopPoz - uStopSag, b = p - uStopPoz + uStopSag;
  return uStopRenk * (1./(dot(a,a)+.05) + 1./(dot(b,b)+.05));
}
`;
export const isikUniform = () => ({
  uFarPoz: ortak.uFarPoz, uFarYon: ortak.uFarYon, uFarRenk: ortak.uFarRenk,
  uFenerPoz: ortak.uFenerPoz, uFenerYon: ortak.uFenerYon, uFenerRenk: ortak.uFenerRenk, uFenerKoni: ortak.uFenerKoni,
  uStopPoz: ortak.uStopPoz, uStopSag: ortak.uStopSag, uStopRenk: ortak.uStopRenk,
  uNoktaPoz: ortak.uNoktaPoz, uNoktaRenk: ortak.uNoktaRenk,
});

/** Saydam geçişteki malzemeler derinliği elle sınar */
export const DERINLIK_GLSL = /* glsl */ `
uniform highp sampler2D tDerinlik;
void derinlikSina(){ if (gl_FragCoord.z > texelFetch(tDerinlik, ivec2(gl_FragCoord.xy), 0).r + 1e-6) discard; }
`;
