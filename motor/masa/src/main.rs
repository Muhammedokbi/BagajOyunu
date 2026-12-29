//! Bagaj Motoru: komutsuz çalışınca düzenleyici açılır, komutla çalışınca işi yapıp kapanır.

mod duzenleyici;
mod komut;
mod paketle;
mod tema;

use bagaj_cekirdek::{Hata, dunya::kok_bul};
use std::path::PathBuf;

fn kok(g: &komut::Girdi) -> Result<PathBuf, Hata> {
    if let Some(k) = g.ek("kok") {
        return kok_bul(&[PathBuf::from(k)]).ok_or_else(|| Hata::yeni(format!("{k} içinde oyun yok: model/yer ve motor/dunya klasörleri gerekir")));
    }
    let l: Vec<PathBuf> = [std::env::current_dir().ok(), std::env::current_exe().ok(), Some(PathBuf::from(env!("CARGO_MANIFEST_DIR")))].into_iter().flatten().collect();
    kok_bul(&l).ok_or_else(|| Hata::yeni("oyunun klasörü bulunamadı. Program oyunun içindeki motor klasöründen çalışır; başka yerden --kok <klasör> ile açılır"))
}

/// Windows'ta çift tıklanınca açılan boş siyah pencereyi kapatır; komut satırından çalışınca dokunmaz
#[cfg(windows)]
fn konsolu_birak() {
    unsafe extern "system" {
        fn GetConsoleProcessList(l: *mut u32, n: u32) -> u32;
        fn FreeConsole() -> i32;
    }
    let mut l = [0u32; 2];
    // SAFETY: liste iki yer tutar, boyu da iki verilir
    unsafe { if GetConsoleProcessList(l.as_mut_ptr(), 2) == 1 { FreeConsole(); } }
}
#[cfg(not(windows))]
fn konsolu_birak() {}

fn calis() -> Result<(), Hata> {
    let g = komut::Girdi::coz(std::env::args().skip(1))?;
    match g.soz.first().map(String::as_str) {
        Some("yardim" | "help") => { use std::io::Write; let _ = std::io::stdout().write_all(komut::YARDIM.as_bytes()); },
        None if g.ek("h").is_some() || g.ek("yardim").is_some() || g.ek("help").is_some() => { use std::io::Write; let _ = std::io::stdout().write_all(komut::YARDIM.as_bytes()); },
        None => { konsolu_birak(); duzenleyici::ac(kok(&g))? }
        Some(_) => komut::calistir(&g, &kok(&g)?)?,
    }
    Ok(())
}

fn main() {
    if let Err(e) = calis() {
        eprintln!("{e}");
        std::process::exit(1);
    }
}
