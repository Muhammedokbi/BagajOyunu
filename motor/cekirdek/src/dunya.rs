//! `motor/dunya/dunya.json` ve `dunya.bin.gz`: oyunun kurduğu dünyanın dökümü (`motor/araclar/dunya.mjs` yazar).

use crate::{Hata, model::HamAg};
use serde::Deserialize;
use std::path::{Path, PathBuf};

#[derive(Deserialize, Clone, Debug)]
pub struct HamYer {
    pub ad: String,
    pub baslik: String,
    pub yer: [f32; 3],
    pub r: f32,
}
#[derive(Deserialize, Clone, Debug)]
pub struct HamZemin {
    pub nx: usize,
    pub nz: usize,
    pub x0: f32,
    pub z0: f32,
    pub adim: f32,
    pub veri: usize,
}
#[derive(Deserialize, Clone, Debug)]
pub struct HamDoku {
    pub tur: String,
    pub dosya: String,
}
#[derive(Deserialize, Clone, Debug, Default)]
pub struct Malzeme {
    pub ad: String,
    pub tur: String,
    pub renk: [f32; 3],
    pub puruz: f32,
    pub metal: f32,
    pub isima: [f32; 3],
    #[serde(rename = "isimaDoku")]
    pub isima_doku: bool,
    pub ortam: f32,
    pub doku: i32,
    pub normal: i32,
    pub olcek: [f32; 2],
    pub guc: f32,
    pub cift: bool,
    pub kes: f32,
    pub saydam: f32,
    pub kose: bool,
    pub yosun: f32,
    pub ton: f32,
    pub puruzk: f32,
}
#[derive(Deserialize, Clone, Debug)]
pub struct HamNesne {
    pub ad: String,
    pub grup: String,
    pub yer: String,
    pub ag: usize,
    pub malzeme: usize,
    pub m: [f32; 12],
}
#[derive(Deserialize, Clone, Debug)]
pub struct HamCok {
    pub ag: usize,
    pub malzeme: usize,
    pub n: usize,
    pub m: usize,
    pub im: String,
    pub kr: i64,
}
#[derive(Deserialize, Clone, Debug)]
pub struct HamModel {
    pub dosya: String,
    pub dugum: String,
    pub yer: String,
    pub m: [f32; 12],
}
#[derive(Deserialize, Clone, Copy, Debug)]
pub struct Isik {
    pub yer: [f32; 3],
    pub renk: [f32; 3],
    pub guc: f32,
    pub menzil: f32,
}
#[derive(Deserialize, Clone, Copy, Debug)]
pub struct Alev {
    pub yer: [f32; 3],
    pub boy: f32,
    pub guc: f32,
}
#[derive(Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct HamDunya {
    pub yerler: Vec<HamYer>,
    pub zemin: HamZemin,
    pub doku: Vec<HamDoku>,
    pub malzeme: Vec<Malzeme>,
    pub ag: Vec<HamAg>,
    pub nesne: Vec<HamNesne>,
    pub cok: Vec<HamCok>,
    pub model: Vec<HamModel>,
    pub isik: Vec<Isik>,
    pub alev: Vec<Alev>,
    pub zemin_doku: [i32; 2],
    pub yol_doku: [i32; 2],
}

/// Zemin yükseklikleri
#[derive(Clone, Debug, Default)]
pub struct Zemin {
    pub nx: usize,
    pub nz: usize,
    pub x0: f32,
    pub z0: f32,
    pub adim: f32,
    pub y: Vec<f32>,
}
impl Zemin {
    pub fn y(&self, x: f32, z: f32) -> f32 {
        if self.y.is_empty() {
            return 0.0;
        }
        let u = ((x - self.x0) / self.adim).clamp(0.0, self.nx as f32 - 1.001);
        let v = ((z - self.z0) / self.adim).clamp(0.0, self.nz as f32 - 1.001);
        let (i, j) = (u as usize, v as usize);
        let (s, t) = (u - i as f32, v - j as f32);
        let q = |a: usize, b: usize| self.y[(j + b) * self.nx + i + a];
        (q(0, 0) * (1.0 - s) + q(1, 0) * s) * (1.0 - t) + (q(0, 1) * (1.0 - s) + q(1, 1) * s) * t
    }
}

pub fn oku(klasor: &Path) -> Result<(HamDunya, Vec<u8>), Hata> {
    let yol = klasor.join("dunya.json");
    let s = std::fs::read(&yol).map_err(|e| Hata::yeni(format!("{} okunamadı: {e}", yol.display())))?;
    let h: HamDunya = serde_json::from_slice(&s).map_err(|e| Hata::yeni(format!("{} bozuk: {e}", yol.display())))?;
    Ok((h, crate::model::ac(&klasor.join("dunya.bin.gz"))?))
}

/// Oyunun klasörünü bulur: içinde `model/yer` ve `motor/dunya` olan ilk üst klasör
pub fn kok_bul(basla: &[PathBuf]) -> Option<PathBuf> {
    basla.iter().flat_map(|p| p.ancestors()).find(|p| p.join("model/yer").is_dir() && p.join("motor/dunya/dunya.json").is_file()).map(Path::to_path_buf)
}
