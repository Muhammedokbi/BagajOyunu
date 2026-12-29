//! Komut satırı: düzenleyicinin yaptığı her iş yazıyla da yapılır. Yapay zekâ ve betikler bunu kullanır.

use crate::paketle;
use bagaj_cekirdek::{
    Hata, adlar,
    cizim::{self, Ayar, Cizer, Gorunum},
    duzeltme::Duzeltmeler,
    kamera::Kamera,
    sahne::{Donusum, Sahne},
    zaman::{Cizelge, KAMERA},
};
use glam::Vec3;
use serde_json::{Value, json};
use std::path::{Path, PathBuf};

/// Ekrana yazar; çıktıyı okuyan program erken kapanırsa sessizce geçer
macro_rules! yaz { ($($a:tt)*) => {{ use std::io::Write; let _ = writeln!(std::io::stdout(), $($a)*); }}; }

pub const YARDIM: &str = "\
Bagaj Motoru

  bagaj-motor                              düzenleyiciyi açar
  bagaj-motor yerler                       haritadaki yerler ve nesne sayıları
  bagaj-motor nesneler <yer> [ara]         bir yerdeki nesneler: ad, konum, boy
  bagaj-motor bak <nesne>                  bir nesnenin bütün bilgisi
  bagaj-motor havada [yer]                 havada duranlar ve altlarındaki boşluk
  bagaj-motor kare <yer|nesne> -o a.png    resim çeker, pencere açmaz
  bagaj-motor film <sahne> -o klasör       zaman çizelgesindeki kamera yolunu kare kare çeker

  bagaj-motor tasi <nesne> <x> <y> <z>     kaydırır (metre)
  bagaj-motor don <nesne> <derece>         yerinde döndürür
  bagaj-motor olcek <nesne> <kat>          büyütür, küçültür
  bagaj-motor oturt <nesne>                altındaki boşluk kadar indirir
  bagaj-motor gizle <nesne>                gizler; `goster` geri getirir
  bagaj-motor sifirla <nesne|hepsi>        asıl yerine döndürür
  bagaj-motor duzeltmeler                  yapılan düzeltmeler

  bagaj-motor paketle itch                 itch.io'ya yüklenecek zip
  bagaj-motor paketle exe                  tek dosyalık Windows programı (Bagaj.exe)
  bagaj-motor paketle linux                tek dosyalık Linux programı

Nesne adı `yer/ad-sıra` biçimindedir: kulube/yatak-1
Düzeltmeler model/duzeltmeler.json dosyasına yazılır; oyun açılırken okur.

Ekler
  --kok <klasör>      oyunun klasörü (yoksa bulunduğu yerden arar)
  --json              çıktıyı JSON yazar
  kare ve film için:  --boy 1600x900  --gece  --goz x,y,z  --hedef x,y,z  --aci 58  --isaretsiz  --fps 30
";

/// Komut satırı: sözcükler ve ekler
#[derive(Default, Debug)]
pub struct Girdi {
    pub soz: Vec<String>,
    ek: Vec<(String, String)>,
}
/// Yanına değer alan ekler
const DEGERLI: [&str; 8] = ["kok", "o", "boy", "goz", "hedef", "aci", "fps", "resim"];

impl Girdi {
    pub fn coz(l: impl IntoIterator<Item = String>) -> Result<Self, Hata> {
        let mut g = Self::default();
        let mut l = l.into_iter();
        while let Some(s) = l.next() {
            let ad = s.strip_prefix("--").or_else(|| s.strip_prefix('-').filter(|k| k.len() == 1 && k.chars().all(char::is_alphabetic)));
            match ad {
                Some(a) if DEGERLI.contains(&a) => {
                    let d = l.next().ok_or_else(|| Hata::yeni(format!("{s} yanına bir değer ister")))?;
                    g.ek.push((a.into(), d));
                }
                Some(a) => g.ek.push((a.into(), String::new())),
                None => g.soz.push(s),
            }
        }
        Ok(g)
    }
    pub fn ek(&self, ad: &str) -> Option<&str> {
        self.ek.iter().find(|(a, _)| a == ad).map(|(_, d)| d.as_str())
    }
    fn var(&self, ad: &str) -> bool {
        self.ek(ad).is_some()
    }
    fn soz(&self, i: usize, ne: &str) -> Result<&str, Hata> {
        self.soz.get(i).map(String::as_str).ok_or_else(|| Hata::yeni(format!("eksik: {ne}. Örnekler için: bagaj-motor yardim")))
    }
    fn sayi(&self, i: usize, ne: &str) -> Result<f32, Hata> {
        sayi(self.soz(i, ne)?)
    }
    fn nokta(&self, ad: &str) -> Result<Option<Vec3>, Hata> {
        let Some(d) = self.ek(ad) else { return Ok(None) };
        let l = d.split(',').map(sayi).collect::<Result<Vec<_>, _>>()?;
        match l[..] { [x, y, z] => Ok(Some(Vec3::new(x, y, z))), _ => Err(Hata::yeni(format!("--{ad} üç sayı ister: x,y,z"))) }
    }
    fn boy(&self) -> Result<(u32, u32), Hata> {
        let d = self.ek("boy").unwrap_or("1600x900");
        d.split_once('x').and_then(|(a, b)| Some((a.parse().ok()?, b.parse().ok()?))).filter(|(a, b)| (16..=8192).contains(a) && (16..=8192).contains(b)).ok_or_else(|| Hata::yeni("--boy örneği: 1600x900 (en çok 8192)"))
    }
}
fn sayi(s: &str) -> Result<f32, Hata> {
    s.trim().replace(',', ".").parse::<f32>().ok().filter(|v| v.is_finite()).ok_or_else(|| Hata::yeni(format!("`{s}` sayı değil")))
}

fn nesne_bul(s: &Sahne, ad: &str) -> Result<u32, Hata> {
    if let Some(i) = s.bul(ad) { return Ok(i); }
    // adın parçası verildiyse tek eşleşme aranır
    let a: Vec<String> = ad.split('/').map(adlar::sade).collect();
    let a = a.join("/");
    let l: Vec<u32> = s.nesne.iter().enumerate().filter(|(_, n)| !n.bos && (n.kimlik.contains(&a))).map(|(i, _)| i as u32).collect();
    match l[..] {
        [i] => Ok(i),
        [] => Err(Hata::yeni(format!("`{ad}` bulunamadı. Adlar için: bagaj-motor nesneler <yer>"))),
        _ => Err(Hata::yeni(format!("`{ad}` birden çok nesneye uyuyor: {}{}", l.iter().take(6).map(|i| s.nesne[*i as usize].kimlik.as_str()).collect::<Vec<_>>().join(", "), if l.len() > 6 { format!(" ve {} tane daha", l.len() - 6) } else { String::new() }))),
    }
}
fn yer_bul(s: &Sahne, ad: &str) -> Result<usize, Hata> {
    s.yer_bul(ad).ok_or_else(|| Hata::yeni(format!("`{ad}` diye bir yer yok. Yerler: {}", s.yerler.iter().map(|y| y.ad.as_str()).collect::<Vec<_>>().join(", "))))
}
fn y3(v: Vec3) -> [f64; 3] {
    v.to_array().map(|x| (x as f64 * 1000.0).round() / 1000.0)
}
fn nesne_json(s: &Sahne, i: u32) -> Value {
    let n = &s.nesne[i as usize];
    json!({ "nesne": n.kimlik, "ad": n.ad, "yer": s.yerler[n.yer].ad, "konum": y3(n.konum()), "boy": y3({ let (a, b) = n.kutu(); b - a }), "bosluk": (s.bosluk(i) as f64 * 1000.0).round() / 1000.0, "kaydir": y3(n.don.kaydir), "don": y3(n.don.don), "olcek": n.don.olcek, "gizli": n.don.gizli, "malzeme": n.malzeme.iter().map(|m| s.malzeme[*m as usize].ad.as_str()).collect::<Vec<_>>(), "ucgen": n.ucgen })
}

/// Bir yeri ya da nesneyi iyi gösteren kamera
pub fn kamera_kur(s: &Sahne, ad: &str) -> Result<(Kamera, Option<u32>), Hata> {
    let mut k = Kamera::default();
    if let Some(y) = s.yer_bul(ad) {
        let (g, h) = s.yer_bakisi(y);
        k.konum = g;
        k.bak(h);
        return Ok((k, None));
    }
    let i = nesne_bul(s, ad)?;
    let (g, h) = s.bakis(i);
    k.konum = g;
    k.bak(h);
    Ok((k, Some(i)))
}

struct Resimci {
    dev: wgpu::Device,
    q: wgpu::Queue,
    cizer: Cizer,
}
impl Resimci {
    fn yeni(s: &mut Sahne, boy: (u32, u32)) -> Result<Self, Hata> {
        let (dev, q, _) = cizim::penceresiz()?;
        let mut cizer = Cizer::yeni(&dev, &q, s)?;
        cizer.boyutla(&dev, &q, boy.0, boy.1);
        Ok(Self { dev, q, cizer })
    }
    fn cek(&mut self, s: &Sahne, g: &Gorunum, yol: &Path) -> Result<(), Hata> {
        self.cizer.ciz(&self.dev, &self.q, s, g);
        let r = image::DynamicImage::from(self.cizer.resim(&self.dev, &self.q)?).to_rgb8();
        r.save(yol).map_err(|e| Hata::yeni(format!("{} yazılamadı: {e}", yol.display())))
    }
}

pub fn calistir(g: &Girdi, kok: &Path) -> Result<(), Hata> {
    let js = g.var("json");
    if g.soz(0, "komut")? == "paketle" {
        let t = paketle::Tur::coz(g.soz(1, "itch, exe ya da linux")?).ok_or_else(|| Hata::yeni("paketle yanına itch, exe ya da linux ister"))?;
        let r = paketle::paketle(kok, t, &|s| eprint!("\r{s}        "))?;
        eprintln!();
        if js { yaz!("{}", json!({ "dosya": r.yol, "boy": r.boy, "not": r.not })); } else { yaz!("{}   {:.1} MB", r.yol.display(), r.boy as f64 / 1048576.0); for n in r.not { yaz!("dikkat: {n}"); } }
        return Ok(());
    }
    let mut s = Sahne::yukle(kok)?;
    let mut d = Duzeltmeler::oku(&mut s)?;
    let jyaz = |v: Value| yaz!("{}", serde_json::to_string_pretty(&v).unwrap());
    let ayar = if g.var("gece") { Ayar::gece() } else { Ayar::default() };
    match g.soz(0, "komut")? {
        "yerler" => {
            if js { jyaz(json!(s.yerler.iter().map(|y| json!({ "yer": y.ad, "ad": y.baslik, "konum": y3(y.orta), "nesne": y.nesneler.len() })).collect::<Vec<_>>())); }
            else { for y in &s.yerler { yaz!("{:<10} {:<20} {:>5} nesne   {:>7.1} {:>6.1} {:>7.1}", y.ad, y.baslik, y.nesneler.len(), y.orta.x, y.orta.y, y.orta.z); } yaz!("{} ağaç", s.agac); }
        }
        "nesneler" => {
            let y = yer_bul(&s, g.soz(1, "yer")?)?;
            let ara = g.soz.get(2).map(|a| adlar::sade(a));
            let l: Vec<u32> = s.yerler[y].nesneler.iter().copied().filter(|i| ara.as_ref().is_none_or(|a| s.nesne[*i as usize].kimlik.contains(a))).collect();
            if js { jyaz(json!(l.iter().map(|i| nesne_json(&s, *i)).collect::<Vec<_>>())); }
            else { for i in &l { let n = &s.nesne[*i as usize]; let ((a, b), k) = (n.kutu(), n.konum()); let v = b - a; yaz!("{:<38} konum {:>8.2} {:>6.2} {:>8.2}   boy {:.2} x {:.2} x {:.2}{}", n.kimlik, k.x, k.y, k.z, v.x, v.y, v.z, if n.don.gizli { "   gizli" } else if n.oynadi() { "   oynatıldı" } else { "" }); } yaz!("{} nesne", l.len()); }
        }
        "bak" => jyaz(nesne_json(&s, nesne_bul(&s, g.soz(1, "nesne")?)?)),
        "havada" => {
            let l = match g.soz.get(1) { Some(y) => s.havada(yer_bul(&s, y)?), None => s.havada_hepsi() };
            let (uzak, yakin): (Vec<_>, Vec<_>) = l.into_iter().partition(|h| !h.yakin);
            if js { let f = |h: &bagaj_cekirdek::sahne::Asili| json!({ "nesne": s.nesne[h.nesne as usize].kimlik, "bosluk": (h.bosluk as f64 * 1000.0).round() / 1000.0, "orta": y3(h.orta), "boy": y3(h.boy), "parca": h.parca }); jyaz(json!({ "havada": uzak.iter().map(f).collect::<Vec<_>>(), "aralik": yakin.iter().map(f).collect::<Vec<_>>() })); }
            else {
                for h in &uzak { yaz!("{:<38} altında {:>6.1} cm   {:.2} x {:.2} x {:.2}   {:.2} {:.2} {:.2}{}", s.nesne[h.nesne as usize].kimlik, h.bosluk * 100.0, h.boy.x, h.boy.y, h.boy.z, h.orta.x, h.orta.y, h.orta.z, if h.parca { "   (nesnenin bir parçası)" } else { "" }); }
                yaz!("{} havada, {} yerde küçük aralık", uzak.len(), yakin.len());
            }
        }
        "kare" => {
            let ad = g.soz(1, "yer ya da nesne")?;
            let (mut k, sec) = kamera_kur(&s, ad)?;
            if let Some(p) = g.nokta("goz")? { k.konum = p; }
            if let Some(p) = g.nokta("hedef")? { k.bak(p); }
            if let Some(a) = g.ek("aci") { k.aci = sayi(a)?.clamp(5.0, 130.0); }
            let yol = PathBuf::from(g.ek("o").unwrap_or("kare.png"));
            let mut r = Resimci::yeni(&mut s, g.boy()?)?;
            r.cek(&s, &Gorunum { kamera: k, ayar, zaman: 3.0, secili: sec.filter(|_| !g.var("isaretsiz")), uzerinde: None }, &yol)?;
            if js { jyaz(json!({ "resim": yol, "goz": y3(k.konum), "yon": k.yon, "egim": k.egim, "aci": k.aci })); } else { yaz!("{}   göz {:.2},{:.2},{:.2}   yön {:.0}°   eğim {:.0}°", yol.display(), k.konum.x, k.konum.y, k.konum.z, k.yon, k.egim); }
        }
        "film" => {
            let ad = g.soz(1, "sahne")?;
            let yol = [PathBuf::from(ad), kok.join(format!("motor/dunya/sahneler/{ad}.json"))].into_iter().find(|p| p.is_file()).ok_or_else(|| Hata::yeni(format!("`{ad}` sahnesi yok; düzenleyicide zaman çizelgesi kaydedilince oluşur")))?;
            let c = Cizelge::oku(&yol)?;
            let klasor = PathBuf::from(g.ek("o").unwrap_or("film"));
            std::fs::create_dir_all(&klasor).map_err(|e| Hata::yeni(format!("{} açılamadı: {e}", klasor.display())))?;
            let fps = g.ek("fps").map(sayi).transpose()?.unwrap_or(30.0).clamp(1.0, 120.0);
            let mut r = Resimci::yeni(&mut s, g.boy()?)?;
            let n = (c.sure * fps).round() as u32;
            let mut k = Kamera::default();
            for i in 0..n {
                let t = i as f32 / fps;
                for j in uygula(&c, t, &mut k, &mut s) { r.cizer.nesne_tazele(&r.q, &mut s, j); }
                r.cek(&s, &Gorunum { kamera: k, ayar, zaman: t, secili: None, uzerinde: None }, &klasor.join(format!("{i:05}.png")))?;
            }
            yaz!("{n} kare: {}", klasor.display());
        }
        ad @ ("tasi" | "don" | "olcek" | "oturt" | "gizle" | "goster" | "sifirla") => {
            let l = if ad == "sifirla" && g.soz(1, "nesne")? == "hepsi" { s.nesne.iter().enumerate().filter(|(_, n)| n.oynadi()).map(|(i, _)| i as u32).collect() } else { vec![nesne_bul(&s, g.soz(1, "nesne")?)?] };
            for &i in &l {
                if let Some(n) = s.kilit(i) { return Err(Hata::yeni(n)); }
                let mut y = s.nesne[i as usize].don;
                match ad {
                    "tasi" => y.kaydir += Vec3::new(g.sayi(2, "x")?, g.sayi(3, "y")?, g.sayi(4, "z")?),
                    "don" => y.don.y += g.sayi(2, "derece")?,
                    "olcek" => y.olcek = (y.olcek * g.sayi(2, "kat")?).clamp(0.01, 100.0),
                    "oturt" => { let b = d.oturt(&mut s, i); if !js { yaz!("{:.1} cm indirildi", b * 100.0); } continue; }
                    "sifirla" => y = Donusum::default(),
                    _ => y.gizli = ad == "gizle",
                }
                d.yap(&mut s, i, y, false);
            }
            let yol = d.yaz(&s)?;
            if js { jyaz(json!({ "dosya": yol, "nesne": l.iter().map(|i| nesne_json(&s, *i)).collect::<Vec<_>>() })); }
            else { for i in &l { let n = &s.nesne[*i as usize]; let k = n.konum(); yaz!("{}   konum {:.2} {:.2} {:.2}   altında {:.1} cm", n.kimlik, k.x, k.y, k.z, s.bosluk(*i) * 100.0); } yaz!("yazıldı: {}", yol.display()); }
        }
        "duzeltmeler" => {
            let l = d.kayitlar(&s);
            if js { jyaz(json!(l)); } else { for k in &l { yaz!("{:<38} kaydır {:?}  dön {:?}  ölçek {}{}", k.nesne, k.kaydir, k.don, k.olcek, if k.gizli { "  gizli" } else { "" }); } yaz!("{} düzeltme{}", l.len(), if d.sahipsiz.is_empty() { String::new() } else { format!(", {} tanesinin nesnesi artık yok", d.sahipsiz.len()) }); }
        }
        k => return Err(Hata::yeni(format!("`{k}` diye bir komut yok. Hepsi için: bagaj-motor yardim"))),
    }
    Ok(())
}

/// Çizelgenin `t` anını kameraya ve nesnelere uygular; oynayan nesneleri döndürür
pub fn uygula(c: &Cizelge, t: f32, k: &mut Kamera, s: &mut Sahne) -> Vec<u32> {
    let mut l = vec![];
    for (hedef, izler) in &c.iz {
        let al = |a: &str| izler.get(a).and_then(|i| i.deger(t));
        if hedef == KAMERA {
            for (a, y) in [("x", &mut k.konum.x), ("y", &mut k.konum.y), ("z", &mut k.konum.z), ("yon", &mut k.yon), ("egim", &mut k.egim), ("aci", &mut k.aci)] { if let Some(v) = al(a) { *y = v; } }
        } else if let Some(i) = s.bul(hedef) {
            let (mut d, a) = (s.nesne[i as usize].don, s.nesne[i as usize].ayak());
            for (ad, y, kok) in [("x", &mut d.kaydir.x, a.x), ("y", &mut d.kaydir.y, a.y), ("z", &mut d.kaydir.z, a.z), ("dx", &mut d.don.x, 0.0), ("dy", &mut d.don.y, 0.0), ("dz", &mut d.don.z, 0.0), ("olcek", &mut d.olcek, 0.0)] { if let Some(v) = al(ad) { *y = v - kok; } }
            if d != s.nesne[i as usize].don { s.donustur(i, d); l.push(i); }
        }
    }
    l
}

#[cfg(test)]
mod sinama {
    use super::*;
    fn g(s: &str) -> Girdi {
        Girdi::coz(s.split(' ').map(String::from)).unwrap()
    }
    #[test]
    fn eksi_sayilar_ek_sanilmaz() {
        let q = g("tasi kulube/yatak-1 -0.5 0,25 -3 --json");
        assert_eq!((q.sayi(2, "").unwrap(), q.sayi(3, "").unwrap(), q.sayi(4, "").unwrap()), (-0.5, 0.25, -3.0));
        assert!(q.var("json"));
    }
    #[test]
    fn ekler_degerini_alir() {
        let q = g("kare kulube -o a.png --goz -92,3,56 --boy 640x360 --gece");
        assert_eq!((q.ek("o"), q.boy().unwrap(), q.nokta("goz").unwrap()), (Some("a.png"), (640, 360), Some(Vec3::new(-92.0, 3.0, 56.0))));
        assert_eq!(q.soz, ["kare", "kulube"]);
        assert!(Girdi::coz(["--boy".to_string()]).is_err());
        assert!(g("kare x --boy 0x9").boy().is_err());
        assert!(sayi("nan").is_err());
    }
}
