//! `model/yer/<ad>.bin.gz` dosyalarını okur: `[u32 başlık boyu][json][veri]`, bütünü gzip.
//! Aynı ağ biçimini `motor/dunya/dunya.bin.gz` da kullanır.

use crate::Hata;
use bytemuck::{Pod, Zeroable};
use serde::Deserialize;
use std::{collections::BTreeMap, io::Read, path::Path};

/// Ekran kartına giden köşe
#[repr(C)]
#[derive(Clone, Copy, Debug, Pod, Zeroable)]
pub struct Kose {
    pub p: [f32; 3],
    pub n: [i8; 4],
    pub u: [f32; 2],
    /// r örtülme gölgesi, b parçanın renk sapması, a ıslaklık ve yosun
    pub c: [u8; 4],
    /// dosya içindeki nesne sırası
    pub nesne: u32,
}

/// Başlıktaki ağ kaydı
#[derive(Clone, Debug, Deserialize)]
pub struct HamAg {
    #[serde(default)]
    pub m: String,
    pub v: usize,
    pub t: usize,
    pub p: usize,
    pub n: usize,
    pub u: usize,
    pub c: usize,
    pub i: usize,
    pub b: usize,
    pub lo: [f32; 3],
    pub ol: [f32; 3],
}

#[derive(Clone, Debug, Default)]
pub struct Ag {
    pub malzeme: String,
    pub kose: Vec<Kose>,
    pub indis: Vec<u32>,
    pub alt: [f32; 3],
    pub ust: [f32; 3],
}

/// Nesnenin bir ağdaki payı
#[derive(Clone, Debug, PartialEq)]
pub struct Dilim {
    pub dugum: String,
    pub malzeme: String,
    pub kose: std::ops::Range<u32>,
    pub indis: std::ops::Range<u32>,
}

/// Modeldeki adlı nesne: yatak, masa, konserve...
#[derive(Clone, Debug)]
pub struct ModelNesne {
    pub ad: String,
    pub dilim: Vec<Dilim>,
    /// kutusunun ortası ve boyu, yapının kendi çerçevesinde
    pub orta: [f32; 3],
    pub boy: [f32; 3],
}

#[derive(Clone, Debug, Default)]
pub struct Model {
    /// düğüm (sabit, kapi, cark...) -> malzeme başına ağ
    pub dugum: BTreeMap<String, Vec<Ag>>,
    pub nesne: Vec<ModelNesne>,
    /// dosyanın kendi notları: kafalarda göz ve ağız ölçüleri
    pub ek: serde_json::Value,
}

#[derive(Deserialize)]
struct HamDugum {
    p: Vec<HamAg>,
}
type HamNesne = (String, Vec<(String, String, u32, u32, u32, u32)>, [f32; 3], [f32; 3]);
#[derive(Deserialize)]
struct Baslik {
    d: BTreeMap<String, HamDugum>,
    #[serde(default)]
    n: Vec<HamNesne>,
    #[serde(default)]
    ek: serde_json::Value,
}

/// gzip'li dosyayı açar; açılmış hâlde duruyorsa olduğu gibi okur
pub fn ac(yol: &Path) -> Result<Vec<u8>, Hata> {
    let ham = std::fs::read(yol).map_err(|e| Hata::yeni(format!("{} okunamadı: {e}", yol.display())))?;
    if ham.first() != Some(&0x1f) {
        return Ok(ham);
    }
    let mut v = Vec::with_capacity(ham.len() * 3);
    flate2::read::GzDecoder::new(&ham[..]).read_to_end(&mut v).map_err(|e| Hata::yeni(format!("{} açılamadı: {e}", yol.display())))?;
    Ok(v)
}

fn dilim(veri: &[u8], bas: usize, boy: usize) -> Result<&[u8], Hata> {
    veri.get(bas..bas + boy).ok_or_else(|| Hata::yeni("dosya eksik: ağ verisi sonuna taşıyor"))
}
fn yarim(h: u16) -> f32 {
    let (isaret, us, kesir) = (if h >> 15 == 1 { -1.0 } else { 1.0 }, (h >> 10) & 31, (h & 1023) as f32 / 1024.0);
    if us > 0 { isaret * 2f32.powi(us as i32 - 15) * (1.0 + kesir) } else { isaret * 2f32.powi(-14) * kesir }
}

pub fn ag_oku(veri: &[u8], h: &HamAg) -> Result<Ag, Hata> {
    let i16_ = |b: &[u8], k: usize| i16::from_le_bytes([b[k * 2], b[k * 2 + 1]]);
    let u16_ = |b: &[u8], k: usize| u16::from_le_bytes([b[k * 2], b[k * 2 + 1]]);
    let (p, n, u, c) = (dilim(veri, h.p, h.v * 8)?, dilim(veri, h.n, h.v * 4)?, dilim(veri, h.u, h.v * 4)?, dilim(veri, h.c, h.v * 4)?);
    let kose = (0..h.v)
        .map(|k| Kose {
            p: std::array::from_fn(|e| (i16_(p, k * 4 + e) as f32 + 32767.0) * h.ol[e] + h.lo[e]),
            n: std::array::from_fn(|e| n[k * 4 + e] as i8),
            u: [yarim(u16_(u, k * 2)), yarim(u16_(u, k * 2 + 1))],
            c: std::array::from_fn(|e| c[k * 4 + e]),
            nesne: 0,
        })
        .collect::<Vec<_>>();
    let i = dilim(veri, h.i, h.t * h.b)?;
    let indis: Vec<u32> = if h.b == 2 { (0..h.t).map(|k| u16_(i, k) as u32).collect() } else { i.chunks_exact(4).map(|q| u32::from_le_bytes([q[0], q[1], q[2], q[3]])).collect() };
    if indis.iter().any(|&k| k as usize >= h.v) {
        return Err(Hata::yeni("bozuk ağ: indis köşe sayısını aşıyor"));
    }
    let (mut alt, mut ust) = ([f32::INFINITY; 3], [f32::NEG_INFINITY; 3]);
    for k in &kose {
        for e in 0..3 {
            alt[e] = alt[e].min(k.p[e]);
            ust[e] = ust[e].max(k.p[e]);
        }
    }
    Ok(Ag { malzeme: h.m.clone(), kose, indis, alt, ust })
}

impl Model {
    pub fn oku(yol: &Path) -> Result<Self, Hata> {
        Self::coz(&ac(yol)?).map_err(|e| Hata::yeni(format!("{}: {e}", yol.display())))
    }
    pub fn coz(b: &[u8]) -> Result<Self, Hata> {
        let n = u32::from_le_bytes(dilim(b, 0, 4)?.try_into().unwrap()) as usize;
        let baslik: Baslik = serde_json::from_slice(dilim(b, 4, n)?).map_err(|e| Hata::yeni(format!("model başlığı bozuk: {e}")))?;
        let veri = &b[4 + n..];
        let mut m = Model::default();
        for (ad, d) in &baslik.d {
            m.dugum.insert(ad.clone(), d.p.iter().map(|h| ag_oku(veri, h)).collect::<Result<_, _>>()?);
        }
        for (ad, l, orta, boy) in baslik.n {
            let dilim = l.into_iter().map(|(dugum, malzeme, k, ks, i, is)| Dilim { dugum, malzeme, kose: k..k + ks, indis: i..i + is }).collect();
            m.nesne.push(ModelNesne { ad, dilim, orta, boy });
        }
        m.ek = baslik.ek;
        // köşelere nesne sırasını yaz
        for (s, n) in m.nesne.iter().enumerate() {
            for d in &n.dilim {
                let ag = m.dugum.get_mut(&d.dugum).and_then(|l| l.iter_mut().find(|a| a.malzeme == d.malzeme)).ok_or_else(|| Hata::yeni(format!("{} nesnesinin ağı yok", n.ad)))?;
                for k in ag.kose.get_mut(d.kose.start as usize..d.kose.end as usize).ok_or_else(|| Hata::yeni(format!("{} nesnesi ağın dışına taşıyor", n.ad)))? {
                    k.nesne = s as u32;
                }
            }
        }
        Ok(m)
    }
}

#[cfg(test)]
mod sinama {
    use super::*;

    fn hepsi() -> Vec<(String, Model)> {
        let kok = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../model/yer");
        let mut l: Vec<_> = std::fs::read_dir(kok).unwrap().map(|e| e.unwrap().path()).filter(|p| p.to_string_lossy().ends_with(".bin.gz")).collect();
        l.sort();
        l.into_iter().map(|p| (p.file_name().unwrap().to_string_lossy().replace(".bin.gz", ""), Model::oku(&p).unwrap())).filter(|(_, m)| !m.nesne.is_empty()).collect()
    }

    /// Dilimler ağı eksiksiz ve üst üste binmeden örter; her üçgen kendi nesnesinin köşelerini kullanır
    #[test]
    fn nesne_dilimleri_butun_ucgenleri_orter() {
        let l = hepsi();
        assert!(l.len() >= 14, "nesne tablosu olan model sayısı: {}", l.len());
        for (ad, m) in &l {
            for (dg, aglar) in &m.dugum {
                for a in aglar {
                    let mut d: Vec<&Dilim> = m.nesne.iter().flat_map(|n| &n.dilim).filter(|d| &d.dugum == dg && d.malzeme == a.malzeme).collect();
                    d.sort_by_key(|d| d.kose.start);
                    let (mut k, mut i) = (0, 0);
                    for d in d {
                        assert_eq!((d.kose.start, d.indis.start), (k, i), "{ad}/{dg}/{}", a.malzeme);
                        assert!(a.indis[d.indis.start as usize..d.indis.end as usize].iter().all(|v| d.kose.contains(v)), "{ad}/{dg}/{}: üçgen başka nesnenin köşesini kullanıyor", a.malzeme);
                        (k, i) = (d.kose.end, d.indis.end);
                    }
                    assert_eq!((k as usize, i as usize), (a.kose.len(), a.indis.len()), "{ad}/{dg}/{}", a.malzeme);
                }
            }
        }
    }
    #[test]
    fn eksik_dosya_cokmez_hata_doner() {
        assert!(Model::coz(&[]).is_err());
        assert!(Model::coz(&[9, 0, 0, 0, 1]).is_err());
        assert!(Model::coz(b"\x02\0\0\0{}").is_err());
    }
}
