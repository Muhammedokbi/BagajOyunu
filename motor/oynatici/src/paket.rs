//! Programın sonuna eklenen oyun paketi: `[program][zip][zip boyu: u64][BAGAJPAK]`

use std::{fs::File, io::{self, Read, Seek, SeekFrom, Write}, path::Path};

pub const IMZA: &[u8; 8] = b"BAGAJPAK";

/// Dosyanın bir aralığı; okuyan yalnız o aralığı görür
pub struct Aralik { f: File, bas: u64, boy: u64, yer: u64 }
impl Read for Aralik {
    fn read(&mut self, b: &mut [u8]) -> io::Result<usize> {
        let n = (self.boy - self.yer).min(b.len() as u64) as usize;
        let n = self.f.read(&mut b[..n])?;
        self.yer += n as u64;
        Ok(n)
    }
}
impl Seek for Aralik {
    fn seek(&mut self, s: SeekFrom) -> io::Result<u64> {
        let y = match s { SeekFrom::Start(a) => a as i64, SeekFrom::End(a) => self.boy as i64 + a, SeekFrom::Current(a) => self.yer as i64 + a };
        if y < 0 { return Err(io::ErrorKind::InvalidInput.into()); }
        self.yer = (y as u64).min(self.boy);
        self.f.seek(SeekFrom::Start(self.bas + self.yer))?;
        Ok(self.yer)
    }
}

/// Programın içindeki paketi açar; paketi yoksa `None`
pub fn ac(program: &Path) -> io::Result<Option<Aralik>> {
    let mut f = File::open(program)?;
    let boy = f.metadata()?.len();
    if boy < 16 { return Ok(None); }
    let mut s = [0u8; 16];
    f.seek(SeekFrom::Start(boy - 16))?;
    f.read_exact(&mut s)?;
    let z = u64::from_le_bytes(s[..8].try_into().unwrap());
    if &s[8..] != IMZA || z > boy - 16 { return Ok(None); }
    let bas = boy - 16 - z;
    f.seek(SeekFrom::Start(bas))?;
    Ok(Some(Aralik { f, bas, boy: z, yer: 0 }))
}

/// Oynatıcı şablonuna paketi ekler
pub fn ekle(sablon: &[u8], zip: &Path, cikti: &Path) -> io::Result<u64> {
    let mut y = io::BufWriter::new(File::create(cikti)?);
    y.write_all(sablon)?;
    let n = io::copy(&mut File::open(zip)?, &mut y)?;
    y.write_all(&n.to_le_bytes())?;
    y.write_all(IMZA)?;
    y.flush()?;
    #[cfg(unix)]
    { use std::os::unix::fs::PermissionsExt; std::fs::set_permissions(cikti, std::fs::Permissions::from_mode(0o755))?; }
    Ok(sablon.len() as u64 + n + 16)
}
