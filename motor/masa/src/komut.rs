//! Komut satırı: düzenleyicinin yaptığı her iş yazıyla da yapılır. Yapay zekâ ve betikler bunu kullanır.

use crate::paketle;
use bagaj_cekirdek::{
    Hata, adlar,
    cizim::{self, Ayar, Cizer, Fener, Gorunum},
    duzeltme::Duzeltmeler,
    kamera::Kamera,
    kisi::{KISILER, KisiAn, Poz},
    oyna::an,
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
  bagaj-motor film <sahne> -o film.mp4     zaman çizelgesini videoya çeker (-o klasör: PNG kareler)
  bagaj-motor kare <sahne> --zaman 1.5     zaman çizelgesinin tek bir anını çeker (--goz, --kisi üstüne eklenir)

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
  kare için:          --goz x,y,z  --hedef x,y,z  --aci 58  --isaretsiz
                      --kisi bertug:kos@x,z,yön,y   sahneye kişi koyar, birden çok yazılabilir (yön ve y yazılmayabilir)
                      --fener x,y,z,x,y,z           fenerin yeri ve baktığı nokta; yazılmazsa kameranın elinde
  kare ve film için:  --boy 1600x900  --gece  --yagmur 0.6  --simsek 1  --lamba 0 (elektrik kesik)
                      --seyrelt x,z,yarıçap   o dairedeki ağaçlar çizilmez, birden çok yazılabilir
  film için:          --fps 30  --bulanik 4 (hareket bulanıklığı)  --ses muzik.mp3
                      --aralik 6.5,7  yalnız o saniyeler; kare sıraları filmin tamamındakiyle aynı
";

/// Komut satırı: sözcükler ve ekler
#[derive(Default, Debug)]
pub struct Girdi {
    pub soz: Vec<String>,
    ek: Vec<(String, String)>,
}
/// Yanına değer alan ekler ve tek başına yazılanlar
const DEGERLI: [&str; 18] = ["seyrelt", "lamba", "aralik", "kok", "o", "boy", "goz", "hedef", "aci", "fps", "resim", "kisi", "fener", "yagmur", "simsek", "ses", "bulanik", "zaman"];
const YALNIZ: [&str; 7] = ["json", "gece", "isaretsiz", "surum", "yardim", "h", "help"];

impl Girdi {
    pub fn coz(l: impl IntoIterator<Item = String>) -> Result<Self, Hata> {
        let mut g = Self::default();
        let mut l = l.into_iter();
        while let Some(s) = l.next() {
            let ad = s.strip_prefix("--").or_else(|| s.strip_prefix('-').filter(|k| k.len() == 1 && k.chars().all(char::is_alphabetic)));
            let Some(a) = ad else { g.soz.push(s); continue };
            let (a, esit) = a.split_once('=').map_or((a, None), |(a, d)| (a, Some(d.to_string())));
            if DEGERLI.contains(&a) {
                let d = match esit { Some(d) => d, None => l.next().ok_or_else(|| Hata::yeni(format!("{s} yanına bir değer ister")))? };
                g.ek.push((a.into(), d));
            } else if esit.is_none() && YALNIZ.contains(&a) { g.ek.push((a.into(), String::new())); } else {
                // yanlış yazılan ek sessizce yutulursa çıkan resim istenene benzemez
                let yakin = DEGERLI.iter().chain(&YALNIZ).min_by_key(|b| fark(a, b)).unwrap();
                return Err(Hata::yeni(if YALNIZ.contains(&a) { format!("--{a} yanına değer almaz") } else { format!("--{a} diye bir ek yok; --{yakin} mi denmek istendi? Hepsi için: bagaj-motor yardim") }));
            }
        }
        Ok(g)
    }
    pub fn ek(&self, ad: &str) -> Option<&str> {
        self.ek.iter().find(|(a, _)| a == ad).map(|(_, d)| d.as_str())
    }
    /// Birden çok yazılabilen ekin bütün değerleri
    fn hepsi<'a>(&'a self, ad: &'a str) -> impl Iterator<Item = &'a str> { self.ek.iter().filter(move |(a, _)| a == ad).map(|(_, d)| d.as_str()) }
    fn var(&self, ad: &str) -> bool {
        self.ek(ad).is_some()
    }
    fn soz(&self, i: usize, ne: &str) -> Result<&str, Hata> {
        self.soz.get(i).map(String::as_str).ok_or_else(|| Hata::yeni(format!("eksik: {ne}. Örnekler için: bagaj-motor yardim")))
    }
    fn sayi(&self, i: usize, ne: &str) -> Result<f32, Hata> {
        sayi(self.soz(i, ne)?)
    }
    /// Görünüş: sahnenin kendi ayarı ya da varsayılan; komut satırında yazılanlar üstüne geçer
    fn ayar(&self, taban: Ayar) -> Result<Ayar, Hata> {
        let mut a = if self.var("gece") { Ayar::gece() } else { taban };
        if self.var("fener") { a.fener = true; }
        for (ad, y) in [("yagmur", &mut a.yagmur), ("simsek", &mut a.simsek), ("lamba", &mut a.lamba)] { if let Some(v) = self.ek(ad) { *y = sayi(v)?.clamp(0.0, 1.5); } }
        Ok(a)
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
/// İki sözcüğün kaç harf uzakta olduğu
fn fark(a: &str, b: &str) -> usize {
    let (a, b): (Vec<char>, Vec<char>) = (a.chars().collect(), b.chars().collect());
    let mut s: Vec<usize> = (0..=b.len()).collect();
    for i in 1..=a.len() {
        let mut once = std::mem::replace(&mut s[0], i);
        for j in 1..=b.len() { let y = (once + (a[i - 1] != b[j - 1]) as usize).min(s[j] + 1).min(s[j - 1] + 1); once = std::mem::replace(&mut s[j], y); }
    }
    s[b.len()]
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

/// `ad[:poz]@x,z[,yön[,y]]`; y verilmezse yere basar
fn kisi_coz(s: &str, zemin: &dyn Fn(f32, f32) -> f32) -> Result<KisiAn, Hata> {
    let hata = || Hata::yeni(format!("`{s}` anlaşılmadı. Örnek: --kisi bertug:kos@-205.3,84.3,90   (ad:poz@x,z,yön,y)"));
    let (kim, yer) = s.split_once('@').ok_or_else(hata)?;
    let (ad, poz) = kim.split_once(':').unwrap_or((kim, "dur"));
    if !KISILER.iter().any(|k| k.0 == ad) { return Err(Hata::yeni(format!("`{ad}` diye biri yok. Olanlar: {}", KISILER.map(|k| k.0).join(", ")))); }
    let l = yer.split(',').map(sayi).collect::<Result<Vec<_>, _>>()?;
    let [x, z, ..] = l[..] else { return Err(hata()) };
    let mut k = KisiAn::yeni(ad, Vec3::new(x, l.get(3).copied().unwrap_or_else(|| zemin(x, z)), z), l.get(2).copied().unwrap_or(0.0));
    let (p, emek) = if poz == "dort" { (Poz::Kos, 1.0) } else { (Poz::coz(poz).ok_or_else(|| Hata::yeni(format!("`{poz}` diye bir poz yok. Olanlar: dort, {}", Poz::HEPSI.map(|p| p.0).join(", "))))?, 0.0) };
    (k.durus.poz, k.durus.emek, k.durus.zaman, k.durus.evre) = (p, emek, 3.0, 1.15);
    k.durus.hiz = match p { Poz::Kos => 5.0, Poz::Yuru => 1.3, _ => 0.0 };
    Ok(k)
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

/// Komut satırından gelip görüntünün üstüne geçenler: kamera, kişiler, fener
#[derive(Default)]
struct Ustune { goz: Option<Vec3>, hedef: Option<Vec3>, aci: Option<f32>, kisi: Vec<KisiAn>, fener: Option<Fener>, seyrelt: Vec<[f32; 3]> }
impl Ustune {
    fn oku(g: &Girdi, zemin: &dyn Fn(f32, f32) -> f32) -> Result<Self, Hata> {
        let fener = g.ek("fener").map(|d| -> Result<Fener, Hata> {
            let l = d.split(',').map(sayi).collect::<Result<Vec<_>, _>>()?;
            let [x, y, z, a, b, c] = l[..] else { return Err(Hata::yeni("--fener altı sayı ister: nerede x,y,z ve nereye bakıyor x,y,z")) };
            let (yer, h) = (Vec3::new(x, y, z), Vec3::new(a, b, c));
            Ok(Fener { yer, yon: (h - yer).normalize_or(Vec3::NEG_Z), guc: 1.0, elde: false })
        }).transpose()?;
        Ok(Self { goz: g.nokta("goz")?, hedef: g.nokta("hedef")?, aci: g.ek("aci").map(sayi).transpose()?.map(|a| a.clamp(5.0, 130.0)), kisi: g.hepsi("kisi").map(|q| kisi_coz(q, zemin)).collect::<Result<_, _>>()?, fener, seyrelt: g.hepsi("seyrelt").map(|d| { let l = d.split(',').map(sayi).collect::<Result<Vec<_>, _>>()?; <[f32; 3]>::try_from(l).map_err(|_| Hata::yeni("--seyrelt üç sayı ister: x,z,yarıçap")) }).collect::<Result<_, _>>()? })
    }
    fn kamera(&self, k: &mut Kamera) {
        if let Some(p) = self.goz { k.konum = p; }
        if let Some(p) = self.hedef { k.bak(p); }
        if let Some(a) = self.aci { k.aci = a; }
    }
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
    /// Zaman çizelgesinin `t` anı: kamera, nesneler, kişiler, fener, hava
    fn sahne(&mut self, s: &mut Sahne, c: &Cizelge, ayar: Ayar, t: f32, ust: &Ustune) -> Result<image::RgbImage, Hata> {
        let mut k = Kamera::default();
        kamerayi_koy(c, t + 1.0 / 120.0, &mut k);
        let sonra = k.konum;
        kamerayi_koy(c, t - 1.0 / 120.0, &mut k);
        let hiz = (sonra - k.konum) * 60.0;
        for j in uygula(c, t, &mut k, s) { self.cizer.nesne_tazele(&self.q, s, j); }
        ust.kamera(&mut k);
        let mut a = an(c, t, ayar, &k, &|x, z| s.zemin.y(x, z));
        a.kisi.extend(ust.kisi.iter().cloned());
        self.cizer.kisiler(&self.dev, &self.q, s, &a.kisi, k.konum)?;
        self.resim(s, &Gorunum { fener: ust.fener.or(a.fener), hiz, ..Gorunum::yeni(k, a.ayar, t) })
    }
    fn resim(&mut self, s: &Sahne, g: &Gorunum) -> Result<image::RgbImage, Hata> {
        self.cizer.ciz(&self.dev, &self.q, s, g);
        Ok(image::DynamicImage::from(self.cizer.resim(&self.dev, &self.q)?).to_rgb8())
    }
    fn cek(&mut self, s: &Sahne, g: &Gorunum, yol: &Path) -> Result<(), Hata> {
        let r = self.resim(s, g)?;
        r.save(yol).map_err(|e| Hata::yeni(format!("{} yazılamadı: {e}", yol.display())))
    }
}

/// `--aralik 6.8,7.4`: filmin yalnız o parçası çekilir. Kare sıraları filmin tamamındakiyle aynıdır
fn aralik(d: Option<&str>, sure: f32, fps: f32) -> Result<std::ops::Range<u32>, Hata> {
    let n = (sure * fps).round() as u32;
    let Some(d) = d else { return Ok(0..n) };
    let yanlis = || Hata::yeni(format!("--aralik başlangıç ve bitiş ister, saniye: --aralik 1.5,3 (sahne {sure:.1} sn)"));
    let (a, b) = d.split_once(',').ok_or_else(yanlis)?;
    let sira = |s: &str| sayi(s).map(|v| (v * fps).round().max(0.0) as u32);
    let r = sira(a)?..sira(b)?.min(n);
    if r.is_empty() { Err(yanlis()) } else { Ok(r) }
}
/// `kare` için sahne dosyası. Aynı adda hem yer hem sahne olabilir (`kule`): sahne, `--zaman` yazılınca seçilir
fn kare_sahnesi(kok: &Path, ad: &str, yer: bool, zaman: bool) -> Option<PathBuf> {
    sahne_dosyasi(kok, ad).filter(|_| zaman || !yer)
}
/// Verilen ad bir zaman çizelgesiyse dosyası: yol ya da `motor/dunya/sahneler` içindeki adı
fn sahne_dosyasi(kok: &Path, ad: &str) -> Option<PathBuf> {
    [PathBuf::from(ad), kok.join(format!("motor/dunya/sahneler/{ad}.json"))].into_iter().find(|p| p.is_file() && p.extension().is_some_and(|u| u == "json"))
}

/// Ara kareleri ışık değeriyle ortalar: hareketli olan bulanır, duran keskin kalır
struct Ortala { top: Vec<f32>, n: u32, tek: Vec<u8>, isik: Vec<f32> }
impl Ortala {
    fn yeni(boy: usize) -> Self { Self { top: vec![0.0; boy], n: 0, tek: vec![], isik: (0..256).map(|i| { let c = i as f32 / 255.0; if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) } }).collect() } }
    fn ekle(&mut self, r: &[u8]) {
        if self.n == 0 { self.tek = r.to_vec(); self.top.iter_mut().zip(r).for_each(|(t, v)| *t = self.isik[*v as usize]); } else { self.top.iter_mut().zip(r).for_each(|(t, v)| *t += self.isik[*v as usize]); }
        self.n += 1;
    }
    /// Ortalamayı verir, yeni kare için boşalır
    fn al(&mut self) -> Vec<u8> {
        let n = std::mem::take(&mut self.n);
        if n <= 1 { return std::mem::take(&mut self.tek); }
        self.top.iter().map(|t| { let c = t / n as f32; let v = if c <= 0.0031308 { c * 12.92 } else { 1.055 * c.powf(1.0 / 2.4) - 0.055 }; (v * 255.0 + 0.5) as u8 }).collect()
    }
}

/// Filmin yazıldığı yer: ffmpeg'e akan kareler ya da PNG klasörü
enum Yazici { Video(std::process::Child), Klasor(PathBuf) }
impl Yazici {
    fn ac(yol: &Path, boy: (u32, u32), fps: f32, ses: Option<&str>) -> Result<Self, Hata> {
        if !yol.extension().is_some_and(|u| ["mp4", "mov", "mkv"].iter().any(|v| u.eq_ignore_ascii_case(v))) {
            std::fs::create_dir_all(yol).map_err(|e| Hata::yeni(format!("{} açılamadı: {e}", yol.display())))?;
            return Ok(Self::Klasor(yol.into()));
        }
        if boy.0 % 2 + boy.1 % 2 > 0 { return Err(Hata::yeni("video için en ve boy çift sayı olmalı")); }
        let mut c = std::process::Command::new(std::env::var_os("FFMPEG").unwrap_or("ffmpeg".into()));
        c.args(["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", &format!("{}x{}", boy.0, boy.1), "-r", &fps.to_string(), "-i", "-"]);
        if let Some(s) = ses { c.args(["-i", s, "-c:a", "aac", "-b:a", "256k", "-shortest"]); }
        c.args(["-c:v", "libx264", "-preset", "veryfast", "-crf", "13", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart"]).arg(yol).stdin(std::process::Stdio::piped());
        c.spawn().map(Self::Video).map_err(|e| Hata::yeni(format!("ffmpeg çalışmadı ({e}). Video yerine PNG kareler için -o yanına bir klasör adı yazılır")))
    }
    fn kare(&mut self, i: u32, r: image::RgbImage) -> Result<(), Hata> {
        match self {
            Self::Klasor(k) => { let y = k.join(format!("{i:05}.png")); r.save(&y).map_err(|e| Hata::yeni(format!("{} yazılamadı: {e}", y.display()))) }
            Self::Video(c) => { use std::io::Write; c.stdin.as_mut().unwrap().write_all(&r).map_err(|e| Hata::yeni(format!("ffmpeg kareyi almadı: {e}"))) }
        }
    }
    fn bitir(self) -> Result<(), Hata> {
        let Self::Video(mut c) = self else { return Ok(()) };
        drop(c.stdin.take());
        c.wait().ok().filter(|s| s.success()).map(|_| ()).ok_or_else(|| Hata::yeni("ffmpeg videoyu bitiremedi"))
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
    let ayar = g.ayar(Ayar::default())?;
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
            let ad = g.soz(1, "yer, nesne ya da sahne")?;
            let (yol, zaman) = (PathBuf::from(g.ek("o").unwrap_or("kare.png")), g.ek("zaman").map(sayi).transpose()?);
            let ust = Ustune::oku(g, &|x, z| s.zemin.y(x, z))?;
            let yer = kamera_kur(&s, ad);
            if let Some(y) = kare_sahnesi(kok, ad, yer.is_ok(), zaman.is_some()) { // zaman çizelgesinin tek bir anı
                let c = Cizelge::oku(&y)?;
                let mut r = Resimci::yeni(&mut s, g.boy()?)?;
                r.cizer.seyrelt(&r.q, &s, &[&c.seyrelt[..], &ust.seyrelt].concat());
                r.sahne(&mut s, &c, g.ayar(c.ayar.unwrap_or_default())?, zaman.unwrap_or(0.0), &ust)?.save(&yol).map_err(|e| Hata::yeni(format!("{} yazılamadı: {e}", yol.display())))?;
                yaz!("{}", yol.display());
                return Ok(());
            }
            let (mut k, sec) = yer?;
            ust.kamera(&mut k);
            let mut r = Resimci::yeni(&mut s, g.boy()?)?;
            r.cizer.seyrelt(&r.q, &s, &ust.seyrelt);
            r.cizer.kisiler(&r.dev, &r.q, &s, &ust.kisi, k.konum)?;
            r.cek(&s, &Gorunum { secili: sec.filter(|_| !g.var("isaretsiz")), fener: ust.fener, ..Gorunum::yeni(k, ayar, zaman.unwrap_or(3.0)) }, &yol)?;
            if js { jyaz(json!({ "resim": yol, "goz": y3(k.konum), "yon": k.yon, "egim": k.egim, "aci": k.aci })); } else { yaz!("{}   göz {:.2},{:.2},{:.2}   yön {:.0}°   eğim {:.0}°", yol.display(), k.konum.x, k.konum.y, k.konum.z, k.yon, k.egim); }
        }
        "film" => {
            let ad = g.soz(1, "sahne")?;
            let c = Cizelge::oku(&sahne_dosyasi(kok, ad).ok_or_else(|| Hata::yeni(format!("`{ad}` sahnesi yok; düzenleyicide zaman çizelgesi kaydedilince oluşur")))?)?;
            let (yol, boy, ayar) = (PathBuf::from(g.ek("o").unwrap_or("film.mp4")), g.boy()?, g.ayar(c.ayar.unwrap_or_default())?);
            let fps = g.ek("fps").map(sayi).transpose()?.unwrap_or(30.0).clamp(1.0, 120.0);
            let ara = g.ek("bulanik").map(sayi).transpose()?.unwrap_or(1.0).clamp(1.0, 32.0) as u32;
            let ust = Ustune::oku(g, &|x, z| s.zemin.y(x, z))?;
            let kareler = aralik(g.ek("aralik"), c.sure, fps)?;
            let mut y = Yazici::ac(&yol, boy, fps, g.ek("ses"))?;
            let mut r = Resimci::yeni(&mut s, boy)?;
            r.cizer.seyrelt(&r.q, &s, &[&c.seyrelt[..], &ust.seyrelt].concat());
            let (n, mut ort, bas) = (kareler.len() as u32, Ortala::yeni((boy.0 * boy.1 * 3) as usize), std::time::Instant::now());
            for (sira, i) in (1..).zip(kareler) {
                // obtüratör karenin yarısı kadar açık kalır; ara kareler o süreye yayılır
                for j in 0..ara { let t = (i as f32 + if ara > 1 { (j as f32 + 0.5) / ara as f32 * 0.5 } else { 0.0 }) / fps; ort.ekle(&r.sahne(&mut s, &c, ayar, t, &ust)?.into_raw()); }
                y.kare(i, image::RgbImage::from_raw(boy.0, boy.1, ort.al()).unwrap())?;
                if sira % 12 == 0 || sira == n { eprint!("\r{sira} / {n} kare, kare başına {:.2} sn   ", bas.elapsed().as_secs_f32() / sira as f32); }
            }
            eprintln!();
            y.bitir()?;
            yaz!("{}   {n} kare, {:.1} sn", yol.display(), n as f32 / fps);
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

fn kamerayi_koy(c: &Cizelge, t: f32, k: &mut Kamera) {
    for (a, y) in [("x", &mut k.konum.x), ("y", &mut k.konum.y), ("z", &mut k.konum.z), ("yon", &mut k.yon), ("egim", &mut k.egim), ("aci", &mut k.aci)] { if let Some(v) = c.deger(KAMERA, a, t) { *y = v; } }
}
/// Çizelgenin `t` anını kameraya ve nesnelere uygular; oynayan nesneleri döndürür
pub fn uygula(c: &Cizelge, t: f32, k: &mut Kamera, s: &mut Sahne) -> Vec<u32> {
    let mut l = vec![];
    for (hedef, izler) in &c.iz {
        let al = |a: &str| izler.get(a).and_then(|i| i.deger(t));
        if hedef == KAMERA {
            kamerayi_koy(c, t, k);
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
    /// `--ad=değer` de geçer; yanlış yazılan ek sessizce yutulmaz
    #[test]
    fn esittirle_yazilan_ek_de_okunur_bilinmeyen_ek_hata_verir() {
        let q = g("kare kule --goz=-204,24.7,87.3 --aci=80 --gece --boy=640x360");
        assert_eq!((q.nokta("goz").unwrap(), q.ek("aci"), q.boy().unwrap()), (Some(Vec3::new(-204.0, 24.7, 87.3)), Some("80"), (640, 360)));
        assert!(q.var("gece"));
        let h = Girdi::coz(["kare", "kule", "--goss", "1,2,3"].map(String::from)).unwrap_err().to_string();
        assert!(h.contains("--goss") && h.contains("--goz"), "{h}");
        assert!(Girdi::coz(["--gece=1".to_string()]).is_err());
    }
    /// Hareket bulanıklığı ışık değeriyle ortalanır: siyahla beyazın ortası gözün gördüğü gridir
    #[test]
    fn ara_kareler_isik_degeriyle_ortalanir() {
        let mut o = Ortala::yeni(3);
        o.ekle(&[0, 255, 100]);
        o.ekle(&[255, 255, 100]);
        assert_eq!(o.al(), [188, 255, 100]);
        o.ekle(&[7, 8, 9]);
        assert_eq!(o.al(), [7, 8, 9]);
    }
    #[test]
    fn sahnenin_kendi_gorunusu_kullanilir_ek_yazilirsa_o_gecer() {
        let sahne = Ayar { yagmur: 0.9, ..Ayar::gece() };
        assert_eq!(g("film kosu").ayar(sahne).unwrap(), sahne);
        assert_eq!(g("film kosu --yagmur 0.2").ayar(sahne).unwrap(), Ayar { yagmur: 0.2, ..sahne });
        assert_eq!(g("kare kule --gece").ayar(Ayar::default()).unwrap(), Ayar::gece());
        assert!(g("film kosu --yagmur cok").ayar(sahne).is_err());
    }
    /// `kule` hem yer hem sahne: `--goz` ile yer çekilmek istenince sahne araya girip kamerayı yutmasın
    #[test]
    fn yerle_ayni_adli_sahne_ancak_zaman_yazilinca_secilir() {
        let kok = Path::new(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."));
        assert!(kare_sahnesi(kok, "kule", true, false).is_none(), "yer beklenirdi");
        assert!(kare_sahnesi(kok, "kule", true, true).is_some());
        assert!(kare_sahnesi(kok, "kosu", false, false).is_some(), "yer olmayan ad sahnedir");
        assert!(kare_sahnesi(kok, "olmayan", false, true).is_none());
    }
    /// Uzun filmin bir anı düzeltilince yalnız o parça yeniden çekilir; kareler eskisinin üstüne oturur
    #[test]
    fn aralik_filmin_kare_siralarini_korur() {
        assert_eq!(aralik(None, 7.3, 24.0).unwrap(), 0..175);
        assert_eq!(aralik(Some("6.5,7"), 7.3, 24.0).unwrap(), 156..168);
        assert_eq!(aralik(Some("6.5,99"), 7.3, 24.0).unwrap(), 156..175, "sahnenin sonunda biter");
        assert!(aralik(Some("7,6"), 7.3, 24.0).is_err());
        assert!(aralik(Some("8,9"), 7.3, 24.0).is_err(), "sahnenin dışında");
        assert!(aralik(Some("6.5"), 7.3, 24.0).is_err());
        assert!(aralik(Some("bir,iki"), 7.3, 24.0).is_err());
    }
    #[test]
    fn mp4_tek_sayili_boyu_kabul_etmez() {
        assert!(Yazici::ac(Path::new("x.mp4"), (641, 360), 24.0, None).is_err());
    }
    /// `--kisi bertug:kos@x,z,yön`: sahneye konacak kişi
    #[test]
    fn kisi_eki_ad_poz_ve_yeri_okur() {
        let z = |_: f32, _: f32| 7.0;
        let k = kisi_coz("bertug:dort@-200,80.5,90", &z).unwrap();
        assert_eq!((k.ad.as_str(), k.yer, k.yon, k.durus.poz, k.durus.emek), ("bertug", Vec3::new(-200.0, 7.0, 80.5), 90.0, Poz::Kos, 1.0));
        let k = kisi_coz("ozan@-203.66,85.5,90,22.9", &z).unwrap();
        assert_eq!((k.yer.y, k.durus.poz), (22.9, Poz::Dur));
        for k in ["hayalet@1,2", "bertug:ucar@1,2", "bertug", "bertug@1"] { assert!(kisi_coz(k, &z).is_err(), "{k}"); }
    }
}
