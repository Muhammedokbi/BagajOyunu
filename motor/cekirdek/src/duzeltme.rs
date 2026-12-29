//! Elle yapılan düzeltmeler: geri alma, yineleme ve `model/duzeltmeler.json`.
//! Dosyayı hem motor hem oyun okur (`src/oyun/duzeltme.js`); biçim değişirse ikisi birlikte değişir.

use crate::{
    Hata,
    sahne::{Donusum, Kaynak, Sahne, satir},
};
use glam::Vec3;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

pub const SURUM: u32 = 1;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Kayit {
    /// `kulube/yatak-1`
    pub nesne: String,
    /// `model`: yapının modelindeki parça, `yerlesim`: birden çok yere konan model, `kod`: oyunun koduyla kurulan parça
    pub tur: String,
    pub yer: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dosya: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dugum: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sira: Option<u32>,
    /// modeldeki asıl orta nokta: dosya yenilenince nesne bununla bulunur
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub model_orta: Option<[f32; 3]>,
    /// dünyadaki asıl orta nokta
    pub orta: [f32; 3],
    #[serde(default)]
    pub kaydir: [f32; 3],
    #[serde(default)]
    pub don: [f32; 3],
    #[serde(default = "bir")]
    pub olcek: f32,
    #[serde(default)]
    pub gizli: bool,
    /// aynı düzeltmenin dünya matrisi, satır satır 3x4: oyun bunu kullanır
    pub m: [f32; 12],
}
fn bir() -> f32 {
    1.0
}

#[derive(Serialize, Deserialize, Default)]
struct Dosya {
    surum: u32,
    duzeltme: Vec<Kayit>,
}

#[derive(Default)]
pub struct Duzeltmeler {
    gecmis: Vec<(u32, Donusum, Donusum)>,
    /// geçmişte bulunulan yer: bundan sonrakiler geri alınmış olanlar
    pub sira: usize,
    /// nesnesi bulunamayan kayıtlar; silinmez, dosyaya geri yazılır
    pub sahipsiz: Vec<Kayit>,
    /// son kayıttan beri değişti mi
    pub degisti: bool,
}

pub fn dosya(kok: &Path) -> PathBuf {
    kok.join("model/duzeltmeler.json")
}
fn yuvarla(v: Vec3, k: f32) -> [f32; 3] {
    v.to_array().map(|x| (x * k).round() / k)
}

impl Duzeltmeler {
    /// Nesneyi yeni durumuna getirir. `surdur`: aynı sürüklemenin devamı, geçmişe ayrı adım yazılmaz
    pub fn yap(&mut self, s: &mut Sahne, i: u32, yeni: Donusum, surdur: bool) {
        let once = s.nesne[i as usize].don;
        if once == yeni && !surdur {
            return;
        }
        s.donustur(i, yeni);
        self.degisti = true;
        self.gecmis.truncate(self.sira);
        match self.gecmis.last_mut() {
            Some(g) if surdur && g.0 == i => g.2 = yeni,
            _ => {
                self.gecmis.push((i, once, yeni));
                self.sira = self.gecmis.len();
            }
        }
    }
    pub fn geri(&mut self, s: &mut Sahne) -> Option<u32> {
        let (i, once, _) = *self.gecmis.get(self.sira.checked_sub(1)?)?;
        self.sira -= 1;
        self.degisti = true;
        s.donustur(i, once);
        Some(i)
    }
    pub fn yinele(&mut self, s: &mut Sahne) -> Option<u32> {
        let (i, _, sonra) = *self.gecmis.get(self.sira)?;
        self.sira += 1;
        self.degisti = true;
        s.donustur(i, sonra);
        Some(i)
    }
    /// Altındaki boşluk kadar indirir; indirilen yolu döndürür
    pub fn oturt(&mut self, s: &mut Sahne, i: u32) -> f32 {
        let b = s.bosluk(i);
        if b > 0.0015 {
            let mut d = s.nesne[i as usize].don;
            d.kaydir.y -= b;
            self.yap(s, i, d, false);
        }
        b
    }

    pub fn kayitlar(&self, s: &Sahne) -> Vec<Kayit> {
        let mut l: Vec<Kayit> = s.nesne.iter().filter(|n| !n.bos && n.oynadi()).map(|n| {
            let (tur, dosya, dugum, sira, model_orta) = match &n.kaynak {
                Kaynak::Model { dosya, sira, orta } => ("model", Some(dosya.clone()), None, Some(*sira), Some(*orta)),
                Kaynak::Yerlesim { dosya, dugum } => ("yerlesim", Some(dosya.clone()), Some(dugum.clone()), None, None),
                Kaynak::Kod => ("kod", None, None, None, None),
            };
            Kayit { nesne: n.kimlik.clone(), tur: tur.into(), yer: s.yerler[n.yer].ad.clone(), dosya, dugum, sira, model_orta, orta: yuvarla((n.alt + n.ust) / 2.0, 1e3), kaydir: yuvarla(n.don.kaydir, 1e4), don: yuvarla(n.don.don, 1e2), olcek: n.don.olcek, gizli: n.don.gizli, m: satir(n.matris()).map(|v| (v * 1e5).round() / 1e5) }
        }).collect();
        l.extend(self.sahipsiz.iter().cloned());
        l
    }
    pub fn yaz(&mut self, s: &Sahne) -> Result<PathBuf, Hata> {
        let yol = dosya(&s.kok);
        let d = Dosya { surum: SURUM, duzeltme: self.kayitlar(s) };
        let gecici = yol.with_extension("json.yeni"); // yarım kalan yazma eski dosyayı bozmasın
        std::fs::write(&gecici, serde_json::to_string_pretty(&d).unwrap() + "\n").and_then(|_| std::fs::rename(&gecici, &yol)).map_err(|e| Hata::yeni(format!("{} yazılamadı: {e}", yol.display())))?;
        self.degisti = false;
        Ok(yol)
    }
    /// Dosyadaki düzeltmeleri uygular; dosya yoksa boş başlar
    pub fn oku(s: &mut Sahne) -> Result<Self, Hata> {
        let yol = dosya(&s.kok);
        let Ok(ham) = std::fs::read(&yol) else { return Ok(Self::default()) };
        let d: Dosya = serde_json::from_slice(&ham).map_err(|e| Hata::yeni(format!("{} bozuk: {e}", yol.display())))?;
        let mut y = Self::default();
        for k in d.duzeltme {
            match esle(s, &k) {
                Some(i) => s.donustur(i, Donusum { kaydir: k.kaydir.into(), don: k.don.into(), olcek: k.olcek, gizli: k.gizli }),
                None => y.sahipsiz.push(k),
            }
        }
        Ok(y)
    }
}

/// Kaydın nesnesi: önce kimliği ve yeriyle; model yenilenip sıralar kaydıysa aynı adlı en yakın nesne
fn esle(s: &Sahne, k: &Kayit) -> Option<u32> {
    let o = Vec3::from(k.orta);
    let uzak = |i: u32| { let n = &s.nesne[i as usize]; ((n.alt + n.ust) / 2.0).distance(o) };
    if let Some(i) = s.bul(&k.nesne).filter(|i| uzak(*i) < 0.05) {
        return Some(i);
    }
    let ad = k.nesne.rsplit_once('-')?.0;
    s.nesne.iter().enumerate().filter(|(_, n)| !n.bos && n.kimlik.rsplit_once('-').is_some_and(|q| q.0 == ad)).map(|(i, _)| i as u32).min_by(|a, b| uzak(*a).total_cmp(&uzak(*b))).filter(|i| uzak(*i) < 0.4)
}

#[cfg(test)]
mod sinama {
    use super::*;
    use crate::sahne::sinama::dunya;

    #[test]
    fn geri_al_ve_yinele() {
        let mut s = dunya();
        let i = s.bul("kulube/yatak-1").unwrap();
        let mut d = Duzeltmeler::default();
        let (a, b) = (Donusum { kaydir: Vec3::X, ..Default::default() }, Donusum { kaydir: Vec3::X * 2.0, ..Default::default() });
        d.yap(&mut s, i, a, false);
        d.yap(&mut s, i, b, true); // aynı sürükleme
        assert_eq!(d.sira, 1);
        assert_eq!(d.geri(&mut s), Some(i));
        assert_eq!(s.nesne[i as usize].don, Donusum::default());
        assert_eq!(d.geri(&mut s), None);
        assert_eq!(d.yinele(&mut s), Some(i));
        assert_eq!(s.nesne[i as usize].don, b);
        s.donustur(i, Donusum::default());
    }
    #[test]
    fn oturtunca_bosluk_kapanir() {
        let mut s = dunya();
        let i = s.bul("kulube/yatak-1").unwrap();
        s.donustur(i, Donusum { kaydir: Vec3::Y * 0.6, ..Default::default() });
        let mut d = Duzeltmeler::default();
        assert!(d.oturt(&mut s, i) > 0.55);
        assert!(s.bosluk(i) < 0.005, "{}", s.bosluk(i));
        s.donustur(i, Donusum::default());
    }
    #[test]
    fn kayit_sirasi_kaysa_da_nesnesini_bulur_bulamazsa_silmez() {
        let mut s = dunya();
        let i = s.bul("kamp/konserve-2").unwrap();
        s.donustur(i, Donusum { kaydir: Vec3::new(0.1, 0.0, 0.0), ..Default::default() });
        let mut k = Duzeltmeler::default().kayitlar(&s).remove(0);
        s.donustur(i, Donusum::default());
        k.nesne = "kamp/konserve-1".into(); // sıra kaymış gibi
        assert_eq!(esle(&s, &k), Some(i));
        k.nesne = "kamp/olmayan-1".into();
        assert_eq!(esle(&s, &k), None);
        let y = Duzeltmeler { sahipsiz: vec![k.clone()], ..Default::default() };
        assert_eq!(y.kayitlar(&s), [k]);
    }
}
