//! Paketi yalnız bu bilgisayara açan sunucu (127.0.0.1). Paketteki adlardan başka hiçbir dosyayı vermez.

use std::{
    collections::HashMap,
    io::{self, BufRead, BufReader, Read, Seek, SeekFrom, Write},
    net::{Ipv4Addr, TcpListener, TcpStream},
    sync::{Arc, Mutex, atomic::{AtomicU64, Ordering}},
    time::{Duration, Instant},
};
use zip::{CompressionMethod, ZipArchive};

pub trait Kaynak: Read + Seek + Send {}
impl<T: Read + Seek + Send> Kaynak for T {}

struct Kayit { sira: usize, boy: u64, sikismamis: Option<u64> }

pub struct Sunucu {
    zip: Mutex<ZipArchive<Box<dyn Kaynak>>>,
    /// aynı paket, sıkıştırılmamış dosyaları doğrudan okumak için
    ham: Mutex<Box<dyn Kaynak>>,
    dizin: HashMap<String, Kayit>,
    basla: Instant,
    /// son isteğin üstünden geçen süreyi ölçmek için, başlangıçtan beri milisaniye
    son: AtomicU64,
    pub kapi: u16,
}

/// Sayfanın açık olduğunu bildiren küçük nabız: pencere kapanınca program da kapansın
const NABIZ: &str = "<script>setInterval(()=>fetch('/_nabiz').catch(()=>{}),4000)</script>";

fn tur(ad: &str) -> &'static str {
    match ad.rsplit('.').next().unwrap_or("").to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8", "js" | "mjs" => "text/javascript; charset=utf-8", "css" => "text/css; charset=utf-8", "json" => "application/json; charset=utf-8", "txt" | "md" => "text/plain; charset=utf-8",
        "jpg" | "jpeg" => "image/jpeg", "png" => "image/png", "webp" => "image/webp", "svg" => "image/svg+xml", "ico" => "image/x-icon", "gif" => "image/gif",
        "mp4" | "m4v" => "video/mp4", "webm" => "video/webm", "mp3" => "audio/mpeg", "m4a" | "aac" => "audio/mp4", "ogg" | "opus" => "audio/ogg", "wav" => "audio/wav",
        "woff2" => "font/woff2", "woff" => "font/woff", "ttf" => "font/ttf", "wasm" => "application/wasm", "gz" => "application/gzip",
        _ => "application/octet-stream",
    }
}

/// %20 gibi kaçışları çözer
fn coz(s: &str) -> Option<String> {
    let (b, mut c, mut i) = (s.as_bytes(), vec![], 0);
    while i < b.len() {
        if b[i] == b'%' { c.push(u8::from_str_radix(std::str::from_utf8(b.get(i + 1..i + 3)?).ok()?, 16).ok()?); i += 3; } else { c.push(b[i]); i += 1; }
    }
    String::from_utf8(c).ok()
}

/// `bytes=10-20`, `bytes=10-`, `bytes=-5` → ilk ve son bayt
pub fn aralik(s: &str, boy: u64) -> Option<(u64, u64)> {
    let (a, b) = s.trim().strip_prefix("bytes=")?.split_once('-')?;
    let (a, b) = match (a.trim(), b.trim()) {
        ("", n) => (boy.saturating_sub(n.parse().ok()?), boy.checked_sub(1)?),
        (a, "") => (a.parse().ok()?, boy.checked_sub(1)?),
        (a, b) => (a.parse().ok()?, b.parse::<u64>().ok()?.min(boy.checked_sub(1)?)),
    };
    (a <= b && a < boy).then_some((a, b))
}

impl Sunucu {
    /// `k` ve `ham`: aynı paketin iki ayrı okuyucusu
    pub fn yeni(k: Box<dyn Kaynak>, ham: Box<dyn Kaynak>, kapilar: std::ops::Range<u16>) -> io::Result<(Arc<Self>, TcpListener)> {
        let bozuk = |e: zip::result::ZipError| io::Error::new(io::ErrorKind::InvalidData, e.to_string());
        let mut zip = ZipArchive::new(k).map_err(bozuk)?;
        let mut dizin = HashMap::new();
        for i in 0..zip.len() {
            let f = zip.by_index_raw(i).map_err(bozuk)?;
            if f.is_file() { dizin.insert(f.name().to_string(), Kayit { sira: i, boy: f.size(), sikismamis: (f.compression() == CompressionMethod::Stored).then(|| f.data_start()) }); }
        }
        if !dizin.contains_key("index.html") { return Err(io::Error::new(io::ErrorKind::InvalidData, "pakette index.html yok")); }
        // Kapı hep aynı olsun: tarayıcı kayıtlı oyunları adrese göre saklar
        let l = kapilar.clone().find_map(|k| TcpListener::bind((Ipv4Addr::LOCALHOST, k)).ok()).map_or_else(|| TcpListener::bind((Ipv4Addr::LOCALHOST, 0)), Ok)?;
        let kapi = l.local_addr()?.port();
        Ok((Arc::new(Self { zip: Mutex::new(zip), ham: Mutex::new(ham), dizin, basla: Instant::now(), son: AtomicU64::new(0), kapi }), l))
    }
    /// Son istekten beri geçen süre
    pub fn sessizlik(&self) -> Duration {
        self.basla.elapsed().saturating_sub(Duration::from_millis(self.son.load(Ordering::Relaxed)))
    }
    pub fn dinle(self: Arc<Self>, l: TcpListener) {
        for b in l.incoming().flatten() {
            let s = self.clone();
            std::thread::spawn(move || { let _ = s.konus(b); });
        }
    }
    fn konus(&self, b: TcpStream) -> io::Result<()> {
        b.set_read_timeout(Some(Duration::from_secs(30)))?;
        b.set_nodelay(true)?;
        let mut o = BufReader::new(b.try_clone()?);
        let mut y = b;
        loop {
            let mut ilk = String::new();
            if o.by_ref().take(8192).read_line(&mut ilk)? == 0 { return Ok(()); }
            let (mut ar, mut ev, mut kapat, mut n) = (None, String::new(), false, 0);
            loop {
                let mut s = String::new();
                if o.by_ref().take(16384).read_line(&mut s)? == 0 { return Ok(()); }
                let s = s.trim_end();
                n += 1;
                if s.is_empty() { break; }
                if n > 100 { return Ok(()); }
                if let Some((a, d)) = s.split_once(':') { match a.to_ascii_lowercase().as_str() { "range" => ar = Some(d.trim().to_string()), "host" => ev = d.trim().to_string(), "connection" => kapat = d.trim().eq_ignore_ascii_case("close"), _ => {} } }
            }
            self.son.store(self.basla.elapsed().as_millis() as u64, Ordering::Relaxed);
            let mut p = ilk.split_whitespace();
            let (yontem, yol) = (p.next().unwrap_or(""), p.next().unwrap_or("/"));
            // başka bir site bu sunucuya kendi adıyla ulaşamasın
            let bizden = ev.rsplit_once(':').is_some_and(|(a, k)| matches!(a, "127.0.0.1" | "localhost") && k == self.kapi.to_string());
            if !bizden { return bas(&mut y, "403 Forbidden", "text/plain", 0, "", false).map(|_| ()); }
            if yontem != "GET" && yontem != "HEAD" { return bas(&mut y, "405 Method Not Allowed", "text/plain", 0, "", false).map(|_| ()); }
            let ad = coz(yol.split(['?', '#']).next().unwrap_or("/")).unwrap_or_default();
            let ad = ad.trim_start_matches('/');
            self.ver(&mut y, if ad.is_empty() { "index.html" } else { ad }, ar.as_deref(), yontem == "HEAD")?;
            if kapat { return Ok(()); }
        }
    }
    fn ver(&self, y: &mut TcpStream, ad: &str, ar: Option<&str>, yalniz_bas: bool) -> io::Result<()> {
        if ad == "_nabiz" { return bas(y, "204 No Content", "text/plain", 0, "", true); }
        let Some(k) = self.dizin.get(ad) else { return bas(y, "404 Not Found", "text/plain", 0, "", true); };
        // film ve sesler sıkıştırılmadan durur: istenen aralık doğrudan okunur, belleğe alınmaz
        if let Some(yer) = k.sikismamis.filter(|_| ad != "index.html") {
            let (a, b, durum, ek) = match ar.and_then(|r| aralik(r, k.boy)) { Some((a, b)) => (a, b + 1, "206 Partial Content", format!("Content-Range: bytes {a}-{b}/{}\r\n", k.boy)), None => (0, k.boy, "200 OK", String::new()) };
            bas(y, durum, tur(ad), b - a, &ek, true)?;
            if yalniz_bas { return Ok(()); }
            let mut t = vec![0u8; 256 * 1024];
            let mut i = a;
            while i < b {
                let n = (b - i).min(t.len() as u64) as usize;
                { let mut r = self.ham.lock().unwrap_or_else(|e| e.into_inner()); r.seek(SeekFrom::Start(yer + i))?; r.read_exact(&mut t[..n])?; }
                y.write_all(&t[..n])?;
                i += n as u64;
            }
            return Ok(());
        }
        let mut v = Vec::with_capacity(k.boy as usize + 128);
        self.zip.lock().unwrap_or_else(|e| e.into_inner()).by_index(k.sira).map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e.to_string()))?.read_to_end(&mut v)?;
        if ad == "index.html" { v.extend_from_slice(NABIZ.as_bytes()); }
        let boy = v.len() as u64;
        let (a, b, durum, ek) = match ar.and_then(|r| aralik(r, boy)) { Some((a, b)) => (a, b + 1, "206 Partial Content", format!("Content-Range: bytes {a}-{b}/{boy}\r\n")), None => (0, boy, "200 OK", String::new()) };
        bas(y, durum, tur(ad), b - a, &ek, true)?;
        if yalniz_bas { Ok(()) } else { y.write_all(&v[a as usize..b as usize]) }
    }
}
fn bas(y: &mut TcpStream, durum: &str, tur: &str, boy: u64, ek: &str, acik: bool) -> io::Result<()> {
    write!(y, "HTTP/1.1 {durum}\r\nContent-Type: {tur}\r\nContent-Length: {boy}\r\nAccept-Ranges: bytes\r\nCache-Control: no-cache\r\n{ek}Connection: {}\r\n\r\n", if acik { "keep-alive" } else { "close" })
}

#[cfg(test)]
mod sinama {
    use super::*;
    use crate::paket;
    use zip::write::SimpleFileOptions;

    fn zip_yap(yol: &std::path::Path) {
        let mut z = zip::ZipWriter::new(std::fs::File::create(yol).unwrap());
        for (ad, veri, m) in [("index.html", b"<p>oyun</p>".to_vec(), CompressionMethod::Deflated), ("video/film.mp4", (0..=255u8).cycle().take(700_000).collect(), CompressionMethod::Stored), ("src/a b.js", b"let x = 1;".to_vec(), CompressionMethod::Deflated)] {
            z.start_file(ad, SimpleFileOptions::default().compression_method(m)).unwrap();
            z.write_all(&veri).unwrap();
        }
        z.finish().unwrap();
    }
    fn iste(kapi: u16, istek: &str) -> (String, Vec<u8>) {
        let mut s = TcpStream::connect(("127.0.0.1", kapi)).unwrap();
        s.write_all(istek.replace("EV", &format!("Host: 127.0.0.1:{kapi}\r\nConnection: close")).as_bytes()).unwrap();
        let mut v = vec![];
        s.read_to_end(&mut v).unwrap();
        let i = v.windows(4).position(|w| w == b"\r\n\r\n").unwrap();
        (String::from_utf8_lossy(&v[..i]).into(), v[i + 4..].to_vec())
    }

    #[test]
    fn programin_icindeki_oyunu_verir() {
        let k = std::env::temp_dir().join(format!("bagaj-sinama-{}", std::process::id()));
        std::fs::create_dir_all(&k).unwrap();
        let (z, p) = (k.join("o.zip"), k.join("Oyun.exe"));
        zip_yap(&z);
        assert!(paket::ac(&z).unwrap().is_none(), "paketsiz program");
        paket::ekle(b"MZ program", &z, &p).unwrap();
        let (s, l) = Sunucu::yeni(Box::new(paket::ac(&p).unwrap().unwrap()), Box::new(paket::ac(&p).unwrap().unwrap()), 0..0).unwrap();
        let kapi = s.kapi;
        std::thread::spawn(move || s.dinle(l));
        let (b, v) = iste(kapi, "GET / HTTP/1.1\r\nEV\r\n\r\n");
        assert!(b.starts_with("HTTP/1.1 200") && b.contains("text/html"), "{b}");
        assert!(v.starts_with(b"<p>oyun</p>") && v.ends_with(b"</script>"));
        let (b, v) = iste(kapi, "GET /video/film.mp4 HTTP/1.1\r\nEV\r\nRange: bytes=300000-300003\r\n\r\n");
        assert!(b.starts_with("HTTP/1.1 206") && b.contains("Content-Range: bytes 300000-300003/700000"), "{b}");
        assert_eq!(v, (300000u32..300004).map(|i| (i % 256) as u8).collect::<Vec<_>>());
        assert_eq!(iste(kapi, "GET /video/film.mp4 HTTP/1.1\r\nEV\r\n\r\n").1.len(), 700_000);
        assert_eq!(iste(kapi, "GET /src/a%20b.js?s=3 HTTP/1.1\r\nEV\r\n\r\n").1, b"let x = 1;");
        // paket dışına çıkılmaz, başka adla gelinmez, yazma yapılmaz
        for kotu in ["GET /../../etc/passwd HTTP/1.1\r\nEV\r\n\r\n", "GET /..%2f..%2fetc/passwd HTTP/1.1\r\nEV\r\n\r\n", "GET /yok HTTP/1.1\r\nEV\r\n\r\n"] { assert!(iste(kapi, kotu).0.starts_with("HTTP/1.1 404"), "{kotu}"); }
        assert!(iste(kapi, "GET / HTTP/1.1\r\nHost: kotu.site\r\nConnection: close\r\n\r\n").0.starts_with("HTTP/1.1 403"));
        assert!(iste(kapi, "POST / HTTP/1.1\r\nEV\r\n\r\n").0.starts_with("HTTP/1.1 405"));
        std::fs::remove_file(&z).unwrap();
        std::fs::remove_file(&p).unwrap();
        let _ = std::fs::remove_dir(&k);
    }
    #[test]
    fn araliklar() {
        assert_eq!((aralik("bytes=0-9", 100), aralik("bytes=90-", 100), aralik("bytes=-5", 100), aralik("bytes=50-999", 100)), (Some((0, 9)), Some((90, 99)), Some((95, 99)), Some((50, 99))));
        assert_eq!((aralik("bytes=100-", 100), aralik("bytes=9-3", 100), aralik("saat=1-2", 100), aralik("bytes=0-", 0)), (None, None, None, None));
    }
}
