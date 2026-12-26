// Theatre.js köprüsü: proje durumunu yükler, sayfaları ve nesneleri tanımlar, değerleri dünyaya aktarır.
import { VARSAYILAN } from './varsayilan.js';
import { SURE } from './zaman.js';

const { core } = window.Theatre;
const { types: T } = core;

const SECENEK = {
  'kamera.cerceve': { dunya: 'Dünya', araba: 'Araba', kabin: 'Kabin', yol: 'Yol (vinç)', yer: 'Yol kenarı (sabit)' }, 'kamera.hedefCerceve': { '': 'Kamera ile aynı', dunya: 'Dünya', araba: 'Araba', kabin: 'Kabin', yol: 'Yol', yer: 'Yol kenarı' },
  'adam.mod': { serbest: 'Serbest', orman: 'Orman rotası', araba: 'Araba çevresi', surucu: 'Sürücü' }, 'bertug.mod': { serbest: 'Serbest', takip: 'Adamı takip', surucu: 'Sürücü' }, 'bertug.kol': { serbest: 'Yanda', kurek: 'Kürek', kapak: 'Bagaj kapağı' },
  'el.tur': { adam: 'Eldivenli', cin: 'Bertuğ' }, 'fener.mod': { serbest: 'Serbest', el: 'Adamın elinde', kamera: 'Kamerada' }, 'fener.cerceve': { dunya: 'Dünya', araba: 'Araba' },
};
const AD = { kamera: 'Kamera', araba: 'Araba', hava: 'Hava', adam: 'Adam', bertug: 'Bertuğ', el: 'Eller', kurek: 'Kürek', fener: 'El feneri', renk: 'Renk ve film', ad: 'Film adı' };
const ETIKET = { x: 'konum x', y: 'konum y', z: 'konum z', hx: 'hedef x', hy: 'hedef y', hz: 'hedef z', fov: 'görüş açısı', egim: 'eğim', sarsinti: 'sarsıntı', odak: 'odak (m)', diyafram: 'diyafram', yakin: 'yakın düzlem', hareket: 'hareket bulanıklığı', menzil: 'çizim menzili', yol: 'yoldaki yer (m)', serit: 'şerit', yon: 'yön', hiz: 'hız (m/sn)', kapak: 'bagaj kapağı', kapi: 'sürücü kapısı', far: 'farlar', farTitreme: 'far titremesi', stop: 'stop lambası', icAydinlatma: 'iç aydınlatma', dugme: 'ses düğmesi', silecek: 'silecek evresi', simsek: 'şimşek', aynadaki: 'aynadaki yüz', yildirim: 'yıldırım', sis: 'sis yoğunluğu', ortam: 'gece ışığı', huzme: 'huzme gücü', pozlama: 'pozlama', karartma: 'karartma', kan: 'kan', damla: 'mercekte damla' };
const ARALIK = { fov: [8, 110], diyafram: [0, 2], sarsinti: [0, 4], kapak: [0, 1], kapi: [0, 1], far: [0, 2], stop: [0, 1], fren: [0, 1], simsek: [0, 2], sis: [0, 0.12], karartma: [0, 1], kan: [0, 1], damla: [0, 1], yaklas: [0, 1], kaldir: [0, 2] };

export const YAZI_VARSAYILAN = { ust: '', ustOpak: 0, alt: '', altOpak: 0, baslik: 0, jenerik: 0 };

function propYap(ad, deger) {
  const c = {};
  for (const p in deger) {
    const v = deger[p], s = SECENEK[`${ad}.${p}`], label = ETIKET[p] ?? p;
    if (s) c[p] = T.stringLiteral(v, s, { label }); else if (typeof v === 'string') c[p] = T.string(v, { label });
    else c[p] = T.number(v, { label, ...(ARALIK[p] ? { range: ARALIK[p] } : {}), nudgeMultiplier: Math.abs(v) < 0.1 ? 0.001 : 0.01 });
  }
  return c;
}

export class Film {
  /** durum: stüdyodan ya da araclar/durum-uret.mjs'den gelen JSON */
  constructor(durum, ad = 'Bagaj') {
    this.proje = core.getProject(ad, { state: durum });
    this.surucu = core.createRafDriver({ name: 'Bagaj kare sürücüsü' });
    this.sayfa = this.proje.sheet('Film'); this.acilis = this.proje.sheet('Açılış');
    this.deger = {}; this.acilisDeger = {}; this.nesne = {}; this.yazi = { ...YAZI_VARSAYILAN };
    for (const ad in VARSAYILAN) {
      const c = propYap(ad, VARSAYILAN[ad]);
      (this.nesne[ad] = this.sayfa.object(AD[ad], c)).onValuesChange((v) => { this.deger[ad] = v; }, this.surucu);
      this.acilis.object(AD[ad], c).onValuesChange((v) => { this.acilisDeger[ad] = v; }, this.surucu);
    }
    this.sayfa.object('Yazılar', propYap('yazi', YAZI_VARSAYILAN)).onValuesChange((v) => { this.yazi = v; }, this.surucu);
    this.sure = SURE;
  }
  get hazir() { return this.proje.ready; }
  get konum() { return this.sayfa.sequence.position; }
  set konum(t) { this.sayfa.sequence.position = Math.max(0, Math.min(this.sure - 0.001, t)); }
  sesBagla(source, audioContext, destinationNode) { return this.sayfa.sequence.attachAudio({ source, audioContext, destinationNode }); }
  oynat() { return this.sayfa.sequence.play({ rafDriver: this.surucu, range: [0, this.sure], iterationCount: 1 }); }
  duraklat() { this.sayfa.sequence.pause(); }
  acilisDongu() { this.acilis.sequence.play({ rafDriver: this.surucu, iterationCount: Infinity }); }
  acilisDur() { this.acilis.sequence.pause(); }
  tik(ms) { this.surucu.tick(ms); }
}
