//! Oynatıcı: içindeki oyunu kendi penceresinde açar. Kurulum istemez; pencere kapanınca kendisi de kapanır.
#![cfg_attr(windows, windows_subsystem = "windows")]

use bagaj_oynatici::{paket, sunucu::Sunucu};
use std::{path::PathBuf, process::{Child, Command}, time::{Duration, Instant}};

/// Oyunun penceresini açabilecek tarayıcılar: Windows'ta Edge hep vardır
#[cfg(windows)]
fn tarayicilar() -> Vec<PathBuf> {
    let k = ["ProgramFiles(x86)", "ProgramFiles", "LocalAppData"].map(|a| std::env::var_os(a).map(PathBuf::from));
    let mut l = vec![];
    for y in [r"Microsoft\Edge\Application\msedge.exe", r"Google\Chrome\Application\chrome.exe", r"BraveSoftware\Brave-Browser\Application\brave.exe", r"Chromium\Application\chrome.exe"] { l.extend(k.iter().flatten().map(|a| a.join(y))); }
    l.into_iter().filter(|p| p.is_file()).collect()
}
#[cfg(not(windows))]
fn tarayicilar() -> Vec<PathBuf> {
    let mut l: Vec<PathBuf> = vec![];
    if let Some(p) = std::env::var_os("BAGAJ_TARAYICI") { l.push(p.into()); }
    #[cfg(target_os = "macos")]
    l.extend(["Google Chrome", "Microsoft Edge", "Brave Browser", "Chromium"].map(|a| PathBuf::from(format!("/Applications/{a}.app/Contents/MacOS/{a}"))));
    let yol = std::env::var_os("PATH").unwrap_or_default();
    for ad in ["google-chrome-stable", "google-chrome", "chromium", "chromium-browser", "microsoft-edge-stable", "microsoft-edge", "brave-browser", "vivaldi"] { l.extend(std::env::split_paths(&yol).map(|k| k.join(ad))); }
    l.into_iter().filter(|p| p.is_file()).collect()
}
/// Kayıtlı oyunların durduğu klasör
fn klasor() -> PathBuf {
    let ev = |a: &str| std::env::var_os(a).filter(|s| !s.is_empty()).map(PathBuf::from);
    if cfg!(windows) { ev("LOCALAPPDATA").unwrap_or_else(std::env::temp_dir).join("BagajStudio").join("Bagaj") } else { ev("XDG_DATA_HOME").or_else(|| ev("HOME").map(|h| h.join(".local/share"))).unwrap_or_else(std::env::temp_dir).join("bagajstudio/bagaj") }
}
fn pencere(adres: &str) -> Option<Child> {
    let k = klasor();
    let _ = std::fs::create_dir_all(&k);
    for t in tarayicilar() {
        let c = Command::new(&t).arg(format!("--app={adres}")).arg(format!("--user-data-dir={}", k.display()))
            .args(["--start-maximized", "--lang=tr", "--no-first-run", "--no-default-browser-check", "--disable-background-mode", "--disable-extensions", "--autoplay-policy=no-user-gesture-required", "--disable-features=Translate,HardwareMediaKeyHandling,msUndersideButton"]).spawn();
        if let Ok(c) = c { return Some(c); }
    }
    None
}
/// Uygun tarayıcı yoksa sistemin açtığı pencere
fn varsayilan(adres: &str) -> bool {
    if cfg!(windows) { Command::new("rundll32").args(["url.dll,FileProtocolHandler", adres]).spawn().is_ok() } else if cfg!(target_os = "macos") { Command::new("open").arg(adres).spawn().is_ok() } else { Command::new("xdg-open").arg(adres).spawn().is_ok() }
}

fn main() {
    if let Err(e) = calis() {
        // penceresiz programda da görünsün diye yanına yazılır
        let yol = klasor().join("hata.txt");
        let _ = std::fs::create_dir_all(klasor()).and_then(|_| std::fs::write(&yol, format!("Oyun açılamadı: {e}\n")));
        eprintln!("Oyun açılamadı: {e}");
        std::process::exit(1);
    }
}
fn calis() -> std::io::Result<()> {
    let ben = std::env::current_exe()?;
    let (Some(p), Some(ham)) = (paket::ac(&ben)?, paket::ac(&ben)?) else { return Err(std::io::Error::new(std::io::ErrorKind::NotFound, "bu programın içinde oyun yok; Bagaj Motoru'nun Paketle düğmesi oyunu içine koyar")); };
    let (s, l) = Sunucu::yeni(Box::new(p), Box::new(ham), 47813..47823)?;
    let adres = format!("http://127.0.0.1:{}/", s.kapi);
    { let s = s.clone(); std::thread::spawn(move || s.dinle(l)); }
    if std::env::args().any(|a| a == "--penceresiz") { println!("{adres}"); loop { std::thread::sleep(Duration::from_secs(3600)); } }
    let mut c = pencere(&adres);
    if c.is_none() && !varsayilan(&adres) { return Err(std::io::Error::new(std::io::ErrorKind::NotFound, format!("açacak tarayıcı bulunamadı. Oyun şu adreste duruyor: {adres}"))); }
    let bas = Instant::now();
    loop {
        std::thread::sleep(Duration::from_millis(500));
        let kapandi = c.as_mut().is_some_and(|c| !matches!(c.try_wait(), Ok(None)));
        let sessiz = s.sessizlik();
        // pencere kapandı ve sayfa artık seslenmiyor; ya da uzun süredir hiç ses yok
        if bas.elapsed() > Duration::from_secs(20) && ((kapandi && sessiz > Duration::from_secs(12)) || sessiz > Duration::from_secs(180)) { return Ok(()); }
    }
}
