// Filmin saati. Görüntü (cekimler.js) ve ses (araclar/ses) aynı işaretlere bakar.
const sureler = [
  ['kus', 12.5, 'Yol'], ['arka', 11], ['teker', 5], ['pov', 5.6], ['gecis', 3.5], ['pov2', 3.9], ['radyo', 9, 'Bagaj'], ['kapak', 4.5], ['yolda', 3.6], ['savrulma', 7],
  ['inis', 14], ['bagajPov', 9], ['bagajIci', 5], ['izler', 6, 'Orman'], ['yanal', 13], ['fenerPov', 13], ['kacis', 2.9], ['kacisPov', 2.2], ['cukurGenel', 3.9, 'Çukur'], ['cukurPov', 16],
  ['kapanis', 8], ['kus2', 9, 'Üç gün sonra'], ['radyo2', 9.5], ['son', 13.4],
];
export const CEKIM = {}; export const BOLUMLER = [];
let t = 0;
for (const [ad, sure, bolum] of sureler) { CEKIM[ad] = { bas: +t.toFixed(3), sure, son: +(t + sure).toFixed(3) }; if (bolum) BOLUMLER.push({ ad: bolum, t: +t.toFixed(3) }); t += sure; }
export const SURE = +t.toFixed(3);
const a = (ad, s) => +(CEKIM[ad].bas + s).toFixed(3);

/** Sesin de kullandığı olay anları (sekans saniyesi) */
export const ISARET = {
  gecti: a('gecis', 2.02), simsekKus: a('kus', 7.2), simsekCukur: a('cukurGenel', 1.4), simsekKacis: a('kacis', 1.55), kacisBas: a('kacis', 0.25), donup: a('kacisPov', 0.62), takildi: a('kacisPov', 1.72), kapaklan: a('cukurGenel', 0.62),
  tak1: [a('radyo', 1.9), a('radyo', 3.7), a('radyo', 4.2)],
  dugme1: [a('radyo', 6.3), a('radyo', 8.0)],
  takKapak: [a('kapak', 0.7), a('kapak', 1.75), a('kapak', 2.55), a('kapak', 3.15), a('kapak', 3.6)],
  gorundu: a('yolda', 1.15), fren: a('yolda', 2.55), carpma: a('savrulma', 0), durdu: a('savrulma', 2.7), sondu: a('savrulma', 3.7),
  kapiAc: a('inis', 1.3), kapiKapa: a('inis', 3.4), adimInis: [a('inis', 3.2), a('inis', 9.4)],
  mandal: a('bagajPov', 0.8), kapakAc: [a('bagajPov', 1.0), a('bagajPov', 2.8)],
  adimYanal: [a('yanal', 0), a('yanal', 13)], simsekYanal: [a('yanal', 6.2), a('yanal', 9.6)],
  fisilti: a('fenerPov', 8.9), don: a('fenerPov', 9.7), yuzyuze: a('fenerPov', 12.05),
  fenerOlur: a('cukurPov', 4.6), simsek: [a('cukurPov', 6.6), a('cukurPov', 9.0), a('cukurPov', 11.0), a('cukurPov', 12.25)], darbe: a('cukurPov', 12.36),
  surukle: [a('cukurPov', 13.4), a('cukurPov', 15.8)], kapakVur: a('kapanis', 5.75),
  tak2: [a('radyo2', 1.7), a('radyo2', 3.4), a('radyo2', 3.85)], dugme2: [a('radyo2', 6.4), a('radyo2', 8.2)],
  simsekSon: a('son', 3.0), sonTak: a('son', 11.9),
};
