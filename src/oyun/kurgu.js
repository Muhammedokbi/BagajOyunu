// Çekim listesini Theatre.js proje durumuna (state) çeviren küçük derleyici.
// Çıktı, Theatre Studio'nun dışa aktardığı dosyayla aynı biçimdedir; stüdyoda açılıp elle düzenlenebilir.
export const YUM = { // [x1,y1,x2,y2]
  l: [1 / 3, 1 / 3, 2 / 3, 2 / 3], io: [0.42, 0, 0.58, 1], i: [0.5, 0, 0.9, 0.7], o: [0.12, 0.4, 0.4, 1], ani: [0.7, 0, 0.9, 0.3], yay: [0.25, 0.9, 0.35, 1], agir: [0.65, 0, 0.35, 1],
};

export class Kurgu {
  constructor(varsayilan) { this.v = varsayilan; this.iz = {}; this.uzunluk = 0; }
  #kok(o, p) { return (this.iz[o] ??= {})[p] ??= []; }
  /**
   * Bir çekim ekler. sabit: { kamera:{...}, araba:{...} } o çekim boyunca geçerli değerler.
   * hareket: { 'kamera.x': [[0,1],[3,2,'io']], ... } zamanlar çekimin başına göre; üçüncü eleman o kareye VARIŞ yumuşatması.
   */
  cekim({ bas, sure }, sabit, hareket = {}) {
    for (const o in this.v) for (const p in this.v[o]) {
      const h = hareket[`${o}.${p}`], d = sabit[o]?.[p] ?? this.v[o][p], l = this.#kok(o, p);
      if (h) h.forEach(([t, deger, y], i) => { if (i === 0 && t > 0) l.push({ t: bas, d: h[0][1], y: null }); l.push({ t: +(bas + t).toFixed(4), d: deger, y: i || t > 0 ? y || 'io' : null }); });
      else l.push({ t: bas, d, y: null });
    }
    this.uzunluk = Math.max(this.uzunluk, bas + sure);
  }
  /** Çekimlerden bağımsız iz (yazılar gibi) */
  serbest(o, p, kareler) { this.iz[o] ??= {}; this.iz[o][p] = kareler.map(([t, d, y], i) => ({ t, d, y: i ? y || null : null })); }

  derle() {
    const byObject = {}, statik = {}; let no = 0;
    for (const o in this.iz) {
      const trackData = {}, trackIdByPropPath = {};
      for (const p in this.iz[o]) {
        let l = this.iz[o][p].slice().sort((a, b) => a.t - b.t);
        // çekim sınırındaki kesmeyi netleştir: aynı ana denk gelen iki kareden ilki azıcık öne alınır
        l = l.filter((k, i) => !(i && k.y === null && l[i - 1].d === k.d && (!l[i + 1] || l[i + 1].y === null)));
        for (let i = 1; i < l.length; i++) if (l[i].t - l[i - 1].t < 0.0015) l[i - 1].t = +(l[i].t - 0.01).toFixed(4);
        if (l.length === 1) { if (l[0].d !== this.v[o]?.[p]) (statik[o] ??= {})[p] = l[0].d; continue; }
        const id = `iz${(++no).toString(36).padStart(3, '0')}`;
        trackIdByPropPath[JSON.stringify([p])] = id;
        trackData[id] = { type: 'BasicKeyframedTrack', __debugName: `${o}:${JSON.stringify([p])}`, keyframes: l.map((k, i) => {
          const gel = k.y ? YUM[k.y] : YUM.io, n = l[i + 1], git = n?.y ? YUM[n.y] : YUM.io, metin = typeof k.d !== 'number';
          return { id: `${id}k${i.toString(36)}`, position: k.t, connectedRight: !!(n && n.y) && !metin, handles: [gel[2], gel[3], git[0], git[1]], type: metin ? 'hold' : 'bezier', value: k.d };
        }) };
      }
      byObject[o] = { trackData, trackIdByPropPath };
    }
    return { byObject, statik, uzunluk: +this.uzunluk.toFixed(3) };
  }
}

/** Birden çok sayfayı tek Theatre projesi durumunda toplar */
export function projeDurumu(sayfalar) {
  const sheetsById = {};
  for (const ad in sayfalar) { const d = sayfalar[ad].derle(); sheetsById[ad] = { staticOverrides: { byObject: d.statik }, sequence: { subUnitsPerUnit: 30, length: d.uzunluk, type: 'PositionalSequence', tracksByObject: d.byObject } }; }
  return { sheetsById, definitionVersion: '0.4.0', revisionHistory: ['bagaj-kurgu-1'] };
}
