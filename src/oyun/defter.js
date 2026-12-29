// Yiğit'in cep defteri: ölümlerden ve duvardaki işaretlerden sonra çıkar, yazı ile karakalem çizim gözün önünde belirir; oyun o sırada durur.
// Yazılan sayfalar kayıtta tutulur (d.defter), haritadaki Defter sekmesinden yeniden okunur.
import { Group, Mesh, PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, Vector3 } from 'three';
import { sembolCiz } from './dehliz.js';
import { elKoy, elModeli } from './el.js';
import { HATIRA } from './metinler.js';
import { rastgele, clamp, lerp, smoothstep } from '../yardimci/matematik.js';

export const SW = 1024, SH = 1366;
/* defter küçültülüp göze yaklaştırılır: görüntüsü aynıdır, önündeki ağaç ya da duvar sayfanın içinden geçmez */ const YAK = 0.36;
const KALEM = '#25222a', yazi = (px) => `600 ${px}px "Caveat","Barlow Condensed",cursive`, ISARET = { goz: 'göz', su: 'su', alev: 'alev', ay: 'ay' };
const olu = (d, ad) => d.bayrak['olu_' + ad];
/** Sayfalar: d kayıttır. resim: gorsel/defter/<ad>.webp, m: yazı */
export const SAYFA = {
  erdem: () => ({ ad: 'Erdem', yer: 'Telsiz', resim: 'erdem', m: ['Merkezde, telsizin başında o var. Sesi bütün gece yanımda.', '"Sabaha kadar uyumam" dedi.'] }),
  kadir: () => ({ ad: 'Kadir', yer: 'Karaçam yolu', resim: 'kadir', m: ['Yol boyunca yan koltukta oturdu. Konuştu, "Önüne bak" dedi.', 'Erdem "Kadir burada, karşımda uyuyor" deyince başımı çevirdim. Koltuk boştu.'] }),
  devrim: () => ({ ad: 'Devrim', yer: 'Kulübe', resim: 'devrim', m: ['Üç gece tek başına dayanmış. Kapıyı bana o açtı.', 'Dolaptan çekip aldı onu. Yatağın altından baktım, kıpırdayamadım. Son gördüğü bendim.'] }),
  alperen: () => ({ ad: 'Alperen', yer: 'Kamp', resim: 'alperen', m: ['Dört çiviyi söken oydu. Pişmandı, söyleyemedi.', '"Ateş sönmesin, yeter" diyordu. Ateş hiç sönmedi.'] }),
  surucu: () => ({ ad: 'Ömer', yer: 'Değirmen', resim: 'surucu', m: ['Bagajdan sağ çıkardım sanmıştım.', '"Gidin hadi, ben burada beklerim" dedi. Çark hâlâ dönüyor, o da onunla.'] }),
  ozan: () => ({ ad: 'Ozan', yer: 'Yangın kulesi', resim: 'ozan', m: ['Üç gün aşağı inmedi. Sesler kesilince bir bakayım dedi.', 'Kolundan tutmalıydım. On beş metre düştü.'] }),
  berk: () => ({ ad: 'Berk', yer: 'Mezarlık', resim: 'berk', m: ['"Burada toprak bile dinliyor" demişti. Haklıymış.', 'Toprağın üstünde yalnız eli kaldı.'] }),
  ahmet: (d) => ({ ad: 'Ahmet', yer: 'Trafo', resim: 'ahmet', m: olu(d, 'ahmet')?.bagaj ? ['Kafesten çıkardım, kurtuldu sanmıştım. Kulübeye varamamış.', 'Onu bagajda buldum. Elinde hâlâ kontrol kalemi vardı.'] : ['Kabloların sırasını ben karıştırdım.', 'Bedelini kafesin içinde o ödedi. Bunu kimseye anlatamam.'] }),
  mehdi: () => ({ ad: 'Mehdi', yer: 'Atölye', resim: 'mehdi', m: ['En gencimizdi. O, içeride onun sesiyle konuşurken kendisi dışarıda kapıyı yumrukluyordu.', '"Ben üşümüyorum!" diye bağırıyordu. Kapıyı geç açtık.'] }),
  okbi: () => ({ ad: 'Okbi', yer: 'Atölye', resim: 'okbi', m: ['Usta. Son sözü "Durmayın, yakın onu!" oldu.', 'Durmadım.'] }),
  isaretler: (d) => ({ ad: 'Taş kapı', yer: 'Zindan', isaret: d, m: Object.keys(ISARET).every((t) => d.bayrak['oyma_' + t]) ? ['Dördü de tamam. Bu sırayla basacağım.'] : ['Duvardaki işaretlerin altında noktalar var. Nokta sayısı, basma sırası.'] }),
  hatiralar: (d) => ({ ad: 'Bertuğ', yer: '1938-1961', resim: 'bertug', hatira: d, m: ['Eskiden o da insanmış. Üç şeyi ormanda kalmış.'] }),
  ipuclari: (d) => ({ ad: 'Unutma', yer: '', m: (d.not2 || []).map((q) => '- ' + q) }),
};
const satirla = (g, m, en) => { const l = []; for (const p of m) { let s = ''; for (const k of p.split(' ')) { const y = s ? s + ' ' + k : k; if (g.measureText(y).width > en && s) { l.push(s); s = k; } else s = y; } if (s) l.push(s); l.push(null); } l.pop(); return l; };

export class Defter {
  constructor(oyun) {
    this.o = oyun; this.kuy = []; this.sakinT = 0; this.resim = {}; for (const ad of ['devrim', 'alperen', 'surucu', 'ozan', 'berk', 'ahmet', 'okbi', 'mehdi', 'bertug']) { const i = new Image(); i.decoding = 'async'; i.src = `./gorsel/defter/${ad}.webp`; this.resim[ad] = i; }
    const c = (this.tuval = document.createElement('canvas')); c.width = SW; c.height = SH; this.g = c.getContext('2d'); this.mas = document.createElement('canvas'); this.mas.width = 640; this.mas.height = 768; this.doku = new CanvasTexture(c); this.doku.colorSpace = SRGBColorSpace; this.doku.anisotropy = 8; this.#model();
  }
  /** Elde tutulan bloknot: karton sırt, sayfa destesi, tel sarmal, üstte yazılan sayfa; sağda kurşun kalem */
  #model() {
    const M = this.o.dunya.M, G = (this.kok = new Group()), k = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, ust = G) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; ust.add(m); return m; }, E = 0.15, B = 0.2;
    const yz = elModeli('yaz'), df = elModeli('defter');
    if (!df) { k(new BoxGeometry(E + 0.008, B + 0.008, 0.0025), new MeshStandardMaterial({ color: 0x3a2415, roughness: 0.7 }), 0, 0, -0.0085); k(new BoxGeometry(E, B, 0.007), new MeshStandardMaterial({ color: 0xb7a884, roughness: 0.95 }), 0, 0, -0.0038); } else G.add(df);
    const g = new PlaneGeometry(E, B, 14, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / E + 0.5, y = p.getY(i) / B + 0.5; p.setZ(i, 0.0004 + 0.010 * smoothstep(0.62, 1, x) * smoothstep(0.4, 0, y) + 0.0006 * (1 + Math.sin(x * 9)) * (1 - y)); /* desteye gömülmez */ } g.computeVertexNormals(); this.kagit = k(g, new MeshStandardMaterial({ map: this.doku, roughness: 0.92, envMapIntensity: 0.15, emissive: 0xffffff, emissiveMap: this.doku, emissiveIntensity: 0.16 }), 0, 0, 0);
    const tel = new TorusGeometry(0.0062, 0.0008, 6, 16); for (let i = 0; i < 15 && !df; i++) k(tel, M.krom, -E / 2 + 0.009 + (i * (E - 0.018)) / 14, B / 2 + 0.001, -0.0028, 0, Math.PI / 2);
    const kl = (this.kalem = new Group()), sari = new MeshStandardMaterial({ color: 0x8a6a12, roughness: 0.45 }); if (yz) { yz.scale.setScalar(0.9); kl.add(yz); } else { k(new CylinderGeometry(0.0036, 0.0036, 0.12, 6), sari, 0, 0.078, 0, 0, 0, 0, kl); k(new ConeGeometry(0.0036, 0.016, 12), new MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.8 }), 0, 0.0095, 0, Math.PI, 0, 0, kl); k(new ConeGeometry(0.0013, 0.0055, 8), new MeshStandardMaterial({ color: 0x141316, roughness: 0.4 }), 0, 0.0028, 0, Math.PI, 0, 0, kl); k(new CylinderGeometry(0.0038, 0.0038, 0.011, 12), M.pirinc, 0, 0.143, 0, 0, 0, 0, kl); const el = elKoy(kl, [0.004, 0.062, 0.006], [0, -1, 0.1], [0.75, -0.2, 0.62], true); el.scale.multiplyScalar(0.78); el.frustumCulled = false; } G.add(kl); this.uclu = !!yz;
    if (!df) { const sol = elKoy(G, [-0.074, -0.062, -0.014], [0.25, 0.95, 0.15], [-0.35, -0.85, 0.42]); sol.scale.multiplyScalar(0.86); sol.frustumCulled = false; } G.visible = false; this.o.eller.kok.add(G); this.kp = new Vector3(); this.isik = this.o.dunya.lamba({ poz: new Vector3(0, -99, 0), renk: 0xffdfb4, guc: 0, menzil: 1.7, hale: 0, titrek: 0, oncelik: 90 }); /* sayfanın ve ellerin üstüne vuran fener yansıması */
  }
  get d() { return this.o.d; }
  /** Sayfayı deftere ekler ve sıraya koyar. sessiz: çıkmadan yazılır */
  ekle(id, { sessiz = false, hemen = false, yeni = null } = {}) { const l = (this.d.defter ??= []); if (!l.includes(id)) l.push(id); if (sessiz || this.o.oto) return; if (!this.kuy.some((q) => q.id === id)) this.kuy.push({ id, yeni }); else this.kuy.find((q) => q.id === id).yeni = yeni; if (hemen) this.sakinT = 9; }
  /** Bulmaca ipucu: sessizce "Unutma" sayfasına yazılır */
  ipucu(m) { const l = (this.d.not2 ??= []), k = m.split(':')[0]; const i = l.findIndex((q) => q.split(':')[0] === k); if (i >= 0) l[i] = m; else l.push(m); this.ekle('ipuclari', { sessiz: true }); this.o.sesler.cal('kalem', 0.4); this.o.bildir('Deftere yazıldı', m); }
  sifirla() { this.kuy = []; this.sakinT = 0; this.a = null; this.kok.visible = false; this.isik.guc = 0; }
  /** Ortalık sakinleşince sıradaki sayfa açılır */
  bekle(dt) {
    const o = this.o; if (!this.kuy.length || o.oto) return; const c = o.canavar, O = o.oyuncu, G = o.gorev, k = G.kul; const sakin = o.durum === 'oyun' && !o.konusuyorMu && !o.olum.av && !o.olum.om && !c.sahnede && (!c.var || (c.uzak() > 20 && c.durum !== 'kovala')) && !O.sak && !O.yuk && !G.kusat && !G.bs && !G.ao && !G.oz && !G.oko && !(k && (k.vuran || k.ic || k.sh || k.es)) && !o.yonetmen.sic && o.tutma <= 0 && !(o.silah.duaO > 0) && G.adimSimdi?.id !== 'yakBeden';
    this.sakinT = sakin ? this.sakinT + dt : Math.min(this.sakinT, 0); if (this.sakinT > 1.8) this.ac();
  }
  ac(bitince) { const q = this.kuy.shift(); if (!q) return bitince?.(); const o = this.o, s = SAYFA[q.id](this.d), n = s.m.join(' ').length; this.sakinT = 0; this.a = { ...q, t: 0, yaz: (s.resim ? 2.6 : 0) + (s.isaret ? 1.4 : 0) + clamp(n / 34, 1.4, 6), bitince, ses: 0 }; o.durum = 'defter'; o.arayuz.sahne(true, true, 'Geçin'); o.sesler.cal('kagit', 0.7); o.eller.tut(null); this.kok.visible = true; this.#cizim(0); }
  /** Boşluk ya da E: önce yazı tamamlanır, ikinci basışta defter kalkar */
  gec() { const a = this.a; if (!a || a.t < 0.35) return; const son = 0.55 + a.yaz; if (a.t < son) a.t = son; else if (a.t < son + 2.2) a.t = son + 2.2; }
  adim(dt, g) {
    const a = this.a, o = this.o; if (!a) { o.durum = 'oyun'; return; } a.t += dt; if (g.vur.has('kullan') || g.vur.has('nefes')) this.gec(); const u = clamp((a.t - 0.55) / a.yaz); if (u > 0 && u < 1 && (a.ses -= dt) < 0) { a.ses = 0.42 + Math.random() * 0.25; o.sesler.cal('kalem', 0.3 + Math.random() * 0.2, 0.9 + Math.random() * 0.25); }
    if (a.t < 0.55 + a.yaz + 2.2 + 0.4) return; this.a = null; this.kok.visible = false; this.isik.guc = 0; o.durum = 'oyun'; o.arayuz.sahne(false); o.kaydet(); const f = a.bitince; if (this.kuy.length && f) return this.ac(f); f?.();
  }
  /** Elin ve sayfanın görüntüsü (oyun.gorunum çağırır) */
  gorunum(t) {
    const a = this.a; if (!a) return; const son = 0.55 + a.yaz + 2.2, y = smoothstep(0, 0.5, a.t) * (1 - smoothstep(son, son + 0.36, a.t)), u = clamp((a.t - 0.55) / a.yaz), n = Math.floor(u * a.yaz * 30); if (n !== a.n) { a.n = n; this.#cizim(u); }
    const K = this.kok, en = Math.min(1, this.o.dunya.kam.aspect / 0.95); K.position.set(-0.012 + Math.sin(t * 0.9) * 0.0012, lerp(-0.34, -0.012, y) + Math.sin(t * 1.3) * 0.0016, lerp(-0.24, -0.236 / en, y)).multiplyScalar(YAK); K.scale.setScalar(YAK); { const c = this.o.dunya.kam; this.isik.poz.set(0.16, 0.2, 0.05).multiplyScalar(YAK).applyQuaternion(c.quaternion).add(c.position); this.isik.guc = 0.055 * YAK ** 1.7 * y; } K.rotation.set(-0.16 + (1 - y) * 0.7, 0.05, 0.035 + Math.sin(t * 0.7) * 0.004);
    const yz = u > 0 && u < 1, uc = yz ? this.uc : [SW * 1.3, SH * 0.86], w = (this.kl = lerp(this.kl ?? 0, yz ? 1 : 0, 0.18)), P = this.kp; if (a.t < 0.1) P.set(0.12, -0.12, 0.03); P.x = lerp(P.x, ((uc[0] / SW) - 0.5) * 0.15, yz ? 0.5 : 0.14); P.y = lerp(P.y, (0.5 - uc[1] / SH) * 0.2, yz ? 0.5 : 0.14); P.z = lerp(P.z, yz ? 0.0015 : 0.022, 0.3); this.kalem.position.copy(P); if (yz) this.kalem.position.z += Math.abs(Math.sin(t * 17)) * 0.0008; if (this.uclu) this.kalem.rotation.set(Math.sin(t * 11) * 0.014 * w, Math.sin(t * 9) * 0.012 * w, Math.sin(t * 15) * 0.022 * w); /* üç parmakla tutuş: el kalemle birlikte modelli, yalnız titrer */ else this.kalem.rotation.set(0.62, 0, -0.5 + Math.sin(t * 15) * 0.03 * w);
  }
  #cizim(u) { this.uc = this.sayfa(this.g, this.a.id, u, this.a.yeni) || this.uc || [SW * 0.4, 130]; this.doku.needsUpdate = true; }

  /** Sayfayı çizer; u: ne kadarı yazıldı. Kalemin ucunu [x, y] döndürür */
  sayfa(g, id, u = 1, yeni = null) {
    const d = this.d, s = SAYFA[id](d), r = rastgele([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0), ust = s.resim ? 0.5 : s.isaret ? 0.42 : 0; let uc = null; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    // kâğıt: sararmış, lekeli, soluk çizgili
    g.fillStyle = '#d6caa6'; g.fillRect(0, 0, SW, SH); for (let i = 0; i < 26; i++) { const x = r() * SW, y = r() * SH, q = 60 + r() * 260, l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, `rgba(${i % 3 ? '120,88,44' : '250,242,214'},${0.03 + r() * 0.05})`); l.addColorStop(1, 'rgba(120,88,44,0)'); g.fillStyle = l; g.fillRect(x - q, y - q, q * 2, q * 2); } g.strokeStyle = 'rgba(70,90,120,.13)'; g.lineWidth = 2; for (let y = 214; y < SH - 30; y += 71) { g.beginPath(); g.moveTo(0, y); g.lineTo(SW, y + 1); g.stroke(); } { const l = g.createLinearGradient(0, 0, 0, SH); l.addColorStop(0, 'rgba(40,24,8,.42)'); l.addColorStop(0.06, 'rgba(40,24,8,0)'); l.addColorStop(0.93, 'rgba(40,24,8,0)'); l.addColorStop(1, 'rgba(40,24,8,.3)'); g.fillStyle = l; g.fillRect(0, 0, SW, SH); }
    g.fillStyle = g.strokeStyle = KALEM; g.lineCap = g.lineJoin = 'round'; g.textBaseline = 'alphabetic';
    const yz = (m, x, y, px, v, eg = 0) => { const n = Math.round(m.length * clamp(v)); if (n <= 0) return; g.save(); g.translate(x, y); g.rotate(eg); g.font = yazi(px); g.globalAlpha = 0.9; const q = m.slice(0, n); g.fillText(q, 0, 0); if (n < m.length) uc = [x + g.measureText(q).width, y - px * 0.12]; g.restore(); };
    const b = clamp(u / 0.1); yz(s.ad, 74, 146, 118, b, -0.012); if (b >= 1) { g.lineWidth = 5; g.globalAlpha = 0.75; const L = Math.min(1, (u - 0.1) / 0.03 + 0.001), w = (g.font = yazi(118), g.measureText(s.ad).width) + 26; g.beginPath(); g.moveTo(70, 172); g.quadraticCurveTo(70 + w * 0.5, 184, 70 + w * clamp(L), 168); g.stroke(); g.globalAlpha = 1; } if (s.yer) { g.font = yazi(56); yz(s.yer, SW - 74 - g.measureText(s.yer).width, 132, 56, clamp((u - 0.1) / 0.06), 0.01); }
    let y0 = 262;
    if (s.resim) { const im = this.resim[s.resim], w = s.hatira ? 440 : 650, h = w * 1.2, x = s.hatira ? 40 : (SW - w) / 2 + 10, y = 176, v = clamp((u - 0.12) / (ust - 0.06)); if (im?.naturalWidth) { const m = this.mas, c = m.getContext('2d'); if (v >= 1) g.drawImage(im, x, y, w, h); else if (v > 0) { /* karalaya karalaya belirir */ c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 640, 768); c.lineWidth = 92; c.lineCap = 'round'; c.strokeStyle = '#000'; const N = 19, n = v * N; let px = 60, py = 40; c.beginPath(); c.moveTo(px, py); for (let i = 0; i < n; i++) { const e = Math.min(1, n - i), hx = i % 2 ? 40 : 600, hy = 40 + ((i + 1) / N) * 740; px = lerp(i % 2 ? 600 : 40, hx, e); py = lerp(40 + (i / N) * 740, hy, e); c.lineTo(px, py); } c.stroke(); c.globalCompositeOperation = 'source-in'; c.drawImage(im, 0, 0, 640, 768); g.drawImage(m, x, y, w, h); uc = [x + (px / 640) * w, y + (py / 768) * h]; } } y0 = s.hatira ? 0 : y + h - 6; }
    if (s.isaret) { /* dört kutu: numarası basma sırası */ const S = this.o.gorev.isaretSira || []; for (let i = 0; i < 4; i++) { const x = 92 + (i % 2) * 436, y = 226 + (i >> 1) * 408, t = S[i], v = t && d.bayrak['oyma_' + t], c = v ? (t === yeni ? clamp((u - 0.16) / 0.34) : 1) : 0; g.globalAlpha = 0.7; g.lineWidth = 4; g.beginPath(); g.moveTo(x + r() * 6, y); g.lineTo(x + 404, y + r() * 6); g.lineTo(x + 398 + r() * 8, y + 372); g.lineTo(x + r() * 6, y + 374); g.closePath(); g.stroke(); g.globalAlpha = 0.9; g.font = yazi(96); g.fillText(String(i + 1), x + 22, y + 88); if (c > 0) { g.save(); g.beginPath(); g.rect(x + 60, y + 30, 330 * c, 340); g.clip(); for (let q = 0; q < 3; q++) { g.globalAlpha = 0.5; g.strokeStyle = KALEM; sembolCiz(g, t, x + 214 + (r() - 0.5) * 7, y + 176 + (r() - 0.5) * 7, 100 + (r() - 0.5) * 5); } g.restore(); g.globalAlpha = 0.9; g.font = yazi(62); if (c >= 1) g.fillText(ISARET[t], x + 214 - g.measureText(ISARET[t]).width / 2, y + 350); else uc = [x + 60 + 330 * c, y + 180 + Math.sin(c * 40) * 90]; } else { g.globalAlpha = 0.35; g.font = yazi(150); g.fillText('?', x + 180, y + 236); } } g.globalAlpha = 1; y0 = 1040; }
    const px = s.isaret ? 60 : s.hatira ? 54 : 63, sl = s.isaret ? 70 : 71, v0 = Math.max(0.16, ust), en = s.hatira ? 440 : SW - 150, sx = s.hatira ? 520 : 78; g.font = yazi(px); const l = satirla(g, s.m, en), top = l.reduce((a, m) => a + (m ? m.length : 6), 0) || 1; let say = clamp((u - v0) / (0.99 - v0)) * top, y = (s.hatira ? 262 : y0 + 56); for (const m of l) { if (m === null) { say -= 6; y += 26; continue; } yz(m, sx + (r() - 0.5) * 8, y, px, say / m.length, (r() - 0.5) * 0.008); say -= m.length; y += sl; }
    if (s.hatira) { /* üç hatıra: bulununca üstü işaretlenir */ let y = 780; g.font = yazi(56); for (const k in HATIRA) { const var_ = d.hatira[k]; g.globalAlpha = 0.9; g.lineWidth = 5; g.strokeRect(78, y - 40, 44, 44); if (var_) { g.lineWidth = 8; g.beginPath(); g.moveTo(84, y - 18); g.lineTo(100, y + 2); g.lineTo(136, y - 58); g.stroke(); } g.font = yazi(70); g.fillText(HATIRA[k].ad, 156, y + 4); g.font = yazi(50); g.globalAlpha = 0.75; for (const [i, m] of satirla(g, [var_ ? HATIRA[k].m : HATIRA[k].ip], SW - 230).entries()) g.fillText(m, 156, y + 62 + i * 52); y += 186; } g.globalAlpha = 1; }
    g.restore(); return uc;
  }
}
