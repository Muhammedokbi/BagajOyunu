//! Bagaj Motoru'nun çekirdeği: dünyayı okur, nesneleri tutar, çizer. Pencere ve arayüz bilmez.

pub mod adlar;
pub mod cizim;
pub mod duzeltme;
pub mod dunya;
pub mod kamera;
pub mod kisi;
pub mod model;
pub mod oyna;
pub mod sahne;
pub mod zaman;

use std::fmt;

#[derive(Debug, Clone)]
pub struct Hata(String);
impl Hata {
    pub fn yeni(s: impl Into<String>) -> Self {
        Self(s.into())
    }
}
impl fmt::Display for Hata {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}
impl std::error::Error for Hata {}
