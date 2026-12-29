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
pub const KAMERA: &str = "kamera";

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Cizelge {
    pub ad: String,
    /// saniye
    pub sure: f32,
    /// `kamera` ya da nesne kimliği -> ayar -> kareler
    pub iz: BTreeMap<String, BTreeMap<String, Iz>>,
}
impl Default for Cizelge {
    fn default() -> Self {
        Self { ad: "gezinti".into(), sure: 20.0, iz: BTreeMap::new() }
    }
}

impl Cizelge {
    pub fn koy(&mut self, hedef: &str, ayar: &str, t: f32, v: f32) {
        self.iz.entry(hedef.into()).or_default().entry(ayar.into()).or_default().koy(t, v);
    }
    pub fn deger(&self, hedef: &str, ayar: &str, t: f32) -> Option<f32> {
        self.iz.get(hedef)?.get(ayar)?.deger(t)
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
}
