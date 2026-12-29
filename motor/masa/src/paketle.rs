//! Oyunu dışarı çıkarır: itch.io zip'i, tek dosyalık Windows ve Linux programı.

use bagaj_cekirdek::Hata;
use bagaj_oynatici::paket;
use std::{fs, io::{Read, Write}, path::{Path, PathBuf}};
use zip::{CompressionMethod, ZipWriter, write::SimpleFileOptions};

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Tur { Itch, Windows, Linux }
impl Tur {
    pub fn coz(s: &str) -> Option<Self> {
        match s.to_lowercase().as_str() { "itch" | "zip" | "web" => Some(Self::Itch), "exe" | "windows" => Some(Self::Windows), "linux" => Some(Self::Linux), _ => None }
    }
}
pub struct Sonuc { pub yol: PathBuf, pub boy: u64, pub not: Vec<String> }

/// Oyuna giren klasörler. Araçlar, belgeler ve motorun kendisi girmez
const KLASOR: [&str; 7] = ["css", "lib", "src", "yazi", "ses", "gorsel", "model"];
const FILM: [&str; 2] = ["video/film.mp4", "video/film-4k.mp4"];

fn hata(ne: &str, y: &Path) -> impl FnOnce(std::io::Error) -> Hata {
    let s = format!("{} {ne}", y.display());
    move |e| Hata::yeni(format!("{s}: {e}"))
}
fn gez(k: &Path, kok: &Path, l: &mut Vec<(String, PathBuf)>) -> Result<(), Hata> {
    let mut d: Vec<_> = fs::read_dir(k).map_err(hata("okunamadı", k))?.flatten().map(|e| e.path()).collect();
    d.sort();
    for y in d {
        let ad = y.file_name().unwrap_or_default().to_string_lossy().to_string();
        if ad.starts_with('.') || ad == "Thumbs.db" { continue; }
        if y.is_dir() { gez(&y, kok, l)?; } else { l.push((y.strip_prefix(kok).unwrap().components().map(|c| c.as_os_str().to_string_lossy()).collect::<Vec<_>>().join("/"), y)); }
    }
    Ok(())
}
/// Yayın sayfası: yalnız Claude'da anlamı olan satırlar çıkar, büyük film varsa adı yazılır
pub fn sayfa(html: &str, film4k: bool) -> String {
    let s: String = html.lines().filter(|l| !["rel=\"artifact-thumbnail\"", "name=\"claude:search\"", "<claude-share>"].iter().any(|a| l.contains(a))).flat_map(|l| [l, "\n"]).collect();
    let ek = if film4k { "<meta name=\"film-4k\" content=\"./video/film-4k.mp4\">\n" } else { "" };
    s.replacen("<html lang=\"tr\">", "<html lang=\"tr\" class=\"menulu\">", 1).replacen("<meta name=\"viewport\"", &format!("{ek}<meta name=\"description\" content=\"Bagaj: yağmurlu bir ormanda geçen birinci şahıs korku oyunu ve onu başlatan kısa film.\">\n<meta name=\"viewport\""), 1)
}

/// Oyunu zip'e koyar; dosya sayısını ve açılmış boyu döndürür
fn zip_yaz(kok: &Path, hedef: &Path, soyle: &dyn Fn(String)) -> Result<(usize, u64, Vec<String>), Hata> {
    let mut l = vec![];
    for k in KLASOR { gez(&kok.join(k), kok, &mut l)?; }
    l.extend(FILM.iter().map(|f| (f.to_string(), kok.join(f))).filter(|(_, y)| y.is_file()));
    let film4k = l.iter().any(|(a, _)| a == FILM[1]);
    if !l.iter().any(|(a, _)| a == FILM[0]) { return Err(Hata::yeni("video/film.mp4 yok; oyun açılış filmi olmadan paketlenmez")); }
    let dosya = fs::File::create(hedef).map_err(hata("yazılamadı", hedef))?;
    let mut z = ZipWriter::new(std::io::BufWriter::new(dosya));
    let bozuk = |e: zip::result::ZipError| Hata::yeni(format!("paket yazılamadı: {e}"));
    let sec = |ad: &str| SimpleFileOptions::default().unix_permissions(0o644).large_file(false).compression_method(if ["mp4", "mp3", "m4a", "ogg", "jpg", "jpeg", "png", "webp", "woff2", "gz", "webm"].contains(&ad.rsplit('.').next().unwrap_or("")) { CompressionMethod::Stored } else { CompressionMethod::Deflated });
    let (mut n, mut boy, mut not) = (0, 0u64, vec![]);
    let mut koy = |z: &mut ZipWriter<_>, ad: &str, r: &mut dyn Read| -> Result<u64, Hata> {
        z.start_file(ad, sec(ad)).map_err(bozuk)?;
        let b = std::io::copy(r, z).map_err(|e| Hata::yeni(format!("{ad} paketlenemedi: {e}")))?;
        n += 1;
        boy += b;
        if b > 200 * 1024 * 1024 { not.push(format!("{ad} 200 MB'tan büyük, itch.io kabul etmez")); }
        if ad.len() > 240 { not.push(format!("{ad} adı çok uzun")); }
        Ok(b)
    };
    let html = fs::read_to_string(kok.join("index.html")).map_err(hata("okunamadı", &kok.join("index.html")))?;
    koy(&mut z, "index.html", &mut sayfa(&html, film4k).as_bytes())?;
    // elle konan ses kayıtlarının listesi
    let mut kayit: Vec<&str> = l.iter().filter_map(|(a, _)| a.strip_prefix("ses/kayitlar/")).filter(|a| ["mp3", "m4a", "aac", "mp4", "ogg", "opus", "wav", "webm"].contains(&a.rsplit('.').next().unwrap_or("").to_lowercase().as_str())).collect();
    kayit.sort();
    koy(&mut z, "ses/kayitlar/liste.txt", &mut kayit.join("\n").as_bytes())?;
    for (i, (ad, y)) in l.iter().enumerate() {
        if ad == "ses/kayitlar/liste.txt" { continue; }
        if i % 8 == 0 { soyle(format!("Paketleniyor: {i}/{}", l.len())); }
        koy(&mut z, ad, &mut fs::File::open(y).map_err(hata("açılamadı", y))?)?;
    }
    z.finish().map_err(bozuk)?.flush().map_err(hata("yazılamadı", hedef))?;
    Ok((n, boy, not))
}

/// Oynatıcı şablonu: önce motorun içindeki hazır program, yoksa yeni derlenmiş olan
fn sablon(kok: &Path, tur: Tur) -> Result<Vec<u8>, Hata> {
    let l = if tur == Tur::Windows { ["motor/program/oynatici.exe", "motor/target/x86_64-pc-windows-gnu/dagitim/bagaj-oynatici.exe"] } else { ["motor/program/oynatici-linux", "motor/target/dagitim/bagaj-oynatici"] };
    l.iter().find_map(|y| fs::read(kok.join(y)).ok()).ok_or_else(|| Hata::yeni(format!("{} yok; motor/araclar/derle.sh onu üretir", l[0])))
}

pub fn klasor(kok: &Path) -> PathBuf {
    kok.join("motor").join("cikti") // Windows klasör penceresi düz bölü çizgisini tanımaz
}
pub fn paketle(kok: &Path, tur: Tur, soyle: &dyn Fn(String)) -> Result<Sonuc, Hata> {
    let k = klasor(kok);
    fs::create_dir_all(&k).map_err(hata("açılamadı", &k))?;
    let sab = if tur == Tur::Itch { vec![] } else { sablon(kok, tur)? }; // eksikse uzun işe başlamadan söylensin
    let zip = k.join(if tur == Tur::Itch { "bagaj-itch.zip" } else { "paket.gecici" });
    let (n, boy, mut not) = zip_yaz(kok, &zip, soyle)?;
    if tur == Tur::Itch {
        if n > 1000 { not.push(format!("{n} dosya var; itch.io en çok 1000 kabul eder")); }
        if boy > 500 * 1024 * 1024 { not.push(format!("açılmış hâli {} MB; itch.io en çok 500 MB kabul eder", boy >> 20)); }
        return Ok(Sonuc { boy: fs::metadata(&zip).map_or(0, |m| m.len()), yol: zip, not });
    }
    soyle("Program yazılıyor".into());
    let yol = k.join(if tur == Tur::Windows { "Bagaj.exe" } else { "Bagaj" });
    let boy = paket::ekle(&sab, &zip, &yol).map_err(hata("yazılamadı", &yol))?;
    fs::remove_file(&zip).map_err(hata("silinemedi", &zip))?;
    if tur == Tur::Windows { return Ok(Sonuc { yol, boy, not }); }
    // Linux: çalıştırma izni indirmede kaybolmasın diye zip içinde
    let zl = k.join("Bagaj-linux.zip");
    let mut z = ZipWriter::new(fs::File::create(&zl).map_err(hata("yazılamadı", &zl))?);
    let bozuk = |e: zip::result::ZipError| Hata::yeni(format!("paket yazılamadı: {e}"));
    z.start_file("Bagaj", SimpleFileOptions::default().unix_permissions(0o755).compression_method(CompressionMethod::Stored)).map_err(bozuk)?;
    std::io::copy(&mut fs::File::open(&yol).map_err(hata("açılamadı", &yol))?, &mut z).map_err(hata("yazılamadı", &zl))?;
    z.finish().map_err(bozuk)?;
    Ok(Sonuc { boy: fs::metadata(&zl).map_or(0, |m| m.len()), yol: zl, not })
}

/// Klasörü sistemin dosya penceresinde açar
pub fn klasoru_ac(y: &Path) {
    let p = if cfg!(windows) { "explorer" } else if cfg!(target_os = "macos") { "open" } else { "xdg-open" };
    let _ = std::process::Command::new(p).arg(y).spawn();
}

#[cfg(test)]
mod sinama {
    use super::*;
    #[test]
    fn sayfadan_yalniz_claude_satirlari_cikar() {
        let h = "<html lang=\"tr\">\n<head>\n<link rel=\"artifact-thumbnail\" href=\"a.jpg\">\n<meta name=\"claude:search\" content=\"x\">\n<meta name=\"viewport\" content=\"w\">\n</head>\n    <claude-share></claude-share>\n<p>oyun</p>\n</html>\n";
        let s = sayfa(h, true);
        assert!(!s.contains("claude") && !s.contains("artifact"));
        assert!(s.contains("class=\"menulu\"") && s.contains("film-4k") && s.contains("<p>oyun</p>") && s.contains("name=\"viewport\" content=\"w\""));
        assert!(!sayfa(h, false).contains("film-4k"));
    }
}
