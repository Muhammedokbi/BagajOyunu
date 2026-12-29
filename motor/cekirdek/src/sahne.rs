//! Çizilecek ve düzenlenecek dünya: yerler, nesneler, ekran kartına gidecek ağlar, seçme ve tarama.

use crate::{
    Hata, adlar,
    dunya::{self, Alev, HamDoku, Isik, Malzeme, Zemin},
    model::{Ag, Kose, Model, ag_oku},
};
use bagaj_agir::{Agir, Havada};
use bytemuck::{Pod, Zeroable};
use glam::{EulerRot, Mat3, Mat4, Quat, Vec3};
use std::{collections::{BTreeMap, HashMap}, ops::Range, path::{Path, PathBuf}};

/// Satır satır 3x4 dönüşüm
pub type Satir = [f32; 12];
pub fn mat(m: &Satir) -> Mat4 {
    Mat4::from_cols_array(&[m[0], m[4], m[8], 0.0, m[1], m[5], m[9], 0.0, m[2], m[6], m[10], 0.0, m[3], m[7], m[11], 1.0])
}
pub fn satir(m: Mat4) -> Satir {
    let c = m.to_cols_array();
    [c[0], c[4], c[8], c[12], c[1], c[5], c[9], c[13], c[2], c[6], c[10], c[14]]
}

#[repr(C)]
#[derive(Clone, Copy, Debug, Pod, Zeroable)]
pub struct Kopya {
    pub m: Satir,
    pub renk: [f32; 3],
    pub nesne_ilk: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub enum Tur {
    Opak,
    /// alfası kesilen yaprak ve ot
    Yaprak,
    Saydam,
}

#[derive(Clone, Debug)]
pub struct Cizim {
    pub indis: Range<u32>,
    pub taban: i32,
    pub malzeme: u32,
    pub kopya: Range<u32>,
    pub alt: Vec3,
    pub ust: Vec3,
    pub tur: Tur,
    /// kameraya uzaklığı bu aralıktayken çizilir
    pub aralik: [f32; 2],
    /// oynatılabilir nesne: kutusu değişebilir
    pub nesne: Option<u32>,
}

#[derive(Clone, Debug, PartialEq)]
pub enum Kaynak {
    /// yapının modelindeki adlı parça
    Model { dosya: String, sira: u32, orta: [f32; 3] },
    /// birden çok yere konan model düğümü
    Yerlesim { dosya: String, dugum: String },
    /// oyunun koduyla kurulan parça
    Kod,
}

/// Elle yapılan düzeltme. Hepsi sıfırsa nesne asıl yerindedir
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Donusum {
    pub kaydir: Vec3,
    /// derece: x, y, z
    pub don: Vec3,
    pub olcek: f32,
    pub gizli: bool,
}
impl Default for Donusum {
    fn default() -> Self {
        Self { kaydir: Vec3::ZERO, don: Vec3::ZERO, olcek: 1.0, gizli: false }
    }
}

#[derive(Clone, Debug)]
pub struct Nesne {
    pub ad: String,
    /// komut satırında da kullanılan değişmez ad: `kulube/yatak-1`
    pub kimlik: String,
    pub yer: usize,
    pub kaynak: Kaynak,
    /// asıl yerindeki kutu
    pub alt: Vec3,
    pub ust: Vec3,
    pub malzeme: Vec<u32>,
    pub ucgen: u32,
    pub don: Donusum,
    /// yalnız ışık tarafından görülen, listelenmeyen kayıt
    pub bos: bool,
}
impl Nesne {
    /// Nesnenin durduğu nokta: kutusunun tabanının ortası
    pub fn ayak(&self) -> Vec3 {
        Vec3::new((self.alt.x + self.ust.x) / 2.0, self.alt.y, (self.alt.z + self.ust.z) / 2.0)
    }
    pub fn konum(&self) -> Vec3 {
        self.ayak() + self.don.kaydir
    }
    pub fn matris(&self) -> Mat4 {
        let (d, a) = (&self.don, self.ayak());
        let q = Quat::from_euler(EulerRot::YXZ, d.don.y.to_radians(), d.don.x.to_radians(), d.don.z.to_radians());
        Mat4::from_translation(a + d.kaydir) * Mat4::from_scale_rotation_translation(Vec3::splat(d.olcek), q, Vec3::ZERO) * Mat4::from_translation(-a)
    }
    /// Düzeltilmiş kutunun sekiz köşesi
    pub fn koseler(&self) -> [Vec3; 8] {
        let m = self.matris();
        std::array::from_fn(|i| m.transform_point3(Vec3::new(if i & 1 == 0 { self.alt.x } else { self.ust.x }, if i & 2 == 0 { self.alt.y } else { self.ust.y }, if i & 4 == 0 { self.alt.z } else { self.ust.z })))
    }
    pub fn kutu(&self) -> (Vec3, Vec3) {
        kutula(&self.koseler())
    }
    pub fn oynadi(&self) -> bool {
        self.don != Donusum::default()
    }
}

fn kutula(k: &[Vec3]) -> (Vec3, Vec3) {
    k.iter().fold((Vec3::INFINITY, Vec3::NEG_INFINITY), |(a, b), p| (a.min(*p), b.max(*p)))
}

#[derive(Clone, Debug)]
pub struct Yer {
    pub ad: String,
    pub baslik: String,
    pub orta: Vec3,
    pub r: f32,
    /// listelenen nesneler
    pub nesneler: Vec<u32>,
}

/// Havada duran nesne ya da parçası
#[derive(Clone, Debug)]
pub struct Asili {
    pub nesne: u32,
    pub bosluk: f32,
    pub orta: Vec3,
    pub boy: Vec3,
    pub yakin: bool,
    pub parca: bool,
}

struct YerAgi {
    agir: Option<Agir>,
    /// yerel sıra -> nesne
    nesne: Vec<u32>,
}

pub struct Sahne {
    pub kok: PathBuf,
    pub yerler: Vec<Yer>,
    pub nesne: Vec<Nesne>,
    pub malzeme: Vec<Malzeme>,
    pub doku: Vec<HamDoku>,
    pub zemin_doku: [i32; 2],
    pub yol_doku: [i32; 2],
    pub kose: Vec<Kose>,
    pub indis: Vec<u32>,
    pub kopya: Vec<Kopya>,
    pub cizim: Vec<Cizim>,
    pub isik: Vec<Isik>,
    pub alev: Vec<Alev>,
    pub zemin: Zemin,
    pub agac: usize,
    /// ağaçların kökü: x, z
    pub govde: Vec<[f32; 2]>,
    /// ağaç, çalı ve otların kopyaları
    pub cok: Range<u32>,
    agirlar: Vec<YerAgi>,
}

/// Arazi, ağaçlar: oynatılmayan her şey
pub const SABIT: u32 = 0;

struct Kurucu {
    s: Sahne,
    /// yer başına seçme ağı: konum, indis, üçgenin yerel nesnesi
    ham: Vec<(Vec<[f32; 3]>, Vec<u32>, Vec<u32>)>,
}

impl Kurucu {
    fn yer(&mut self, ad: &str) -> usize {
        if let Some(i) = self.s.yerler.iter().position(|y| y.ad == ad) {
            return i;
        }
        let baslik = match ad { "arazi" => "Arazi ve yol", "kopru" => "Köprüler", "arabalar" => "Arabalar", _ => ad };
        self.s.yerler.push(Yer { ad: ad.into(), baslik: baslik.into(), orta: Vec3::ZERO, r: 12.0, nesneler: vec![] });
        self.ham.push(Default::default());
        self.s.agirlar.push(YerAgi { agir: None, nesne: vec![] });
        self.s.yerler.len() - 1
    }
    fn nesne(&mut self, yer: usize, ad: String, kaynak: Kaynak) -> u32 {
        let i = self.s.nesne.len() as u32;
        self.s.nesne.push(Nesne { ad, kimlik: String::new(), yer, kaynak, alt: Vec3::INFINITY, ust: Vec3::NEG_INFINITY, malzeme: vec![], ucgen: 0, don: Donusum::default(), bos: false });
        i
    }
    /// Ağı ekran kartı verisine ekler: ilk köşe, indis aralığı
    fn ag(&mut self, a: &Ag, sabit_nesne: Option<u32>) -> (i32, Range<u32>) {
        let (k, i) = (self.s.kose.len() as i32, self.s.indis.len() as u32);
        self.s.kose.extend(a.kose.iter().map(|q| Kose { nesne: sabit_nesne.unwrap_or(q.nesne), ..*q }));
        self.s.indis.extend_from_slice(&a.indis);
        (k, i..self.s.indis.len() as u32)
    }
    /// Üçgenleri seçme ağına ve nesne kutularına yazar. `kim`: köşedeki nesne sırasından dünya nesnesine
    fn sec(&mut self, yer: usize, a: &Ag, m: Mat4, malzeme: u32, kim: impl Fn(u32) -> u32) {
        let (k, ix, no) = &mut self.ham[yer];
        let b = k.len() as u32;
        let dunya: Vec<Vec3> = a.kose.iter().map(|q| m.transform_point3(Vec3::from(q.p))).collect();
        k.extend(dunya.iter().map(|p| p.to_array()));
        let ya = &mut self.s.agirlar[yer].nesne;
        let mut yerel: HashMap<u32, u32> = HashMap::new();
        for t in a.indis.chunks_exact(3) {
            let g = kim(a.kose[t[0] as usize].nesne);
            let l = *yerel.entry(g).or_insert_with(|| ya.iter().rposition(|x| *x == g).unwrap_or_else(|| { ya.push(g); ya.len() - 1 }) as u32);
            ix.extend(t.iter().map(|i| i + b));
            no.push(l);
            let n = &mut self.s.nesne[g as usize];
            n.ucgen += 1;
            for i in t {
                n.alt = n.alt.min(dunya[*i as usize]);
                n.ust = n.ust.max(dunya[*i as usize]);
            }
            if !n.malzeme.contains(&malzeme) {
                n.malzeme.push(malzeme);
            }
        }
    }
}

/// Haritanın en yüksek yeri 15 m; üstü yumuşakça bastırılır
fn tepe(y: f32) -> f32 {
    if y <= 15.0 { y } else { 15.0 + 5.0 * (1.0 - (-(y - 15.0) / 14.0).exp()) }
}
fn donuk(a: &Ag, m: Mat4) -> (Vec3, Vec3) {
    let k: Vec<Vec3> = (0..8).map(|i| m.transform_point3(Vec3::new([a.alt, a.ust][i & 1][0], [a.alt, a.ust][i >> 1 & 1][1], [a.alt, a.ust][i >> 2][2]))).collect();
    kutula(&k)
}

impl Sahne {
    /// `kok`: içinde `model/` ve `motor/dunya/` olan oyun klasörü
    pub fn yukle(kok: &Path) -> Result<Self, Hata> {
        let (h, veri) = dunya::oku(&kok.join("motor/dunya"))?;
        let z = &h.zemin;
        let ham = veri.get(z.veri..z.veri + z.nx * z.nz * 4).ok_or_else(|| Hata::yeni("zemin verisi eksik"))?;
        let zemin = Zemin { nx: z.nx, nz: z.nz, x0: z.x0, z0: z.z0, adim: z.adim, y: ham.chunks_exact(4).map(|b| tepe(f32::from_le_bytes([b[0], b[1], b[2], b[3]]))).collect() };
        // modeller yan yana okunur
        let mut dosyalar: Vec<&str> = h.model.iter().map(|m| m.dosya.as_str()).collect();
        dosyalar.sort();
        dosyalar.dedup();
        let modeller: HashMap<&str, Model> = std::thread::scope(|s| {
            let l: Vec<_> = dosyalar.iter().map(|&d| (d, s.spawn(move || Model::oku(&kok.join("model/yer").join(format!("{d}.bin.gz")))))).collect();
            l.into_iter().map(|(d, t)| t.join().map_err(|_| Hata::yeni("model okunurken durdu"))?.map(|m| (d, m))).collect::<Result<_, _>>()
        })?;
        let mut k = Kurucu {
            s: Sahne { kok: kok.into(), yerler: vec![], nesne: vec![], malzeme: h.malzeme.clone(), doku: h.doku.clone(), zemin_doku: h.zemin_doku, yol_doku: h.yol_doku, kose: vec![], indis: vec![], kopya: vec![], cizim: vec![], isik: h.isik.clone(), alev: h.alev.clone(), zemin, agac: 0, govde: vec![], cok: 0..0, agirlar: vec![] },
            ham: vec![],
        };
        for y in &h.yerler {
            let i = k.yer(&y.ad);
            k.s.yerler[i] = Yer { ad: y.ad.clone(), baslik: y.baslik.clone(), orta: Vec3::from(y.yer), r: y.r, nesneler: vec![] };
        }
        let arazi = k.yer("arazi");
        k.nesne(arazi, "Arazi".into(), Kaynak::Kod);
        k.s.nesne[0].bos = true;
        let malzeme_no: HashMap<&str, u32> = h.malzeme.iter().enumerate().rev().map(|(i, m)| (m.ad.as_str(), i as u32)).collect();
        let tur = |m: &Malzeme| if m.kes > 0.0 { Tur::Yaprak } else if m.saydam < 1.0 { Tur::Saydam } else { Tur::Opak };

        // --- yapılar: model dosyaları ---
        let mut kac: HashMap<(&str, &str), usize> = HashMap::new();
        for m in &h.model { *kac.entry((&m.dosya, &m.dugum)).or_default() += 1; }
        let mut aglar: HashMap<(&str, &str), Vec<(i32, Range<u32>)>> = HashMap::new();
        let mut blok: HashMap<(String, String, [i32; 3]), u32> = HashMap::new();
        for m in &h.model {
            let model = &modeller[m.dosya.as_str()];
            let Some(parcalar) = model.dugum.get(&m.dugum) else { continue };
            let yer = k.yer(&m.yer);
            if !aglar.contains_key(&(m.dosya.as_str(), m.dugum.as_str())) {
                let l = parcalar.iter().map(|a| k.ag(a, None)).collect();
                aglar.insert((&m.dosya, &m.dugum), l);
            }
            let icindekiler: Vec<u32> = (0..model.nesne.len() as u32).filter(|i| model.nesne[*i as usize].dilim.iter().any(|d| d.dugum == m.dugum)).collect();
            let tek = icindekiler.len() == 1;
            // köşedeki sıra + ilk = dünya nesnesi (taşarak toplanır)
            let ilk = if tek {
                let n = &model.nesne[icindekiler[0] as usize];
                let kaynak = if kac[&(m.dosya.as_str(), m.dugum.as_str())] == 1 { Kaynak::Model { dosya: m.dosya.clone(), sira: icindekiler[0], orta: n.orta } } else { Kaynak::Yerlesim { dosya: m.dosya.clone(), dugum: m.dugum.clone() } };
                k.nesne(yer, adlar::guzel(&m.dugum), kaynak).wrapping_sub(icindekiler[0])
            } else {
                let a = (m.dosya.clone(), m.yer.clone(), [m.m[3], m.m[7], m.m[11]].map(|v| (v * 100.0).round() as i32));
                *blok.entry(a).or_insert_with(|| {
                    let b = k.s.nesne.len() as u32;
                    for (i, n) in model.nesne.iter().enumerate() { k.nesne(yer, adlar::guzel(&n.ad), Kaynak::Model { dosya: m.dosya.clone(), sira: i as u32, orta: n.orta }); }
                    b
                })
            };
            let (mm, kopya) = (mat(&m.m), k.s.kopya.len() as u32);
            k.s.kopya.push(Kopya { m: m.m, renk: [1.0; 3], nesne_ilk: ilk });
            for (a, (taban, indis)) in parcalar.iter().zip(aglar[&(m.dosya.as_str(), m.dugum.as_str())].clone()) {
                let mi = malzeme_no.get(a.malzeme.as_str()).copied().unwrap_or(0);
                k.sec(yer, a, mm, mi, |n| n.wrapping_add(ilk));
                let (alt, ust) = donuk(a, mm);
                k.s.cizim.push(Cizim { indis, taban, malzeme: mi, kopya: kopya..kopya + 1, alt, ust, tur: tur(&h.malzeme[mi as usize]), aralik: [0.0, f32::INFINITY], nesne: tek.then(|| icindekiler[0].wrapping_add(ilk)) });
            }
        }

        // --- koddan gelen parçalar ---
        let mut okunan: HashMap<usize, Ag> = HashMap::new();
        let mut arabalar: HashMap<String, u32> = HashMap::new();
        for n in &h.nesne {
            if !okunan.contains_key(&n.ag) {
                let mut a = ag_oku(&veri, &h.ag[n.ag])?;
                // haritanın kıyısında oyunun sisle sakladığı dik duvarlar alçaltılır: yukarıdan bakınca tepe gibi durur
                if h.malzeme[n.malzeme].tur == "zemin" { for k in &mut a.kose { k.p[1] = tepe(k.p[1]); } }
                okunan.insert(n.ag, a);
            }
            let a = &okunan[&n.ag];
            let (mz, mm) = (&h.malzeme[n.malzeme], mat(&n.m));
            let yer = k.yer(&n.yer);
            let id = if matches!(mz.tur.as_str(), "zemin" | "yol" | "su") { SABIT } else if n.yer == "arabalar" {
                match arabalar.get(&n.grup) { Some(i) => *i, None => {
                    let i = k.nesne(yer, if n.grup == "srt" { "Yiğit'in arabası" } else { "Eski araba" }.into(), Kaynak::Kod);
                    arabalar.insert(n.grup.clone(), i);
                    i
                } }
            } else {
                let ad = if !n.ad.is_empty() { adlar::guzel(&n.ad) } else if mz.ad.starts_with("k_") || mz.tur == "model" { adlar::guzel(&mz.ad) } else if mz.isima.iter().sum::<f32>() > 0.2 && mz.doku < 0 { "Işıklı parça".into() } else if mz.doku >= 0 { "Yazı".into() } else { "Parça".into() };
                k.nesne(yer, ad, Kaynak::Kod)
            };
            let (taban, indis) = k.ag(a, Some(0));
            if id != SABIT { k.sec(yer, a, mm, n.malzeme as u32, |_| id); }
            let (alt, ust) = donuk(a, mm);
            let kopya = k.s.kopya.len() as u32;
            k.s.kopya.push(Kopya { m: n.m, renk: [1.0; 3], nesne_ilk: id });
            k.s.cizim.push(Cizim { indis, taban, malzeme: n.malzeme as u32, kopya: kopya..kopya + 1, alt, ust, tur: tur(mz), aralik: [0.0, f32::INFINITY], nesne: (id != SABIT).then_some(id) });
        }

        // --- orman: çok sayıda aynı ağ; gövdenin uzakta kullanılan sade hâli aynı yerleşimi paylaşır ---
        let mut cok_ag: HashMap<usize, (i32, Range<u32>, Vec3, Vec3)> = HashMap::new();
        let cok_bas = k.s.kopya.len() as u32;
        let mut gorulen: HashMap<&str, usize> = HashMap::new();
        let kac_im = h.cok.iter().fold(HashMap::<&str, usize>::new(), |mut a, c| { *a.entry(&c.im).or_default() += 1; a });
        let f32ler = |o: usize, n: usize| -> Result<Vec<f32>, Hata> { Ok(veri.get(o..o + n * 4).ok_or_else(|| Hata::yeni("orman verisi eksik"))?.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect()) };
        for c in &h.cok {
            let (taban, indis, alt, ust) = match cok_ag.get(&c.ag) { Some(x) => x.clone(), None => {
                let a = ag_oku(&veri, &h.ag[c.ag])?;
                let (t, i) = k.ag(&a, Some(0));
                let x = (t, i, Vec3::from(a.alt), Vec3::from(a.ust));
                cok_ag.insert(c.ag, x.clone());
                x
            } };
            let mz = &h.malzeme[c.malzeme];
            let sira = { let q = gorulen.entry(&c.im).or_default(); *q += 1; *q - 1 };
            if mz.tur == "govde" && sira == 0 { k.s.agac += c.n; }
            let (mm, renk) = (f32ler(c.m, c.n * 12)?, if c.kr >= 0 { f32ler(c.kr as usize, c.n * 3)? } else { vec![1.0; c.n * 3] });
            let ilk = k.s.kopya.len() as u32;
            let (mut a, mut u) = (Vec3::INFINITY, Vec3::NEG_INFINITY);
            for i in 0..c.n {
                let mut m: Satir = mm[i * 12..i * 12 + 12].try_into().unwrap();
                m[7] = tepe(m[7]); // ağaç alçalan kıyıyla birlikte iner
                let r = [alt, ust, Vec3::new(alt.x, ust.y, ust.z), Vec3::new(ust.x, alt.y, alt.z)].map(|p| mat(&m).transform_point3(p));
                let (x, y) = kutula(&r);
                (a, u) = (a.min(x), u.max(y));
                k.s.kopya.push(Kopya { m, renk: renk[i * 3..i * 3 + 3].try_into().unwrap(), nesne_ilk: SABIT });
                if mz.tur == "govde" && sira == 0 { k.s.govde.push([m[3], m[11]]); }
            }
            let aralik = match mz.tur.as_str() { "govde" if kac_im[c.im.as_str()] > 1 => if sira == 0 { [0.0, 34.0] } else { [34.0, f32::INFINITY] }, "ot" => [0.0, 55.0], _ => [0.0, f32::INFINITY] };
            k.s.cizim.push(Cizim { indis, taban, malzeme: c.malzeme as u32, kopya: ilk..ilk + c.n as u32, alt: a, ust: u, tur: tur(mz), aralik, nesne: None });
        }
        k.s.cok = cok_bas..k.s.kopya.len() as u32;

        k.bitir()
    }

    /// Kadrajı kapatan ağaçlar çekimde aradan çıksın: `[x, z, yarıçap]` dairelerinin içindekiler görünmez olur
    pub fn seyrek(&self, daire: &[[f32; 3]]) -> Vec<Kopya> {
        let mut l = self.kopya[self.cok.start as usize..self.cok.end as usize].to_vec();
        for k in &mut l { if daire.iter().any(|d| (k.m[3] - d[0]).hypot(k.m[11] - d[1]) < d[2]) { for i in [0, 1, 2, 4, 5, 6, 8, 9, 10] { k.m[i] = 0.0; } } }
        l
    }

    // ---- bulma ----
    pub fn bul(&self, kimlik: &str) -> Option<u32> {
        let k = kimlik.trim().to_lowercase();
        self.nesne.iter().position(|n| !n.bos && n.kimlik == k).map(|i| i as u32)
    }
    pub fn yer_bul(&self, ad: &str) -> Option<usize> {
        let a = adlar::sade(ad);
        self.yerler.iter().position(|y| y.ad == a || adlar::sade(&y.baslik) == a)
    }
    /// Işının değdiği en yakın nesne ve uzaklığı
    pub fn isin(&self, bas: Vec3, yon: Vec3, en_uzak: f32) -> Option<(u32, f32)> {
        let mut en: Option<(u32, f32)> = None;
        for a in &self.agirlar {
            let Some(g) = &a.agir else { continue };
            if let Some(v) = g.isin(bas.to_array(), yon.to_array(), en.map_or(en_uzak, |e| e.1)) {
                let n = a.nesne[v.nesne as usize];
                if !self.nesne[n as usize].don.gizli { en = Some((n, v.uzaklik)); }
            }
        }
        en
    }
    /// Işının zemine değdiği uzaklık
    pub fn zemine(&self, bas: Vec3, yon: Vec3, en_uzak: f32) -> Option<f32> {
        let f = |t: f32| { let p = bas + yon * t; p.y - self.zemin.y(p.x, p.z) };
        let (mut t, mut once) = (0.0, f(0.0));
        while t < en_uzak {
            let s = t + (once.abs() * 0.5).clamp(0.1, 4.0);
            let y = f(s);
            if once > 0.0 && y <= 0.0 {
                let (mut a, mut b) = (t, s);
                for _ in 0..20 { let o = (a + b) / 2.0; if f(o) > 0.0 { a = o } else { b = o } }
                return Some(b);
            }
            (t, once) = (s, y);
        }
        None
    }

    // ---- düzeltme ----
    /// Nesne buradan oynatılamıyorsa nedeni
    pub fn kilit(&self, i: u32) -> Option<&'static str> {
        match self.yerler[self.nesne[i as usize].yer].ad.as_str() {
            "arabalar" => Some("Arabanın yeri oyunun kurallarına bağlı, buradan oynamaz."),
            "dehliz" => Some("Dehliz her oyunda yeniden kurulur, buradaki parçalar elle oynamaz."),
            _ => None,
        }
    }
    pub fn donustur(&mut self, i: u32, d: Donusum) {
        self.nesne[i as usize].don = d;
        let (yer, m) = (self.nesne[i as usize].yer, satir(self.nesne[i as usize].matris()));
        let a = &mut self.agirlar[yer];
        if let (Some(g), Some(l)) = (&mut a.agir, a.nesne.iter().position(|x| *x == i)) {
            g.yerlestir(l as u32, m);
        }
    }
    /// Altındaki ilk şeye kadar boşluk (metre)
    pub fn bosluk(&self, i: u32) -> f32 {
        let a = &self.agirlar[self.nesne[i as usize].yer];
        match (&a.agir, a.nesne.iter().position(|x| *x == i)) { (Some(g), Some(l)) => g.bosluk(l as u32), _ => 0.0 }
    }
    /// Bir yerde havada duranlar; gerçekten havada olanlar önde
    pub fn havada(&self, yer: usize) -> Vec<Asili> {
        let a = &self.agirlar[yer];
        let Some(g) = &a.agir else { return vec![] };
        g.havada().into_iter().map(|h: Havada| Asili { nesne: a.nesne[h.nesne as usize], bosluk: h.bosluk, orta: h.orta.into(), boy: h.boy.into(), yakin: h.yakin == 1, parca: h.parca == 1 }).filter(|h| !self.nesne[h.nesne as usize].don.gizli).collect()
    }
    /// Bütün haritada havada duranlar: yerler yan yana taranır
    pub fn havada_hepsi(&self) -> Vec<Asili> {
        let l: Vec<Vec<Asili>> = std::thread::scope(|t| { let l: Vec<_> = (0..self.yerler.len()).map(|y| t.spawn(move || self.havada(y))).collect(); l.into_iter().map(|x| x.join().unwrap_or_default()).collect() });
        l.into_iter().flatten().collect()
    }
    /// Bir yeri iyi gösteren kamera yeri ve bakılacak nokta: önünde en az ağaç olan yön seçilir
    pub fn yer_bakisi(&self, i: usize) -> (Vec3, Vec3) {
        let y = &self.yerler[i];
        if y.ad == "dehliz" || y.orta.y < -20.0 {
            // yer altında en uzun koridora bakılır
            let p = y.nesneler.iter().map(|n| self.nesne[*n as usize].ayak()).min_by(|a, b| a.distance(y.orta).total_cmp(&b.distance(y.orta))).unwrap_or(y.orta);
            let en = (0..12).flat_map(|k| { let v = Mat3::from_rotation_y(k as f32 * 0.5236) * Vec3::X; [0.0, 1.2, -1.2].map(|o| { let g = p.with_y(y.orta.y + 1.65) + v * o; (g, v, self.isin(g, v, 40.0).map_or(0.0, |q| q.1)) }) }).max_by(|a, b| a.2.total_cmp(&b.2)).unwrap();
            return (en.0, en.0 + en.1 * 4.0 - Vec3::Y * 0.3);
        }
        let r = y.r.max(6.0);
        let hedef = y.orta + Vec3::Y * 1.8;
        let mut en = (hedef, f32::INFINITY);
        for k in 0..20 {
            let a = k as f32 * std::f32::consts::TAU / 20.0 + 0.67; // önce güneydoğu: oyunda çoğu yere oradan gelinir
            let p = y.orta + Vec3::new(a.sin(), 0.0, a.cos()) * r * 1.22;
            let g = p.with_y(self.zemin.y(p.x, p.z).max(y.orta.y) + 2.6 + r * 0.14);
            let (d, uz) = ((hedef - g).with_y(0.0).normalize_or_zero(), (hedef - g).with_y(0.0).length());
            let kotu: f32 = self.govde.iter().map(|q| {
                let v = Vec3::new(q[0] - g.x, 0.0, q[1] - g.z);
                let (t, yan) = (v.dot(d), v.dot(Vec3::new(-d.z, 0.0, d.x)).abs());
                if v.length() < 1.6 { 9.0 } else if t > 0.0 && t < uz * 0.8 { let ac = yan / t.max(0.5); if ac < 0.55 { (1.0 - ac / 0.55) * (4.0 / t).min(2.0) } else { 0.0 } } else { 0.0 }
            }).sum::<f32>() + if self.isin(g, (hedef - g).normalize(), 2.5).is_some() { 6.0 } else { 0.0 } + k.min(20 - k) as f32 * 0.03;
            if kotu < en.1 { en = (g, kotu); }
        }
        (en.0, hedef)
    }
    /// Nesneye bakmak için kamera yeri ve bakılacak nokta
    pub fn bakis(&self, i: u32) -> (Vec3, Vec3) {
        let (a, u) = self.nesne[i as usize].kutu();
        let (o, r) = ((a + u) / 2.0, ((u - a).length() * 0.9).max(0.9));
        let y = &self.yerler[self.nesne[i as usize].yer];
        // yapının ortasından bakılır; ortadaysa ya da arada bir şey varsa açık bir yön aranır
        let ic = (y.orta - o).with_y(0.0).normalize_or(Vec3::Z);
        let aci = |d: f32| Mat3::from_rotation_y(d.to_radians()) * ic;
        let mut en = (o + (ic + Vec3::Y * 0.45).normalize() * r, -1.0);
        for d in [0.0, 35.0, -35.0, 75.0, -75.0, 120.0, -120.0, 180.0] {
            for dik in [0.35, 0.8] {
                let v = (aci(d) + Vec3::Y * dik).normalize();
                let bos = self.isin(o + v * (u - a).length() * 0.52, v, r).map_or(r, |q| q.1);
                if bos > en.1 + 0.05 { en = (o + v * ((u - a).length() * 0.52 + bos * 0.92).min(r * 1.4), bos); }
            }
        }
        (en.0, o)
    }
}

impl Kurucu {
    fn bitir(mut self) -> Result<Sahne, Hata> {
        // boş kalan kayıtlar listelenmez; kimlikler yer ve ada göre sayılır
        let mut say: BTreeMap<String, u32> = BTreeMap::new();
        for (i, n) in self.s.nesne.iter_mut().enumerate() {
            n.bos |= n.ucgen == 0;
            if n.bos { (n.alt, n.ust) = (Vec3::ZERO, Vec3::ZERO); continue; }
            let y = &mut self.s.yerler[n.yer];
            let a = format!("{}/{}", y.ad, adlar::sade(&n.ad));
            let k = say.entry(a.clone()).or_default();
            *k += 1;
            n.kimlik = format!("{a}-{k}");
            y.nesneler.push(i as u32);
        }
        for y in &mut self.s.yerler {
            if y.orta == Vec3::ZERO && !y.nesneler.is_empty() && y.ad != "arazi" {
                let (a, u) = y.nesneler.iter().map(|i| &self.s.nesne[*i as usize]).fold((Vec3::INFINITY, Vec3::NEG_INFINITY), |(a, u), n| (a.min(n.alt), u.max(n.ust)));
                y.orta = (a + u) / 2.0;
            }
        }
        // seçme ağaçları yan yana kurulur
        let z = &self.s.zemin;
        let ham = std::mem::take(&mut self.ham);
        let l: Vec<Option<Agir>> = std::thread::scope(|s| {
            let l: Vec<_> = ham.iter().zip(&self.s.agirlar).zip(&self.s.yerler).map(|(((k, ix, no), a), y)| s.spawn(move || {
                if no.is_empty() { return None; }
                let mut g = Agir::yeni(k, ix, no, a.nesne.len() as u32);
                if y.ad == "dehliz" { g.zemin(&[y.orta.y; 4], 2, 2, -400.0, -400.0, 800.0) } else { g.zemin(&z.y, z.nx, z.nz, z.x0, z.z0, z.adim) }
                Some(g)
            })).collect();
            l.into_iter().map(|t| t.join().unwrap_or(None)).collect()
        });
        for (a, g) in self.s.agirlar.iter_mut().zip(l) { a.agir = g; }
        Ok(self.s)
    }
}

#[cfg(test)]
pub(crate) mod sinama {
    use super::*;
    use std::sync::{Mutex, MutexGuard, OnceLock};
    /// Dünya bir kez okunur, sınamalar sırayla kullanır
    pub fn dunya() -> MutexGuard<'static, Sahne> {
        static S: OnceLock<Mutex<Sahne>> = OnceLock::new();
        S.get_or_init(|| Mutex::new(Sahne::yukle(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")).unwrap())).lock().unwrap_or_else(|e| e.into_inner())
    }

    #[test]
    fn dunya_eksiksiz_okunur() {
        let s = dunya();
        for y in ["kulube", "kamp", "degirmen", "kule", "mezarlik", "hizar", "cikis", "trafo", "dehliz", "kopru", "arabalar"] {
            let i = s.yer_bul(y).unwrap_or_else(|| panic!("{y} yok"));
            assert!(!s.yerler[i].nesneler.is_empty(), "{y} boş");
        }
        assert!(s.agac > 4000, "{} ağaç", s.agac);
        let n = &s.nesne[s.bul("kulube/yatak-1").expect("kulübede yatak yok") as usize];
        let boy = n.ust - n.alt;
        assert!(boy.x.max(boy.z) > 1.5 && boy.x.max(boy.z) < 2.6 && boy.y < 1.2, "yatak boyu {boy}");
        assert!(s.cizim.iter().all(|c| c.indis.end as usize <= s.indis.len() && c.kopya.end as usize <= s.kopya.len() && (c.malzeme as usize) < s.malzeme.len()));
    }
    #[test]
    fn seyreltilen_dairedeki_agaclar_gorunmez_otekiler_kalir() {
        let s = dunya();
        let [x, z] = s.govde[100];
        let k = s.seyrek(&[[x, z, 6.0]]);
        let bos = |k: &Kopya| k.m[0] == 0.0 && k.m[5] == 0.0 && k.m[10] == 0.0;
        let icinde = |k: &Kopya| (k.m[3] - x).hypot(k.m[11] - z) < 6.0;
        assert!(s.govde.len() > 4000 && k.len() == s.cok.len());
        assert!(k.iter().filter(|k| icinde(k)).count() > 0 && k.iter().all(|k| bos(k) == icinde(k)));
        assert!(!s.seyrek(&[]).iter().any(bos));
    }
    #[test]
    fn kimlikler_tek() {
        let s = dunya();
        let mut k: Vec<_> = s.nesne.iter().filter(|n| !n.bos).map(|n| &n.kimlik).collect();
        let n = k.len();
        k.sort();
        k.dedup();
        assert_eq!(k.len(), n);
        assert!(n > 2000, "{n} nesne");
    }
    #[test]
    fn yukaridan_bakinca_yatak_secilir_kaldirilinca_secilmez() {
        let mut s = dunya();
        let i = s.bul("kulube/yatak-1").unwrap();
        let (a, u) = s.nesne[i as usize].kutu();
        let o = (a + u) / 2.0;
        let bas = Vec3::new(o.x, u.y + 0.4, o.z);
        assert_eq!(s.isin(bas, Vec3::NEG_Y, 3.0).unwrap().0, i);
        s.donustur(i, Donusum { kaydir: Vec3::new(0.0, 5.0, 0.0), ..Default::default() });
        assert_ne!(s.isin(bas, Vec3::NEG_Y, 3.0).map(|v| v.0), Some(i));
        assert!(s.bosluk(i) > 1.0);
        s.donustur(i, Donusum::default());
        assert_eq!(s.isin(bas, Vec3::NEG_Y, 3.0).unwrap().0, i);
    }
}
