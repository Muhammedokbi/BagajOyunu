// Bulmacaların rastgele kurulumu. Oyuna her girişte, başlanmamış bulmacalar yeni tohum alır; başlanmış ya da çözülmüş olan değişmez.
// Üç boyuttan bağımsız, saf hesap: sınamada tek başına koşturulur.
import { rastgele } from '../yardimci/matematik.js';

const zar = () => Math.floor(Math.random() * 1e9) + 1;
export const karistir = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Hangi bulmaca ne zaman sabitlenir: oyuncu ilk ipucunu görünce */
const BASLADI = {
  gomu: (d) => d.bayrak.dedektor || d.bayrak.gomuBulundu || d.civi.goz,
  isaret: (d) => ['goz', 'su', 'alev', 'ay'].some((t) => d.bayrak['oyma_' + t]) || d.bayrak.tasKapi,
  kule: (d) => d.bayrak.yonOkundu || d.civi.alev,
  arsiv: (d) => d.bayrak.fotoBak || d.bayrak.tutanak,
  mezar: (d) => d.bayrak.k_berk || d.civi.ay || Object.keys(d.bayrak).some((k) => k.startsWith('mz_')),
  pano: (d) => d.bayrak.panoBak || d.bayrak.trafo,
  esya: (d) => d.bolum > 0,
};
export const KISI_YER = ['alperen', 'surucu', 'ozan', 'berk', 'ahmet'];
/** Kayıttaki tohumları tazeler. `yeni`: baştan başlanan oyun */
export function tohumla(d, yeni = false) {
  const t = (d.rast ??= {}); for (const k in BASLADI) if (yeni || !t[k] || !BASLADI[k](d)) t[k] = zar(); t.yer ??= {};
  for (const k of KISI_YER) if (yeni || !t.yer[k] || !(d.bayrak['k_' + k] || d.bayrak['olu_' + k])) t.yer[k] = zar(); return t;
}

// ---------- arşiv dolabı: kulenin açılış tarihi ----------
export function arsivTarihi(tohum) { const r = rastgele(tohum), g = 11 + Math.floor(r() * 18), a = 3 + Math.floor(r() * 7), y = 1952 + Math.floor(r() * 9); return { yazi: `${g}.${a}.${y}`, sifre: `${g}${a}` }; }

// ---------- mezarlık: dört bekçinin ölüm yılları ----------
/** Dört ayrı yıl; en büyüğü bulmacanın cevabı. Aynı adı taşıyan başkaları daha geç ölmüş olabilir, onlar şaşırtır */
export function mezarYillari(tohum, adlar, diger, n = 99) {
  const r = rastgele(tohum), y = new Set(); while (y.size < adlar.length) y.add(1962 + Math.floor(r() * 24)); const l = [...y], son = Math.max(...l), dort = adlar.map(([id, ad], i) => ({ id, ad, y: l[i], son: l[i] === son }));
  return karistir([...dort, ...karistir(diger, r).slice(0, n - dort.length).map(([ad, v]) => ({ ad, y: v }))], r);
}

// ---------- trafo panosu: kabloların sırası ----------
export const KABLO = {
  kirmizi: { ad: 'Kırmızı', dan: 'kırmızıdan', nin: 'kırmızının', renk: '#d5281b' }, sari: { ad: 'Sarı', dan: 'sarıdan', nin: 'sarının', renk: '#e8b91f' }, mavi: { ad: 'Mavi', dan: 'maviden', nin: 'mavinin', renk: '#2f7be0' },
  yesil: { ad: 'Yeşil', dan: 'yeşilden', nin: 'yeşilin', renk: '#2fa24a' }, siyah: { ad: 'Siyah', dan: 'siyahtan', nin: 'siyahın', renk: '#15161a' },
};
const SIRA = ['birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci'];
const dizilim = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => dizilim([...l.slice(0, i), ...l.slice(i + 1)]).map((k) => [x, ...k])));
/** Tek çözümü olan en kısa ipucu listesi. Doğrudan yer söyleyen ipucu yalnız kolay düzeyde vardır */
export function panoKur(tohum, kolay = false) {
  const r = rastgele(tohum), n = kolay ? 4 : 5, renk = karistir(Object.keys(KABLO), r).slice(0, n), coz = karistir(renk, r), hep = dizilim(renk), Y = (s, a) => s.indexOf(a), K = KABLO, ip = [];
  for (const a of renk) for (const b of renk) {
    if (a === b) continue; const i = Y(coz, a), j = Y(coz, b); if (i < j) ip.push({ g: 1, m: `${K[a].ad} kablo, ${K[b].dan} önce bağlanır.`, f: (s) => Y(s, a) < Y(s, b) }); if (i === j + 1) ip.push({ g: 0.55, m: `${K[a].ad} kablo, ${K[b].nin} hemen ardından bağlanır.`, f: (s) => Y(s, a) === Y(s, b) + 1 });
    if (a < b && Math.abs(i - j) > 1) ip.push({ g: 1.1, m: `${K[a].ad} ile ${K[b].ad.toLocaleLowerCase('tr')} yan yana gelmez.`, f: (s) => Math.abs(Y(s, a) - Y(s, b)) > 1 });
  }
  for (const a of renk) { const i = Y(coz, a); if (i) ip.push({ g: 0.9, m: `${K[a].ad} kablo ilk sırada değildir.`, f: (s) => Y(s, a) !== 0 }); if (i !== n - 1) ip.push({ g: 0.9, m: `${K[a].ad} kablo son sırada değildir.`, f: (s) => Y(s, a) !== n - 1 }); if (kolay) ip.push({ g: 0.5, m: `${K[a].ad} kablo ${SIRA[i]} sıradadır.`, f: (s) => Y(s, a) === i }); }
  // rastgele sırayla ekle, tek çözüm kalınca gereksizleri at
  let kalan = hep; const sec = []; for (const q of ip.map((q) => [r() * q.g, q]).sort((a, b) => b[0] - a[0]).map(([, q]) => q)) { const y = kalan.filter(q.f); if (y.length < kalan.length) { sec.push(q); kalan = y; } if (kalan.length === 1) break; }
  for (let i = sec.length - 1; i >= 0; i--) { const o = sec.filter((_, k) => k !== i); if (hep.filter((s) => o.every((q) => q.f(s))).length === 1) sec.splice(i, 1); }
  return { renkler: renk, cozum: coz, ipucu: sec.map((q) => q.m), tek: hep.filter((s) => sec.every((q) => q.f(s))).length === 1 };
}

/** Yerde bulunan pil ve fişeklerden hangileri bu oyunda var: zorluk arttıkça azalır, birkaçı hep kalır */
const HEP = ['p_kulube', 'p_dehliz0', 'f_dehliz', 'f_hizar'], ORAN = { hikaye: 0.72, korku: 0.42, kabus: 0.22 };
export function esyaVar(tohum, id, zorluk) { if (HEP.includes(id)) return true; let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return rastgele((tohum ^ h) >>> 0)() < (ORAN[zorluk] ?? ORAN.korku); }
