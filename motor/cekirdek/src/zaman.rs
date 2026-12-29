//! Zaman çizelgesi: kameranın ve nesnelerin anahtar kareleri. `motor/dunya/sahneler/<ad>.json`

use crate::Hata;
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, path::Path};

/// Kareden sonrakine nasıl geçilir
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum Gecis {
    /// karelerin içinden akan yumuşak eğri
    #[default]
    Yumusak,
    Duz,
    /// sonraki kareye kadar bekler
    Bekle,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct Kare {
    pub t: f32,
    pub v: f32,
    #[serde(default)]
    pub g: Gecis,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(transparent)]
pub struct Iz(pub Vec<Kare>);

/// Aynı ana sayılan aralık (saniye)
pub const AYNI: f32 = 0.004;

impl Iz {
    /// Zamana göre sıralı durur; aynı anda kare varsa değeri değişir
    pub fn koy(&mut self, t: f32, v: f32) {
        match self.0.iter().position(|k| (k.t - t).abs() < AYNI) {
            Some(i) => self.0[i].v = v,
            None => {
                let i = self.0.partition_point(|k| k.t < t);
                let g = i.checked_sub(1).map_or(Gecis::Yumusak, |j| self.0[j].g);
                self.0.insert(i, Kare { t, v, g });
            }
        }
    }
    pub fn sirala(&mut self) {
        self.0.sort_by(|a, b| a.t.total_cmp(&b.t));
    }
    pub fn deger(&self, t: f32) -> Option<f32> {
        let k = &self.0;
        let (ilk, son) = (k.first()?, k.last()?);
        if t <= ilk.t { return Some(ilk.v); }
        if t >= son.t { return Some(son.v); }
        let i = k.partition_point(|q| q.t <= t) - 1;
        let (a, b) = (k[i], k[i + 1]);
        let h = b.t - a.t;
        if h < 1e-6 { return Some(b.v); }
        let u = (t - a.t) / h;
        Some(match a.g {
            Gecis::Bekle => a.v,
            Gecis::Duz => a.v + (b.v - a.v) * u,
            Gecis::Yumusak => {
                let e = (b.v - a.v) / h;
                // tepe ve çukurlarda eğim sıfır: eğri karelerin dışına taşmaz
                let uc = |onceki: Option<f32>, sonraki: Option<f32>| match (onceki, sonraki) {
                    (Some(p), Some(q)) if p * q > 0.0 => 2.0 * p * q / (p + q),
                    _ => 0.0,
                };
                let once = (i > 0).then(|| (a.v - k[i - 1].v) / (a.t - k[i - 1].t).max(1e-6));
                let sonra = k.get(i + 2).map(|c| (c.v - b.v) / (c.t - b.t).max(1e-6));
                let (m0, m1) = (uc(once, Some(e)), uc(Some(e), sonra));
                let (u2, u3) = (u * u, u * u * u);
                a.v * (2.0 * u3 - 3.0 * u2 + 1.0) + m0 * h * (u3 - 2.0 * u2 + u) + b.v * (3.0 * u2 - 2.0 * u3) + m1 * h * (u3 - u2)
            }
        })
    }
}

/// Kameranın ve nesnelerin zamana bağlanabilen ayarları: anahtar ve ekrandaki adı
pub const KAMERA_IZ: [(&str, &str); 6] = [("x", "konum x"), ("y", "konum y"), ("z", "konum z"), ("yon", "yön"), ("egim", "eğim"), ("aci", "görüş açısı")];
pub const NESNE_IZ: [(&str, &str); 7] = [("x", "konum x"), ("y", "konum y"), ("z", "konum z"), ("dx", "dönüş x"), ("dy", "dönüş y"), ("dz", "dönüş z"), ("olcek", "ölçek")];
pub const KISI_IZ: [(&str, &str); 8] = [("x", "konum x"), ("y", "konum y"), ("z", "konum z"), ("yon", "yön"), ("goz", "göz ışığı"), ("agiz", "ağız"), ("kamas", "kamaşma"), ("bozul", "uzama")];
pub const FENER_IZ: [(&str, &str); 6] = [("x", "konum x"), ("y", "konum y"), ("z", "konum z"), ("yon", "yön"), ("egim", "eğim"), ("guc", "güç")];
pub const HAVA_IZ: [(&str, &str); 7] = [("aydinlik", "aydınlık"), ("yagmur", "yağmur"), ("sis", "sis"), ("huzme", "huzme"), ("simsek", "şimşek"), ("pozlama", "pozlama"), ("lamba", "lamba gücü")];
pub const KAMERA: &str = "kamera";
pub const FENER: &str = "fener";
pub const HAVA: &str = "hava";

/// Sahneye konan kişi. Hareketi `kisi/<ad>` izlerinde, pozları burada durur
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Default)]
pub struct KisiSahne {
    /// kim olduğu; aynı kişiden ikinci varsa sonuna -2 gelir: `bertug-2`
    pub ad: String,
    /// boşsa duruşu hızından seçilir: durur, yürür, koşar
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub poz: Vec<PozKare>,
}
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct PozKare {
    pub t: f32,
    pub ad: String,
}
impl KisiSahne {
    pub fn hedef(&self) -> String { format!("kisi/{}", self.ad) }
    /// Modelin adı: sondaki sıra numarası olmadan
    pub fn kim(&self) -> &str { self.ad.rsplit_once('-').filter(|(_, n)| n.parse::<u32>().is_ok()).map_or(&self.ad, |(k, _)| k) }
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Cizelge {
    pub ad: String,
    /// saniye
    pub sure: f32,
    /// `kamera` ya da nesne kimliği -> ayar -> kareler
    pub iz: BTreeMap<String, BTreeMap<String, Iz>>,
    /// zamana bağlanmamış değerler: `kisi/<ad>` ya da `fener` -> ayar -> değer
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub taban: BTreeMap<String, BTreeMap<String, f32>>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub kisi: Vec<KisiSahne>,
    /// sahnenin görünüşü: gece, yağmur, sis...
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ayar: Option<crate::cizim::Ayar>,
    /// bu sahnede görünmeyen ağaçlar: `[x, z, yarıçap]` daireleri
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub seyrelt: Vec<[f32; 3]>,
}
impl Default for Cizelge {
    fn default() -> Self {
        Self { ad: "gezinti".into(), sure: 20.0, iz: BTreeMap::new(), taban: BTreeMap::new(), kisi: vec![], ayar: None, seyrelt: vec![] }
    }
}

impl Cizelge {
    pub fn koy(&mut self, hedef: &str, ayar: &str, t: f32, v: f32) {
        self.iz.entry(hedef.into()).or_default().entry(ayar.into()).or_default().koy(t, v);
    }
    /// İzin o andaki değeri; izi yoksa sabit değeri
    pub fn deger(&self, hedef: &str, ayar: &str, t: f32) -> Option<f32> {
        self.iz_degeri(hedef, ayar, t).or_else(|| self.taban.get(hedef)?.get(ayar).copied())
    }
    pub fn iz_degeri(&self, hedef: &str, ayar: &str, t: f32) -> Option<f32> {
        self.iz.get(hedef)?.get(ayar)?.deger(t)
    }
    pub fn izli(&self, hedef: &str, ayar: &str) -> bool { self.iz.get(hedef).and_then(|h| h.get(ayar)).is_some_and(|i| !i.0.is_empty()) }
    /// Bir değeri elle değiştirir: zamana bağlıysa bu ana kare konur, değilse sabit değeri değişir
    pub fn degistir(&mut self, hedef: &str, ayar: &str, t: f32, v: f32) {
        if self.izli(hedef, ayar) { self.koy(hedef, ayar, t, v); } else { self.taban.entry(hedef.into()).or_default().insert(ayar.into(), v); }
    }
    /// Hedefin bütün izlerini ve sabit değerlerini atar
    pub fn birak(&mut self, hedef: &str) { self.iz.remove(hedef); self.taban.remove(hedef); }
    /// Sahneye birini ekler, sırasını döndürür. Aynı kişiden varsa adı `bertug-2` olur
    pub fn kisi_ekle(&mut self, kim: &str) -> usize {
        let ad = (1..).map(|n| if n == 1 { kim.to_string() } else { format!("{kim}-{n}") }).find(|a| !self.kisi.iter().any(|k| k.ad == *a)).unwrap();
        self.kisi.push(KisiSahne { ad, poz: vec![] });
        self.kisi.len() - 1
    }
    pub fn kisi_sil(&mut self, i: usize) {
        if i < self.kisi.len() { let k = self.kisi.remove(i); self.birak(&k.hedef()); }
    }
    /// `t` anında geçerli pozu değiştirir; hiç yoksa baştan geçerli bir poz verir. `None`: duruşu hızından seçilsin
    pub fn poz_ver(&mut self, i: usize, t: f32, ad: Option<&str>) {
        let l = &mut self.kisi[i].poz;
        let Some(ad) = ad else { l.clear(); return };
        match l.iter().rposition(|p| p.t <= t + AYNI) { Some(j) => l[j].ad = ad.into(), None => l.insert(0, PozKare { t: 0.0, ad: ad.into() }) }
    }
    /// Bu andan sonra yeni poz
    pub fn poz_koy(&mut self, i: usize, t: f32, ad: &str) {
        let l = &mut self.kisi[i].poz;
        match l.iter().position(|p| (p.t - t).abs() < AYNI) { Some(j) => l[j].ad = ad.into(), None => { let j = l.partition_point(|p| p.t < t); l.insert(j, PozKare { t, ad: ad.into() }); } }
    }
    /// Açılar kısa yoldan döner: önceki kareye göre en yakın tam tura getirilir
    pub fn koy_aci(&mut self, hedef: &str, ayar: &str, t: f32, v: f32) {
        let once = self.iz.get(hedef).and_then(|h| h.get(ayar)).and_then(|i| i.0.iter().rev().find(|k| k.t < t - AYNI)).map(|k| k.v);
        let v = once.map_or(v, |o| o + (v - o + 180.0).rem_euclid(360.0) - 180.0);
        self.koy(hedef, ayar, t, v);
    }
    /// Boş kalan izleri ve hedefleri atar
    pub fn temizle(&mut self) {
        for h in self.iz.values_mut() { h.retain(|_, i| !i.0.is_empty()); }
        self.iz.retain(|_, h| !h.is_empty());
    }
    pub fn yaz(&self, yol: &Path) -> Result<(), Hata> {
        if let Some(k) = yol.parent() { let _ = std::fs::create_dir_all(k); }
        std::fs::write(yol, serde_json::to_string_pretty(self).unwrap() + "\n").map_err(|e| Hata::yeni(format!("{} yazılamadı: {e}", yol.display())))
    }
    pub fn oku(yol: &Path) -> Result<Self, Hata> {
        let s = std::fs::read(yol).map_err(|e| Hata::yeni(format!("{} okunamadı: {e}", yol.display())))?;
        let mut c: Self = serde_json::from_slice(&s).map_err(|e| Hata::yeni(format!("{} bozuk: {e}", yol.display())))?;
        for h in c.iz.values_mut() { h.values_mut().for_each(Iz::sirala); }
        c.sure = c.sure.clamp(1.0, 3600.0);
        Ok(c)
    }
}

#[cfg(test)]
mod sinama {
    use super::*;
    fn iz(l: &[(f32, f32)], g: Gecis) -> Iz {
        Iz(l.iter().map(|(t, v)| Kare { t: *t, v: *v, g }).collect())
    }
    #[test]
    fn karelerin_tam_ustunde_kendi_degeri() {
        for g in [Gecis::Yumusak, Gecis::Duz, Gecis::Bekle] {
            let i = iz(&[(0.0, 1.0), (2.0, 5.0), (3.0, -4.0)], g);
            for k in &i.0 { assert!((i.deger(k.t).unwrap() - k.v).abs() < 1e-5); }
            assert_eq!(i.deger(-9.0), Some(1.0));
            assert_eq!(i.deger(99.0), Some(-4.0));
        }
        assert_eq!(Iz::default().deger(1.0), None);
    }
    #[test]
    fn gecisler() {
        assert_eq!(iz(&[(0.0, 0.0), (2.0, 4.0)], Gecis::Duz).deger(0.5), Some(1.0));
        assert_eq!(iz(&[(0.0, 0.0), (2.0, 4.0)], Gecis::Bekle).deger(1.9), Some(0.0));
        // yumuşak eğri karelerin dışına taşmaz
        let i = iz(&[(0.0, 0.0), (1.0, 10.0), (2.0, 10.0), (3.0, 0.0)], Gecis::Yumusak);
        assert!((0..=300).all(|k| (-1e-4..=10.0001).contains(&i.deger(k as f32 / 100.0).unwrap())));
    }
    #[test]
    fn kare_sirali_durur_ayni_an_degisir() {
        let mut i = Iz::default();
        for (t, v) in [(3.0, 3.0), (1.0, 1.0), (2.0, 2.0), (1.0, 9.0)] { i.koy(t, v); }
        assert_eq!(i.0.iter().map(|k| (k.t, k.v)).collect::<Vec<_>>(), [(1.0, 9.0), (2.0, 2.0), (3.0, 3.0)]);
    }
    #[test]
    fn aci_kisa_yoldan_doner() {
        let mut c = Cizelge::default();
        c.koy_aci(KAMERA, "yon", 0.0, 170.0);
        c.koy_aci(KAMERA, "yon", 1.0, -170.0);
        assert_eq!(c.deger(KAMERA, "yon", 1.0), Some(190.0));
    }
    /// İzi olmayan değer sabittir: ne zaman değiştirilse her anda o geçer. Kare konunca zamana bağlanır, başlangıç yerinde kalır
    #[test]
    fn sabit_deger_her_anda_ayni_kare_konunca_zamana_baglanir() {
        let mut c = Cizelge::default();
        c.degistir("kisi/kadir", "x", 3.0, 5.0);
        c.degistir("kisi/kadir", "x", 7.0, 6.0);
        assert_eq!((c.deger("kisi/kadir", "x", 0.0), c.deger("kisi/kadir", "x", 9.0), c.iz.is_empty()), (Some(6.0), Some(6.0), true));
        c.koy("kisi/kadir", "x", 0.0, 6.0);
        c.degistir("kisi/kadir", "x", 4.0, 10.0);
        assert_eq!((c.deger("kisi/kadir", "x", 0.0), c.deger("kisi/kadir", "x", 4.0), c.iz["kisi/kadir"]["x"].0.len()), (Some(6.0), Some(10.0), 2));
        let d: Cizelge = serde_json::from_str(&serde_json::to_string(&c).unwrap()).unwrap();
        assert_eq!(d, c);
    }
    #[test]
    fn kisi_eklenir_adi_cakismaz_silinince_izleri_de_gider() {
        let mut c = Cizelge::default();
        let l: Vec<usize> = ["bertug", "bertug", "ozan", "bertug"].iter().map(|k| c.kisi_ekle(k)).collect();
        assert_eq!(l, [0, 1, 2, 3]);
        assert_eq!(c.kisi.iter().map(|k| k.ad.as_str()).collect::<Vec<_>>(), ["bertug", "bertug-2", "ozan", "bertug-3"]);
        c.koy("kisi/bertug-2", "x", 0.0, 1.0);
        c.degistir("kisi/bertug-2", "z", 0.0, 1.0);
        c.koy("kisi/ozan", "x", 0.0, 1.0);
        c.kisi_sil(1);
        assert_eq!(c.deger("kisi/bertug-2", "z", 0.0), None);
        assert!(!c.iz.contains_key("kisi/bertug-2") && c.iz.contains_key("kisi/ozan") && c.kisi.len() == 3);
        let i = c.kisi_ekle("bertug");
        assert_eq!(c.kisi[i].ad, "bertug-2");
    }
    #[test]
    fn poz_verilir_degisir_kalkar() {
        let mut c = Cizelge::default();
        let i = c.kisi_ekle("bertug");
        c.poz_ver(i, 2.0, Some("kos"));
        assert_eq!(c.kisi[i].poz, [PozKare { t: 0.0, ad: "kos".into() }]); // ilk poz baştan geçerli
        c.poz_koy(i, 3.0, "cok");
        c.poz_ver(i, 3.5, Some("yan")); // ikinci poz sürerken değiştirilen odur
        assert_eq!(c.kisi[i].poz.iter().map(|p| (p.t, p.ad.as_str())).collect::<Vec<_>>(), [(0.0, "kos"), (3.0, "yan")]);
        c.poz_ver(i, 1.0, None);
        assert!(c.kisi[i].poz.is_empty());
    }
    #[test]
    fn sahnenin_gorunusu_dosyada_saklanir() {
        let c = Cizelge { ayar: Some(crate::cizim::Ayar { yagmur: 0.8, ..crate::cizim::Ayar::gece() }), ..Default::default() };
        let d: Cizelge = serde_json::from_str(&serde_json::to_string(&c).unwrap()).unwrap();
        assert_eq!(d, c);
        // eksik yazılan ayarlar varsayılanıyla gelir
        let d: Cizelge = serde_json::from_str(r#"{"ad":"a","sure":3,"iz":{},"ayar":{"aydinlik":0,"fener":true}}"#).unwrap();
        assert_eq!(d.ayar, Some(crate::cizim::Ayar { aydinlik: 0.0, fener: true, ..Default::default() }));
    }
}
