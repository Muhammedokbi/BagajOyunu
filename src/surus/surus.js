// Gece yolu: Yiğit'in arabayla gelişi, yan koltukta yedi kısa söz söyleyen Kadir. Yanındakinin Kadir olmadığı sonra anlaşılır. Sürüş fiziği, yol boyunca olaylar, motorun susması, kovalamaca ve varış.
// adim() çizimden bağımsızdır; sınama botu ekransız koşturur.
import { Vector3 } from 'three';
import { SurusSahne } from './sahne.js';
import { SON, SUSMA } from './yol.js';
import { clamp, lerp, smoothstep, gurultu3 } from '../yardimci/matematik.js';

const HIZ = 18.5, KACIS_SON = 2470, DUR = SON - 44; // m/s, m
export const TOMRUK = [[2000, -1], [2105, 1], [2210, -1], [2310, 1], [2405, -1]]; // [metre, kapalı şerit: 1 sağ, -1 sol]
const TABELA = [[470, 0], [1190, 0], [1758, 1]], KAYITLAR = [0, 440, 1150, SUSMA + 4, 2500], ESKI = { 980: 440, 1930: 1150, 3066: SUSMA + 4, 4400: 2500 }; // ESKI: 5,4 km'lik yoldan kalan kayıtlar
/** Aynadaki kırmızı ışık: başı, sonu, gücü */
const FLAS = [[3.46, 3.58, 0.55], [3.62, 3.67, 0.35], [3.92, 4.3, 1], [4.55, 4.96, 1.25]];
const yeni = (s) => ({ s, d: 1.55, psi: 0, v: 0, yon: 0, far: 0, uzun: false, farTitre: 0, fren: 0, ic: 0, gosterge: 0, silecek: 0, silecekAcik: 0, yatis: 0, dalis: 0, motor: 0, goz: { x: 0, y: 0, z: 0, r: 0 }, bak: { x: 0, y: 0 }, fov: 60, simsek: 0, karanlik: 1, yagmur: 1, sis: 1, gerilim: 0, karart: 1, beyaz: 0, kan: 0, ayna: true, isilti: [], nokta: [] });

export class Surus {
  constructor(oyun) { this.o = oyun; this.g = new SurusSahne(oyun.dunya); this.acik = false; this.w = yeni(0); this.O = { acik: false }; this.t = 0; this.sozSira = []; this.sozSon = 0; this.v = Array.from({ length: 6 }, () => new Vector3()); }
  kur() { this.g.kur(); }
  get tomruk() { return TOMRUK; }

  basla(mesafe = 0, bitince = null) {
    const o = this.o; this.bitince = bitince || this.bitince; const m0 = ESKI[mesafe] ?? (mesafe || 0), bas = KAYITLAR.filter((k) => k <= m0 + 5).pop() || 0; this.w = yeni(bas); this.t = 0; this.sars = 0; this.O = { acik: false, evre: 0 }; this.kilit = null; this.mars = { t: 0, n: 0 }; this.asama = bas === SUSMA + 4 ? 'kacis' : bas > KACIS_SON ? 'son' : 'yol'; this.ara = 24; this.vur = 0; this.carp = {}; this.kaput = 0; this.kT = 0; this.goz2 = null; this.bakis = null; this.uyum = 1; this.sesT = 0; this.km = -1; this.zaman = []; this.bitti = false; this.ogrendi = false; this.simsekT = 9; this.kadirVar = bas < 1562;
    const w = this.w; if (bas) { w.motor = 1; w.far = 1; w.gosterge = 1; w.silecekAcik = 1; w.v = 9; } this.#olaylar(); while (this.oi < this.olay.length && this.olay[this.oi][0] < bas) this.oi++; if (!this.acik) this.g.gir(o.canavar); this.acik = true; this.sozSira = []; this.sozSon = 0; o.durum = 'surus'; o.yonetmen.sifirla(); o.arayuz.sahne(false); this.#hedef(true); if (bas === SUSMA + 4) this.#kacis(); if (!bas) this.#sonra(1.3, () => { this.bakis = { x: -1.42, y: -0.16, fov: 58, son: this.t + 2.9 }; w.ic = 0.7; this.#sonra(0.5, () => this.#soyle('yig17')); this.#sonra(2.75, () => this.#soyle('kad1')); this.#sonra(3.1, () => { w.ic = 0; }); });
  }
  cik() { if (!this.acik) return; this.acik = false; this.g.cik(); this.o.sesler.muzik(null); this.o.arayuz.ipucu(null); }
  /** Duraklatma menüsünden: doğrudan arabanın yanına */
  gec() { if (!this.acik) return; this.cik(); this.bitince?.(); }
  #sonra(s, f) { this.zaman.push([this.t + s, f]); }
  /** Sözler birbirini kesmez: öncekinin bitmesini bekler. Kayıtlar uzarsa da sıra bozulmaz */
  #soyle(id) { const o = this.o; if (this.sozSira.length || this.sozSon > o.t) { this.sozSira.push(id); return; } this.sozSon = o.t + o.soyle(id) + 0.2; }
  #sozAdim() { const o = this.o; if (this.sozSira.length && o.t >= this.sozSon) { const q = this.sozSira.shift(); if (typeof q === 'function') q(); else this.sozSon = o.t + o.soyle(q) + 0.2; } }
  /** Konuşma bitince yapılacak iş */
  #sozdenSonra(f) { if (this.sozSira.length || this.sozSon > this.o.t) this.sozSira.push(f); else f(); }
  #kaydet(m) { this.o.d.surus = m; this.o.kaydet(); }

  /** Yolun metresine bağlı olaylar */
  #olaylar() {
    const o = this.o, S = o.sesler, w = this.w; this.oi = 0; const e = (m, f) => this.olay.push([m, f]); this.olay = [];
    e(45, () => this.#soyle('yol1')); e(135, () => this.#soyle('yig1')); e(205, () => this.#soyle('merkez1')); e(300, () => this.#soyle('yig2')); e(355, () => this.#soyle('merkez2')); e(440, () => this.#kaydet(440)); e(475, () => this.#soyle('yol2')); e(568, () => this.#soyle('yig3')); e(648, () => this.#soyle('kad2')); e(676, () => this.#soyle('yol3')); e(806, () => this.#soyle('yig4')); e(850, () => this.#soyle('yig18')); e(900, () => this.#soyle('kad3')); e(928, () => this.#soyle('yig19')); e(962, () => this.#soyle('kad4')); e(820, () => { this.goz2 = { s: 905, d: -5.4 }; });
    // yol kenarında bekleyen Bertuğ
    e(930, () => { this.O = { acik: true, tur: 'otostop', s: 1022, d: 4.15, yon: Math.PI / 2 + 0.35, evre: 0 }; }); e(1008, () => { S.cal('vurus', 0.4); w.gerilim = 0.5; }); e(1021, () => this.#soyle('yol4')); e(1085, () => { this.O.acik = false; }); e(1088, () => this.#soyle('kad5')); e(1116, () => this.#aynaAyarla()); e(1119, () => this.#soyle('yig5')); e(1176, () => this.#soyle('kad6'));
    e(1150, () => this.#kaydet(1150)); e(1232, () => this.#soyle('yig6')); e(1284, () => this.#soyle('kad7')); e(1320, () => this.#soyle('yol5')); e(1424, () => this.#soyle('yig7')); e(1462, () => { w.farTitre = 0.55; this.#sonra(0.8, () => { w.farTitre = 0; }); });
    // yan koltuk: Erdem "Kadir burada" der; koltuktaki, ışık titreyince Bertuğ olur, sonra koltuk boş kalır
    const dikil = () => { if (w.s > 1740 || this.O.s === 1759.4) return; this.O = { acik: true, tur: 'dur', s: 1759.4, d: 5.05, yon: Math.PI, evre: 0 }; w.farTitre = 0.3; }; /* üçüncü tabelanın dibinde durur */
    e(1488, () => this.#soyle('yol6')); e(1562, () => this.#sozdenSonra(() => {
      this.bakis = { x: this.o.dunya.en < 1 ? -1.9 : -1.5, y: -0.06, fov: this.o.dunya.en < 1 ? 58 : 50, son: this.t + 3.9 }; /* dik telefonda koltuk ekranın dışında kalmasın */ w.ic = 0.9; w.gerilim = 0.6; this.#sonra(1.05, () => { w.farTitre = 1; w.ic = 0; S.cal('tik1', 0.9); this.kadirVar = false; });
      this.#sonra(1.4, () => { w.farTitre = 0; w.ic = 1.5; w.gerilim = 1; this.sars = 0.8; this.O = { acik: true, tur: 'yan', arabada: true, x: -0.335, y: -0.485, z: -0.13, yon: 0, evre: 0 }; S.cal('vurus2', 1); S.cal('ciglik2', 0.55); });
      this.#sonra(2.55, () => { w.farTitre = 1; w.ic = 0; }); this.#sonra(2.85, () => { if (this.O.tur === 'yan') this.O.acik = false; w.farTitre = 0; w.ic = 0.9; }); this.#sonra(4.1, () => { w.ic = 0; }); this.#sonra(3.5, () => this.#soyle('yig8')); this.#sonra(2.95, dikil);
    }));
    // üçüncü tabela
    e(1702, () => { if (this.O.tur !== 'yan' || !this.O.acik) dikil(); }); e(1748, () => { S.cal('vurus', 0.7); w.gerilim = 0.8; }); e(1790, () => { this.O.acik = false; w.farTitre = 0.5; });
    e(SUSMA, () => this.#sus());
    e(KACIS_SON, () => { this.O.acik = false; this.asama = 'son'; S.muzik(null); S.o('ciglik_uzak', this.#arka(18), 1); w.gerilim = 0.1; this.#hedef(true); }); e(2500, () => this.#kaydet(2500)); e(2530, () => this.#soyle('yol7')); e(2610, () => this.#soyle('yig11'));
    // yolun ortasında
    e(2690, () => { this.O = { acik: true, tur: 'dur', s: 2776, d: w.d, yon: Math.PI, evre: 0, kovala: true }; }); e(2755, () => { w.gerilim = 0.9; }); e(2773, () => { S.cal('ciglik', 1); S.cal('cam_vur', 1); w.beyaz = 0.55; this.sars = 1.6; this.O = { acik: true, tur: 'dur', s: 2774, d: w.d, yon: 0, evre: 0 }; w.kan = 0.25; }); e(2830, () => { this.O.acik = false; });
    e(2845, () => this.#soyle('yol8')); e(DUR - 34, () => { this.kilit = { fren: 0.34 }; }); this.olay.sort((a, b) => a[0] - b[0]);
  }
  /** Yiğit aynaya uzanır: aynada önce kendisi, ayna dönünce arka koltuk. Kırmızı ışığın ilkinde koltuk boş, ikincisinde Bertuğ orada, üçüncüsünde ensede */
  #aynaAyarla() {
    const w = this.w, S = this.o.sesler, dik = this.o.dunya.en < 1, O = (z, y) => { this.O = { acik: true, tur: 'arka', arabada: true, aynada: true, x: -0.02, y, z, yon: 0, evre: 0 }; }; if (this.O.acik) this.O.acik = false; this.aynaT = this.t; this.bakis = { x: -0.695, y: 0.095, fov: dik ? 36 : 23, son: this.t + 5.1, tam: true }; w.ic = 0.5; w.gerilim = 0.3;
    this.#sonra(1.72, () => S.cal('tik1', 0.5)); this.#sonra(2.0, () => S.cal('tik1', 0.8)); this.#sonra(2.52, () => S.cal('tik1', 0.45)); this.#sonra(2.9, () => { w.ic = 0; w.gerilim = 0.6; });
    this.#sonra(3.46, () => S.cal('vurus', 0.35)); this.#sonra(3.9, () => { O(-0.86, -0.44); w.gerilim = 0.9; S.cal('vurus2', 0.8); }); this.#sonra(4.31, () => { this.O.acik = false; }); this.#sonra(4.54, () => { O(-0.4, -0.415); w.gerilim = 1; this.sars = 0.7; S.cal('vurus2', 1); S.cal('ciglik2', 0.55); }); this.#sonra(4.97, () => { if (this.O.aynada) this.O.acik = false; }); this.#sonra(5.5, () => { w.gerilim = 0.2; });
  }
  #arka(m) { const p = this.g.yol.nokta(Math.max(0, this.w.s - m), this.w.d, {}); return { x: p.x, y: 1, z: p.z }; }
  #hedef(ses) { const o = this.o, w = this.w, k = Math.ceil((DUR - w.s) / 100) / 10, m = this.asama === 'sustu' ? 'Motoru yeniden çalıştırın' : this.asama === 'kaput' ? 'Fren! Düşürün onu!' : this.asama === 'kacis' ? 'Durmayın! Tomruklardan kaçın!' : !w.motor && w.s < 5 ? 'Kontağı çevirin' : `Yoldaki araca gidin (${k.toFixed(1).replace('.', ',')} km)`; if (m !== this.hm) { this.hm = m; o.arayuz.hedef([m], !ses); } }

  // --- motorun susması: üç deneme, her şimşekte biraz daha yakın ---
  #sus() { const w = this.w, S = this.o.sesler; this.asama = 'sustu'; w.motor = 0; w.farTitre = 1; S.cal('motor_sus', 1); this.#sonra(0.7, () => { w.far = 0; w.farTitre = 0; w.gosterge = 0; w.silecekAcik = 0; w.karanlik = 0.62; S.muzik(null); }); this.mars = { t: 0, n: 0 }; this.#sonra(3.4, () => this.#soyle('yig9')); this.#hedef(true); }
  #simsek(ara, d = 0.3) { const w = this.w; w.simsek = 1; this.o.sesler.cal('gok_yakin', 0.9); this.O = { acik: true, tur: 'dur', s: w.s + ara, d: d + w.d * 0.7, yon: Math.PI, evre: 0 }; w.ic = 0; this.#sonra(0.62, () => { if (this.O.tur === 'dur') this.O.acik = false; }); }
  #marsAdim(dt, bas) {
    const m = this.mars, w = this.w, o = this.o, S = o.sesler, ilk = w.s < 5; const hazir = ilk || w.v < 0.5; o.arayuz.ipucu(hazir && !w.motor ? { ad: 'Kontağı çevirin', tus: 'E', tut: true, oran: m.t / (ilk ? 1.1 : 1.6) } : null); if (!hazir) return; if (!bas) { m.t = 0; m.ses = false; return; } if (m.dinlen > this.t) return; if (!m.ses) { m.ses = true; S.cal('mars', 0.9); } m.t += dt;
    if (ilk) { if (m.t > 1.1) this.#calis(); return; } if (m.n === 2 && m.t > 0.75 && !m.yuz) { m.yuz = true; w.simsek = 1; S.cal('cam_vur', 1); S.cal('ciglik2', 1); this.sars = 1.5; w.gerilim = 1; this.O = { acik: true, tur: 'cam', arabada: true, x: 1.31, y: -0.55, z: -0.02, yon: -Math.PI / 2 - 0.1, evre: 0 }; this.bakis = { x: 1.3, y: -0.02, fov: 54, son: this.t + 1.0 }; w.ic = 0.6; this.#sonra(0.6, () => { w.ic = 0; }); }
    if (m.t > 1.6) { m.t = 0; m.ses = false; m.n++; m.dinlen = this.t + 0.9; if (m.n === 1) this.#simsek(17); else if (m.n === 2) this.#simsek(6.4, 0.2); else this.#calis(); }
  }
  #calis() { const w = this.w, S = this.o.sesler; w.motor = 1; w.far = 1; w.gosterge = 1; w.silecekAcik = 1; w.karanlik = 1; S.cal('motor_ac', 1); this.o.arayuz.ipucu(null); this.mars.t = 0; this.mars.ses = false; if (w.s > 5) { this.O.acik = false; this.#kaydet(SUSMA + 4); this.#sonra(0.5, () => this.#kacis()); } else { this.#ogret(); this.#hedef(true); } }
  #ogret() { const o = this.o; if (this.ogrendi) return; this.ogrendi = true; o.ogret('surmek', 'Araba', 'W ile gaza, S ile frene basın. A sola, D sağa döndürür.', 'Sol tarafta parmağı yukarı kaydırıp gaz verin, aşağı çekip fren yapın, yana kaydırıp dönün.', 'RT ile gaza, LT ile frene basın. Sol çubukla dönün.'); this.#sonra(9, () => o.ogret('uzun', 'Uzun far', 'F ile uzun farı açıp kapatın.', 'Fener düğmesiyle uzun farı açıp kapatın.')); }

  // --- kovalamaca ---
  #kacis() { this.asama = 'kacis'; this.ara = 28; this.vur = 0; this.kT = 0; this.O = { acik: true, tur: 'kos', geri: true, yon: 0, evre: 0 }; this.o.sesler.muzik('kovalama'); this.aynaGerek = true; this.w.gerilim = 0.6; this.#sonra(1.4, () => this.#soyle('yig10')); this.#hedef(true); }
  #kacisAdim(dt, fren) {
    const w = this.w, o = this.o, S = o.sesler, z = o.zor.hiz;
    if (this.asama === 'kaput') { this.kaput += dt; w.gerilim = 1; if ((this.simK = (this.simK ?? 0) - dt) < 0) { this.simK = 0.7 + Math.random() * 0.8; w.simsek = 0.95; } // şimşek onu camda gösterir
      if ((this.sesT -= dt) < 0) { this.sesT = 0.8; S.cal('cam_vur', 0.9); this.sars = Math.max(this.sars, 0.6); } if (fren > 0.4 && w.v < 7) { S.cal('ciglik2', 1); w.ic = 0; this.O = { acik: true, tur: 'kos', geri: true, yon: 0, evre: 0 }; this.asama = 'kacis'; this.ara = 26; this.vur = 0; this.#hedef(true); return; } if (this.kaput > 5.2 / z) this.#yakalan(); return; }
    // önce yavaş açılır: hemen gaza basan kurtulur
    this.kT += dt; this.ara = Math.min(28, this.ara + (w.v - (12.6 + (this.ara > 20 ? 1.6 : 0)) * z * Math.min(1, 0.42 + this.kT * 0.075)) * dt); w.gerilim = lerp(w.gerilim, clamp(1.05 - this.ara / 26, 0.35, 1), 1 - Math.exp(-dt * 2)); this.O.evre += dt * 13;
    if (this.ara < 3) { this.ara = Math.max(1.4, this.ara); this.vur += dt; if ((this.sesT -= dt) < 0) { this.sesT = 0.75; S.cal('teneke', 1); this.sars = Math.max(this.sars, 0.7); } if (this.vur > 2.1) { this.asama = 'kaput'; this.kaput = 0; this.O = { acik: true, tur: 'kaput', arabada: true, x: 0.2, y: 0.47, z: 1.9, yon: Math.PI, evre: 0 }; w.ic = 0.55; S.cal('carpma', 1); this.sars = 1.6; this.#soyle('yig13'); this.#hedef(true); } } else this.vur = Math.max(0, this.vur - dt * 0.6);
  }
  #yakalan() { const w = this.w, o = this.o; this.asama = 'yakalandi'; o.d.yakalanma++; o.sesler.cal('yakalandi', 1); o.sesler.muzik(null); w.gerilim = 1; this.sars = 2; this.kilit = { fren: 1 }; this.O = { acik: true, tur: 'yuz', arabada: true, x: 0.33, y: -0.44, z: 0.8, yon: Math.PI, evre: 0 }; this.bakis = { x: 0.02, y: 0.06, fov: 42, son: this.t + 2.4 }; /* ön cama yapışır */ w.far = 0; w.ic = 1.7; this.#sonra(1.1, () => { w.karart = 1; }); this.#sonra(2.2, () => { this.basla(SUSMA + 4); o.bildir('Yeniden', 'Yavaşlamayın! Yetişiyor! Kaputa çıkarsa frene basın.'); }); }

  adim(dt, g) {
    const w = this.w, o = this.o, S = o.sesler, K = this.kilit; this.t += dt; if (this.zaman.length) { const l = this.zaman; this.zaman = []; for (const z of l) if (z[0] <= this.t) z[1](); else this.zaman.push(z); } if (!this.acik) return; this.#sozAdim();
    if (g.vur.has('fener') && w.motor) { w.uzun = !w.uzun; S.cal('tik1', 0.6); }
    const gaz = K || !w.motor ? 0 : Math.max(clamp(g.y), g.kos ? 1 : 0), fren = K ? K.fren : Math.max(clamp(-g.y), g.nefes ? 1 : 0), dir = K ? 0 : clamp(g.x, -1, 1);
    w.bak.x = clamp(w.bak.x + g.yaw, -2.3, 2.3); w.bak.y = clamp(w.bak.y + g.pitch, -0.7, 0.6); if (Math.abs(g.yaw) + Math.abs(g.pitch) > 1e-4) this.bakT = 0; else if ((this.bakT = (this.bakT || 0) + dt) > 0.9 && w.v > 3 && !(this.bakis?.tam && this.t < this.bakis.son)) { const k = Math.exp(-dt * 2.2); w.bak.x *= k; w.bak.y *= k; }
    if (this.bakis) { const b = this.bakis, k = 1 - Math.exp(-dt * (this.t < b.son ? 5.5 : 4)), a = this.t < b.son; if (a && w.v > 2) w.d += (1.5 - w.d) * (1 - Math.exp(-dt * 0.9)); w.bak.x += ((a ? b.x : 0) - w.bak.x) * k; w.bak.y += ((a ? b.y : 0) - w.bak.y) * k; b.f = (b.f ?? 60) + ((a ? b.fov : 60) - (b.f ?? 60)) * k; w.psi *= Math.exp(-dt * 1.5); if (!a && b.f > 58) this.bakis = null; }
    if (!w.motor && !this.bitti && this.asama !== 'yakalandi') this.#marsAdim(dt, g.kullan || g.y > 0.5);
    // boyuna ve enine hareket
    const ken = smoothstep(2.9, 3.7, Math.abs(w.d)); w.v += (gaz * 3.4 * (1 - (w.v / HIZ) ** 2) - 0.035 * w.v - (w.motor && !gaz ? 0.5 : 0) - (w.motor ? 0 : 1.5) - fren * 8.4 * Math.min(1, w.v / 1.2) - ken * 0.32 * w.v) * dt; if (w.v < 0 || (w.v < 0.02 && !gaz)) w.v = 0;
    const kap = this.bakis && this.t < this.bakis.son ? 0 : this.g.yol.viraj(w.s); // bakış başka yerdeyken araba yolu kendi izler
     w.yon += (dir - w.yon) * (1 - Math.exp(-dt * (dir ? 4 : 6))); const r = Math.min(w.v * 0.2, 6.6 / Math.max(w.v, 3)); w.psi += (-w.yon * r - kap * w.v - w.psi * 0.5 * Math.min(1, w.v / 8)) * dt; w.psi = clamp(w.psi, -0.6, 0.6); if (K) { w.psi *= Math.exp(-dt * 2); w.d += (1.55 - w.d) * (1 - Math.exp(-dt * 0.8)); }
    const yan = -w.v * Math.sin(w.psi); w.d += yan * dt; w.s += w.v * Math.cos(w.psi) * dt;
    if (Math.abs(w.d) > 4.6) { const y = Math.sign(w.d); w.d = 4.6 * y; if (Math.abs(yan) > 0.7) { w.v *= 0.62; this.sars = Math.max(this.sars, 0.4 + Math.abs(yan) * 0.35); if ((this.sesK || 0) < this.t) { this.sesK = this.t + 0.7; S.cal('carpma', clamp(Math.abs(yan) / 4, 0.35, 1)); } } w.psi = y * 0.05; }
    if (ken > 0.4 && w.v > 4 && (this.sesK2 || 0) < this.t) { this.sesK2 = this.t + 0.22; S.cal('adim_toprak', 0.5 * ken); this.sars = Math.max(this.sars, 0.18 * ken); }
    for (const [m, y] of TOMRUK) if (!this.carp[m] && Math.abs(w.s - m) < 2.0) { if (y * w.d > -0.5) { this.carp[m] = true; w.v *= 0.22; this.sars = 1.7; S.cal('carpma', 1); this.ara = Math.min(this.ara, 9); } }
    // olaylar
    while (this.oi < this.olay.length && this.olay[this.oi][0] <= w.s) { this.olay[this.oi++][1](); if (!this.acik || this.asama === 'yakalandi') return; }
    if (this.asama === 'kacis' || this.asama === 'kaput') this.#kacisAdim(dt, fren);
    if (this.O.kovala && w.s < 2773) this.O.d = lerp(this.O.d, w.d, 1 - Math.exp(-dt * 3));
    if (w.s > 60 && this.asama === 'yol' && w.v < 0.6 && !w.motor === false && !K) { this.bosT = (this.bosT || 0) + dt; if (this.bosT > 14) { this.bosT = 0; S.o('o_adim', this.#arka(6), 1); w.gerilim = 0.5; } } else this.bosT = 0;
    // varış
    if (K && w.v < 0.25 && !this.bitti && w.s > DUR - 60) { this.bitti = true; w.v = 0; S.cal('motor_sus', 1); w.motor = 0; this.#sonra(0.8, () => { w.far = 0; w.gosterge = 0; w.silecekAcik = 0; }); this.#sonra(1.5, () => this.#soyle('yig12')); this.#sonra(4.6, () => { this.karar = true; }); this.#sonra(6.4, () => { this.cik(); this.bitince?.(); }); }
    // yavaş değişenler
    const y = (a, b, h) => lerp(a, b, 1 - Math.exp(-dt * h)); w.karart = y(w.karart, this.karar || this.asama === 'yakalandi' && w.karart > 0.99 ? 1 : 0, this.karar ? 2.6 : 1.4); if (!this.bitti && !this.karar) this.karar = false; w.beyaz = y(w.beyaz, 0, 4); w.kan = y(w.kan, 0, 0.5); w.fren = y(w.fren, fren > 0.05 ? 1 : 0, 16); w.simsek = y(w.simsek, 0, 5.5); if (this.asama === 'yol' || this.asama === 'son') w.gerilim = y(w.gerilim, w.farTitre * 0.3, 0.7); w.yatis = y(w.yatis, -w.yon * w.v * 0.0019, 5); w.dalis = y(w.dalis, fren * 0.022 * clamp(w.v / 5) - gaz * 0.008, 6); w.yagmur = y(w.yagmur, this.asama === 'son' ? 0.35 : 1, 0.25); w.sis = y(w.sis, 1 + 0.22 * Math.sin(w.s * 0.004) + (this.asama === 'son' ? 0.15 : 0), 0.4);
    if (w.silecekAcik || (w.silecek % 1) > 0.02) w.silecek += dt / (w.v > 9 ? 1.2 : 1.55); if (Math.floor(w.silecek * 2) !== this.sil) { this.sil = Math.floor(w.silecek * 2); if (w.silecekAcik) S.cal('silecek', 0.5); }
    if ((this.simsekT -= dt) < 0 && this.asama !== 'sustu') { this.simsekT = 14 + Math.random() * 22; w.simsek = 0.55 + Math.random() * 0.4; this.#sonra(0.6 + Math.random() * 1.6, () => S.cal('gok_uzak', 0.8)); }
    this.sars *= Math.exp(-dt * 2.8); this.#hedef(false); S.surus?.({ devir: w.motor ? this.#devir(gaz) : 0, hiz: w.v, ken, ic: 1, radyo: this.asama === 'yol' && w.gosterge && w.farTitre < 0.2 ? 0.5 : 0 });
  }
  #devir(gaz) { const w = this.w, k = [0, 5, 9.5, 14, 30], i = w.v < 5 ? 0 : w.v < 9.5 ? 1 : w.v < 14 ? 2 : 3, u = (w.v - k[i]) / (k[i + 1] - k[i]), h = 0.55 + u * 0.75 + gaz * 0.12; this.dv = lerp(this.dv || 0.5, w.v < 1 ? 0.5 + gaz * 0.5 : h, 0.08); return this.dv; }

  // --- görüntü ---
  gorunum(dt) {
    const w = this.w, G = this.g, t = this.t, D = this.o.dunya, s = this.sars + w.v * 0.004, a = this.o.ayar.sarsinti === false ? 0.3 : 1; w.goz.x = gurultu3(t * 3.1, 3, 1) * 0.004 * (1 + s * 9) * a + w.yon * 0.022 * clamp(w.v / 10); w.goz.y = gurultu3(t * 6.3, 7, 1) * 0.0035 * (1 + s * 12) * a; w.goz.z = -w.dalis * 1.1; w.goz.r = (gurultu3(t * 4.4, 11, 1) * 0.02 * s + w.yon * 0.012 * clamp(w.v / 10)) * a; w.fov = this.bakis?.f ?? lerp(w.fov, 60 + w.v * 0.3, 0.05); { const q = this.O, on = q.acik && !q.arabada && !q.geri && q.s > w.s && Math.abs(q.d) < 3.3 ? q.s - w.s : q.acik && q.tur === 'kaput' ? 9 : 99; this.uyum = lerp(this.uyum || 1, clamp(Math.pow(on / 30, 1.5), 0.05, 1), 0.12); w.uyum = this.uyum; } w.ayna = D.kaliteAd !== 'dusuk' || !!this.aynaGerek;
    // yol eşyası
    G.tabela.forEach((l) => { l.visible = false; }); for (const [m, k] of TABELA) if (m > w.s - 30 && m < w.s + 130) { const p = G.yol.nokta(m, 4.7, {}), l = G.tabela[k]; l.visible = true; l.position.set(p.x, -0.1, p.z); l.rotation.set(0.02, p.a + Math.PI - 0.1, 0.03); } let n = 0; for (const [m, y] of TOMRUK) if (n < 3 && m > w.s - 25 && m < w.s + 140) { const p = G.yol.nokta(m, y * 3.45, {}), l = G.tomruk[n++]; l.visible = true; l.position.set(p.x, 0.27, p.z); l.rotation.set(0, p.a + 0.12 * y, 0); } for (; n < 3; n++) G.tomruk[n].visible = false;
    // ışıltılar: yol kenarındaki gözler ve varıştaki dörtlüler
    w.isilti = []; w.nokta = []; if (this.goz2 && w.s < this.goz2.s - 13) { const p = G.yol.nokta(this.goz2.s, this.goz2.d, {}), k = smoothstep(80, 45, this.goz2.s - w.s) * (Math.sin(t * 2.3) > -0.93 ? 1 : 0); for (const i of [0, 1]) w.isilti.push({ p: this.v[i].set(p.x + i * 0.075, 0.62, p.z), r: { r: 0.75, g: 1, b: 0.35 }, g: k * w.far * 0.9, b: 0.075 }); }
    if (w.s > SON - 215) { const y = ((t * 1.35) % 1) < 0.5 ? 1 : 0, p = G.yol.nokta(SON, 1.2, {}); for (const i of [0, 1]) { this.v[2 + i].set(p.x + Math.cos(p.a) * (i ? 0.6 : -0.6), 0.72, p.z - Math.sin(p.a) * (i ? 0.6 : -0.6)); w.isilti.push({ p: this.v[2 + i], r: { r: 1, g: 0.42, b: 0.05 }, g: y * 1.5, b: 0.5 }); } w.nokta.push({ p: this.v[4].set(p.x, 0.8, p.z), r: [y * 0.9, y * 0.36, y * 0.05] }); }
    { /* aynayı ayarlama: önce kendi yüzü, sonra arka koltuk; kırmızı ışık üç kez çakar */
      const y = G.ayna, a = this.aynaT === undefined ? -1 : t - this.aynaT, e = (x, b, h) => x + (b - x) * (1 - Math.exp(-dt * h)), sg = smoothstep; y.var = a >= 0 && a < 5.3; y.yakin = a > 4.4; y.bak = e(y.bak, a > 0.55 && a < 5.0 ? 1 : 0, 9);
      y.ac = a < 0 || a > 5.3 ? 0 : a < 1.98 ? sg(0, 0.18, a) : 1 - (0.86 * sg(1.98, 2.52, a) + 0.2 * sg(2.5, 2.78, a) - 0.06 * sg(2.8, 2.98, a)); y.el = a < 0 ? 0 : sg(1.18, 1.72, a) * (1 - sg(2.98, 3.42, a)); y.kav = sg(1.66, 1.9, a) * (1 - sg(2.84, 3.04, a));
      y.kir = 0; for (const [b, s2, g] of FLAS) if (a >= b && a < s2) y.kir = g * (0.8 + 0.2 * Math.sin((a - b) * 88)); w.fren = y.var ? Math.min(1, y.kir) : w.fren; if (y.var) w.ayna = true; if (a > 5.6) this.aynaT = undefined; G.aynaPoz(t);
    }
    G.guncelle(w, t, dt); if (G.ayna.var) G.yigitPoz(t); G.kadirPoz(this.kadirVar); this.#oPoz(t, dt); /* bedenler arabadan sonra: yoksa bir kare geride kalırlar */
  }
  /** O'nun sürüşteki duruşları */
  #oPoz(t, dt) {
    const q = this.O, F = this.g.F, w = this.w; F.kok.visible = !!q.acik; if (F.kafa && q.tur !== 'arka') { F.kafa.ac = q.acik && ['kaput', 'yuz', 'cam', 'kos'].includes(q.tur) ? 0.8 : 0.1; F.kafa.korku = 0.8; } if (!q.acik) return; F.sifirla(); q.evre += dt * 2; const A = this.g.D.devriye, sar = gurultu3(t * 23, 4, 1), tik = gurultu3(Math.floor(t * 7) * 0.91, 2, 3);
    if (q.arabada) { this.v[5].set(q.x, q.y, q.z).applyMatrix4(A.kabin.matrixWorld); F.kok.position.copy(this.v[5]); F.kok.rotation.set(0, A.kok.rotation.y + q.yon, 0); } else { const s = q.geri ? w.s - this.ara - 3.2 : q.s, p = this.g.yol.nokta(Math.max(0, s), q.geri ? w.d * 0.7 + Math.sin(t * 0.9) * 0.7 : q.d, {}); F.kok.position.set(p.x, q.geri || Math.abs(q.d) < 3.3 ? -0.03 : -0.08, p.z); F.kok.rotation.set(0, p.a + q.yon, 0); }
    const K = F.kemik; switch (q.tur) {
      case 'otostop': F.uzan('R', -0.62, 1.28, 0.32, [-0.3, -1, -0.2], 1); F.don('bas', 0.25, -0.35 + sar * 0.05, 0.55); F.don('gogus', 0.12, 0, 0.05); break;
      case 'dur': F.don('gogus', 0.14, 0, 0.04); F.don('boyun', 0.12, 0, 0.2); F.don('bas', 0.18 + tik * 0.1, sar * 0.06, 0.6); F.don('kolS', -0.05, 0, 0.08); F.don('kolR', 0.03, 0, -0.08); break;
      case 'yan': F.don('kalca', -0.1, 0, 0); for (const y of ['S', 'R']) { F.don('bacak' + y, -1.36, y === 'S' ? 0.14 : -0.14, 0); F.don('diz' + y, 1.35, 0, 0); } F.don('gogus', 0.16, 0.36, 0); F.don('boyun', -0.08, 0.5, 0.05); F.don('bas', -0.06 + tik * 0.05, 0.66 + sar * 0.05, 0.22); F.uzan('S', 0.3, 1.14, 0.32, [0.6, -1, -0.2], 1); F.uzan('R', -0.13, 0.98, 0.31, [-1, -0.6, -0.1], 1); break;
      case 'arka': { /* arka koltukta, aynaya bakar; yakındayken iki koltuğun arasından uzanır */ const yk = q.z > -0.6 ? 1 : 0; F.don('kalca', -0.1 + 0.3 * yk, 0, 0); for (const y of ['S', 'R']) { F.don('bacak' + y, -1.36 - 0.3 * yk, y === 'S' ? 0.14 : -0.14, 0); F.don('diz' + y, 1.35, 0, 0); } F.don('gogus', 0.12, 0, 0); F.don('boyun', -0.02 - 0.2 * yk, 0, 0.1); F.don('bas', 0.1 - 0.16 * yk + tik * 0.04, sar * 0.05, 0.3 - 0.12 * yk); F.uzan('S', 0.2, 0.98, 0.3, [0.8, -0.6, -0.1], 1); F.uzan('R', -0.2, 0.98, 0.3, [-0.8, -0.6, -0.1], 1); if (F.kafa) { F.kafa.ac = yk ? Math.min(1, (F.kafa.ac || 0) + dt * 5) : 0.15; F.kafa.korku = 1.5; } break; }
      case 'cam': case 'yuz': F.don('gogus', 0.22, 0, 0); F.don('boyun', -0.3, 0, 0.08); F.don('bas', -0.42 + tik * 0.12, sar * 0.2, 0.28); { const cm = q.tur === 'yuz'; F.uzan('S', 0.27, cm ? 1.56 : 1.5, cm ? 0.2 : 0.3, [1, -0.6, 0], 1); F.uzan('R', -0.27, cm ? 1.6 : 1.56, cm ? 0.19 : 0.3, [-1, -0.6, 0], 1); } break;
      case 'kaput': K.kalca.position.y = 0.6; F.don('kalca', 1.3, sar * 0.04, 0); F.don('gogus', 0.05, sar * 0.08, 0); F.don('boyun', -0.8, 0, 0.1); F.don('bas', -0.72 + tik * 0.16, sar * 0.22, 0.32); for (const [y, s] of [['S', 1], ['R', -1]]) { F.don('bacak' + y, -1.45, 0, s * 0.42); F.don('diz' + y, 1.75, 0, 0); } F.uzan('S', 0.36, 0.72 + tik * 0.03, 0.98, [1, 0.5, 0], 1); F.uzan('R', -0.34, 0.8 - tik * 0.03, 0.98, [-1, 0.5, 0], 1); break;
      case 'kos': { const v = q.evre * 1.0; K.kalca.position.y = 0.56 + Math.sin(v * 2) * 0.05; F.don('kalca', 1.32, Math.sin(v) * 0.16, 0); F.don('gogus', 0.1, 0, 0); F.don('boyun', -0.75, 0, 0); F.don('bas', -0.6, tik * 0.3, 0.3 + sar * 0.1); for (const [y, s] of [['S', 1], ['R', -1]]) { const k = Math.sin(v) * s; F.don('bacak' + y, -1.5 + k * 0.6, 0, s * 0.24); F.don('diz' + y, 1.55 - k * 0.45, 0, 0); F.don('kol' + y, -1.35 - k * 0.72, 0, s * 0.2); F.don('on' + y, -0.35 - Math.max(0, k) * 0.7, 0, 0); } break; }
    }
    F.kok.updateMatrixWorld(true);
  }
  ciz(dt) { this.g.ciz(dt); }
}
