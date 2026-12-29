//! Kişiler: iskelet, duruş, deri. Kemikler ve hareket oyundakiyle (`src/dunya/insan.js`, `src/oyun/canavar.js`) aynıdır;
//! sınamalar oyundan ölçülen duruşlarla (`sinama/durus.json`) karşılaştırır.

use crate::{
    Hata,
    model::{Ag, Kose, Model},
};
use glam::{EulerRot, Mat3, Mat4, Quat, Vec3};
use std::{ops::Range, path::Path};

pub const KEMIK: [&str; 17] = ["kalca", "bel", "gogus", "boyun", "bas", "kolS", "onS", "elS", "kolR", "onR", "elR", "bacakS", "dizS", "ayakS", "bacakR", "dizR", "ayakR"];
const UST: [usize; 17] = [0, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
const KALCA: usize = 0;
const BEL: usize = 1;
const GOGUS: usize = 2;
const BOYUN: usize = 3;
const BAS: usize = 4;
/// Sol ve sağ kolun, bacağın ilk kemiği; ardından gelen ikisi alt kemik ve uçtur
const KOL: [usize; 2] = [5, 8];
const BACAK: [usize; 2] = [11, 14];

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Poz { #[default] Dur, Bak, Yuru, Kos, Cok, Yan, Kokla, Vurul, At, Uzan }
impl Poz {
    pub const HEPSI: [(&'static str, Poz); 10] = [("dur", Poz::Dur), ("bak", Poz::Bak), ("yuru", Poz::Yuru), ("kos", Poz::Kos), ("cok", Poz::Cok), ("yan", Poz::Yan), ("kokla", Poz::Kokla), ("vurul", Poz::Vurul), ("at", Poz::At), ("uzan", Poz::Uzan)];
    pub fn coz(s: &str) -> Option<Self> { Self::HEPSI.iter().find(|p| p.0 == s).map(|p| p.1) }
}

/// Bir kişinin o anki hâli
#[derive(Clone, Copy, Debug)]
pub struct Durus {
    pub poz: Poz,
    /// adım evresi (radyan) ve hız (m/sn)
    pub evre: f32,
    pub hiz: f32,
    /// 0 ayakta, 1 dört ayak üstünde
    pub emek: f32,
    /// yüzüne ışık tutulmuş: ellerini kaldırır
    pub kamas: f32,
    /// kollar ve boyun uzar
    pub bozul: f32,
    /// bu duruşa geçeli geçen süre
    pub sure: f32,
    pub zaman: f32,
}
impl Default for Durus {
    fn default() -> Self { Self { poz: Poz::Dur, evre: 0.0, hiz: 0.0, emek: 0.0, kamas: 0.0, bozul: 0.0, sure: 1.0, zaman: 0.0 } }
}

#[derive(Clone, Debug)]
pub struct Iskelet {
    dinlenme: [Vec3; 17],
    kalca: Vec3,
    don: [Quat; 17],
    olcek: [Vec3; 17],
}
impl Iskelet {
    /// `o`: omuzun orta çizgiye uzaklığı
    pub fn yeni(o: f32) -> Self {
        let v = Vec3::new;
        let dinlenme = [v(0.0, 0.95, 0.0), v(0.0, 1.1, -0.005), v(0.0, 1.28, -0.01), v(0.0, 1.49, -0.008), v(0.0, 1.565, 0.008), v(o, 1.43, -0.012), v(o + 0.085, 1.175, -0.022), v(o + 0.14, 0.935, 0.012), v(-o, 1.43, -0.012), v(-o - 0.085, 1.175, -0.022), v(-o - 0.14, 0.935, 0.012), v(0.095, 0.92, 0.0), v(0.102, 0.5, 0.014), v(0.106, 0.085, -0.02), v(-0.095, 0.92, 0.0), v(-0.102, 0.5, 0.014), v(-0.106, 0.085, -0.02)];
        Self { dinlenme, kalca: dinlenme[0], don: [Quat::IDENTITY; 17], olcek: [Vec3::ONE; 17] }
    }
    /// Kemiklerin figür çerçevesindeki yerleri
    pub fn matrisler(&self) -> [Mat4; 17] {
        let mut m = [Mat4::IDENTITY; 17];
        for k in 0..17 { m[k] = self.bir(k, &m); }
        m
    }
    fn bir(&self, k: usize, m: &[Mat4; 17]) -> Mat4 {
        let yer = if k == KALCA { self.kalca } else { self.dinlenme[k] - self.dinlenme[UST[k]] };
        let y = Mat4::from_scale_rotation_translation(self.olcek[k], self.don[k], yer);
        if k == KALCA { y } else { m[UST[k]] * y }
    }
    /// Köşeyi dinlenme yerinden o anki yerine taşıyan matrisler
    pub fn deri(&self) -> [Mat4; 17] {
        let m = self.matrisler();
        std::array::from_fn(|k| m[k] * Mat4::from_translation(-self.dinlenme[k]))
    }
    /// Önceki duruşa yaklaştırır: `pay` 1 ise bütünüyle odur
    pub fn karistir(&mut self, once: &Iskelet, pay: f32) {
        for k in 0..17 { (self.don[k], self.olcek[k]) = (self.don[k].slerp(once.don[k], pay), self.olcek[k].lerp(once.olcek[k], pay)); }
        self.kalca = self.kalca.lerp(once.kalca, pay);
    }
    fn cevir(&mut self, k: usize, x: f32, y: f32, z: f32) { self.don[k] = Quat::from_euler(EulerRot::YXZ, y, x, z); }

    /// Yürüyüş ve koşu: `guc` 0..1
    fn yuru(&mut self, evre: f32, guc: f32, adim: f32, sendele: f32) {
        let (s, c) = evre.sin_cos();
        for (y, f) in [1.0, -1.0].into_iter().enumerate() {
            let (v, sal) = (s * f, (c * f).max(0.0));
            self.cevir(BACAK[y], -v * adim * guc - sal * 0.28 * guc, 0.0, f * 0.02);
            self.cevir(BACAK[y] + 1, (sal * 0.95 + 0.12 + (-v).max(0.0) * 0.18) * guc, 0.0, 0.0);
            self.cevir(BACAK[y] + 2, (v * 0.22 - sal * 0.25) * guc, 0.0, 0.0);
            self.cevir(KOL[y], v * adim * 0.75 * guc, 0.0, f * 0.06);
            self.cevir(KOL[y] + 1, -0.22 - (-v).max(0.0) * 0.3 * guc, 0.0, 0.0);
        }
        self.kalca.y = self.dinlenme[KALCA].y - 0.018 * guc - s.abs() * 0.028 * guc;
        let yalpa = sendele * (evre * 0.5).sin();
        self.cevir(KALCA, 0.02 * guc, s * 0.08 * guc, c * 0.035 * guc + yalpa * 0.09);
        self.cevir(GOGUS, 0.07 * guc, -s * 0.12 * guc, -c * 0.03 * guc - yalpa * 0.07);
    }

    /// Eli figür çerçevesindeki bir noktaya uzatır (iki kemikli ters kinematik). `yan`: 0 sol, 1 sağ
    fn uzan(&mut self, yan: usize, hedef: Vec3, dirsek: [f32; 3], guc: f32) {
        let k = KOL[yan];
        let ust = self.matrisler()[UST[k]];
        let qu = Quat::from_mat3(&{ let m = Mat3::from_mat4(ust); Mat3::from_cols(m.x_axis.normalize(), m.y_axis.normalize(), m.z_axis.normalize()) });
        let bas = ust.transform_point3(self.dinlenme[k] - self.dinlenme[UST[k]]);
        let (r1, r2) = (self.dinlenme[k + 1] - self.dinlenme[k], self.dinlenme[k + 2] - self.dinlenme[k + 1]);
        let (l1, l2) = (r1.length(), r2.length());
        let d = (hedef - bas).length().clamp(0.08, (l1 + l2) * 0.998);
        let u = (hedef - bas).normalize();
        let ca = ((l1 * l1 + d * d - l2 * l2) / (2.0 * l1 * d)).clamp(-1.0, 1.0);
        let p = Vec3::from(dirsek);
        let p = (p - u * p.dot(u)).normalize();
        let e = bas + u * ca * l1 + p * (1.0 - ca * ca).sqrt() * l1;
        let q1 = Quat::from_rotation_arc(r1.normalize(), (e - bas).normalize());
        let q2 = Quat::from_rotation_arc(r2.normalize(), (bas + u * d - e).normalize());
        let (y1, y2) = (qu.inverse() * q1, q1.inverse() * q2);
        (self.don[k], self.don[k + 1]) = if guc < 1.0 { (self.don[k].slerp(y1, guc), self.don[k + 1].slerp(y2, guc)) } else { (y1, y2) };
    }

    /// Kişiyi duruşa sokar. Bertuğ'un oyundaki bütün halleri: titreyen baş, dört ayak, çömelme...
    pub fn dur(&mut self, d: &Durus) {
        let (t, e, b, poz) = (d.zaman, d.emek.clamp(0.0, 1.0), d.bozul, d.poz);
        let tik = (t * 7.0).floor();
        let se = |k: f32| gurultu(tik * 0.91 + k * 7.7, k, 3.0);
        let sar = gurultu(t * 23.0, 4.0, 1.0);
        self.don = [Quat::IDENTITY; 17];
        self.kalca = self.dinlenme[KALCA];
        if matches!(poz, Poz::Yuru | Poz::Kos) {
            let kos = poz == Poz::Kos;
            self.yuru(d.evre, (d.hiz / if kos { 3.4 } else { 1.2 }).clamp(0.0, 1.0), if kos { 0.78 } else { 0.34 }, if kos { 0.7 } else { 1.5 });
        } else {
            self.cevir(GOGUS, 0.12 + 0.03 * (t * 1.3).sin(), 0.0, 0.05);
            self.cevir(KOL[0], -0.05, 0.0, 0.07);
            self.cevir(KOL[1], 0.03, 0.0, -0.07);
        }
        let bx = match poz { Poz::Kos => -0.15, Poz::Bak => -0.05, _ => 0.34 };
        let bz = if poz == Poz::Bak { 0.75 * yumusat(0.1, 0.9, d.sure) } else { 0.28 + se(1.0) * 0.12 };
        self.cevir(BOYUN, bx * 0.5, 0.0, bz * 0.4);
        self.cevir(BAS, bx * 0.6 + se(2.0) * 0.09 * (1.0 + b), se(3.0) * 0.12 * (1.0 + b * 2.0), bz * 0.6 + sar * 0.05 * b);
        match poz {
            Poz::Kokla => { self.cevir(GOGUS, 0.55, (t * 1.1).sin() * 0.5, 0.0); self.cevir(BAS, -0.35 + (t * 5.0).sin() * 0.05, (t * 1.7).sin() * 0.5, 0.35); }
            Poz::Yan => {
                self.cevir(GOGUS, -0.45 + sar * 0.12, sar * 0.2, 0.2);
                self.uzan(0, Vec3::new(0.12, 1.62, 0.34), [0.6, -0.6, 0.0], 1.0);
                self.uzan(1, Vec3::new(-0.1, 1.68, 0.36), [-0.6, -0.6, 0.0], 1.0);
                self.cevir(BAS, 0.3, sar * 0.5, 0.3);
            }
            Poz::Kos => {
                if e < 0.5 {
                    let s = d.evre.sin();
                    self.cevir(GOGUS, 0.34, s * 0.12, 0.0);
                    self.uzan(0, Vec3::new(0.2 + sar * 0.04, 1.3 + s * 0.14, 0.52), [0.4, -1.0, -0.3], 0.85);
                    self.uzan(1, Vec3::new(-0.2 + sar * 0.04, 1.3 - s * 0.14, 0.52), [-0.4, -1.0, -0.3], 0.85);
                }
                if d.kamas > 0.02 {
                    let k = d.kamas;
                    self.uzan(0, Vec3::new(0.03, 1.68 + sar * 0.02, 0.27), [0.8, -0.5, 0.1], k);
                    self.uzan(1, Vec3::new(-0.16, 1.45, 0.42), [-0.6, -0.8, 0.0], k * 0.8);
                    self.cevir(GOGUS, 0.34 + (-0.12 - 0.34) * k, 0.25 * k, 0.0);
                    self.cevir(BOYUN, 0.1 * k, 0.35 * k, 0.1);
                    self.cevir(BAS, 0.2 * k, 0.45 * k + sar * 0.12 * k, 0.2);
                }
            }
            Poz::Cok => { // diz üstü, iki büklüm, eller kulaklarda
                let sal = (t * 3.1).sin() * 0.06;
                self.kalca.y = 0.47;
                self.cevir(KALCA, 0.12, 0.0, 0.0);
                for (y, q) in [1.0, -1.0].into_iter().enumerate() { self.cevir(BACAK[y], -0.42, 0.0, q * 0.1); self.cevir(BACAK[y] + 1, 1.86, 0.0, 0.0); self.cevir(BACAK[y] + 2, 0.7, 0.0, 0.0); }
                self.cevir(GOGUS, 0.72 + sal + sar * 0.05, sar * 0.06, 0.0);
                self.cevir(BOYUN, 0.3, 0.0, sar * 0.05);
                self.cevir(BAS, 0.45 - sal, sar * 0.22, sar * 0.1);
                let bas = self.matrisler()[BAS];
                for (y, q) in [1.0, -1.0].into_iter().enumerate() { self.uzan(y, bas.transform_point3(Vec3::new(q * 0.115, 0.1, 0.03)), [q * 0.9, -0.5, 0.3], 1.0); }
            }
            Poz::Vurul => {
                let k = yumusat(0.0, 0.12, d.sure) * (1.0 - 0.45 * yumusat(0.5, 1.15, d.sure));
                self.cevir(GOGUS, -0.62 * k, sar * 0.2, 0.28 * k);
                self.cevir(BOYUN, -0.3 * k, 0.0, 0.2 * k);
                self.cevir(BAS, -0.5 * k, sar * 0.35, 0.3 * k);
                self.cevir(BACAK[1], 0.5 * k, 0.0, 0.0);
                self.cevir(BACAK[1] + 1, 0.55 * k, 0.0, 0.0);
                self.uzan(0, Vec3::new(0.62, 1.55 + sar * 0.05, 0.1), [0.5, -0.8, -0.3], k);
                self.uzan(1, Vec3::new(-0.12, 1.22, 0.24), [-0.8, -0.4, 0.0], k);
            }
            Poz::At => { // kolunu geriye açar, savurur
                let (g, s) = (yumusat(0.08, 0.5, d.sure), yumusat(0.52, 0.66, d.sure));
                let w = g * (1.0 - yumusat(0.75, 1.1, d.sure));
                let ara = |a: f32, b: f32| a + (b - a) * s;
                self.cevir(GOGUS, ara(-0.16, 0.42) * w, ara(-0.62, 0.55) * w, 0.0);
                self.cevir(BAS, 0.05, ara(0.5, -0.4) * w, 0.1);
                self.cevir(BACAK[0], ara(0.1, -0.5) * w, 0.0, 0.0);
                self.cevir(BACAK[1], ara(0.0, 0.4) * w, 0.0, 0.0);
                self.cevir(BACAK[1] + 1, 0.35 * w, 0.0, 0.0);
                self.uzan(1, Vec3::new(ara(-0.42, -0.02), ara(1.86, 1.12), ara(-0.38, 0.62)), [-0.8, -0.2, -0.4], w);
                self.uzan(0, Vec3::new(ara(0.22, 0.42), 1.35, ara(0.42, -0.1)), [0.6, -0.9, 0.0], w * 0.9);
            }
            Poz::Uzan => {
                self.uzan(0, Vec3::new(0.13, 1.42 + sar * 0.02, 0.56), [0.5, -1.0, 0.0], 1.0);
                self.uzan(1, Vec3::new(-0.13, 1.4 - sar * 0.02, 0.56), [-0.5, -1.0, 0.0], 1.0);
            }
            _ => {}
        }
        if e > 0.02 { // dört ayak üstünde: gövde yere yakın, dirsek ve dizler dışa açık, baş hep önünde
            let v = d.evre;
            let g = (d.hiz / 4.0).clamp(0.0, 1.0);
            let (dal, kal) = ((v * 2.0).sin(), v.sin());
            self.kalca.y += (0.55 + dal * 0.06 * g - self.kalca.y) * e;
            self.cevir(KALCA, (1.34 + dal * 0.1 * g) * e, kal * 0.2 * g * e, kal * 0.1 * g * e);
            self.cevir(BEL, -0.1 * dal * g * e, 0.0, 0.0);
            self.cevir(GOGUS, (0.06 - dal * 0.12 * g) * e, -kal * 0.14 * g * e, 0.0);
            self.cevir(BOYUN, -0.86 * e, se(5.0) * 0.12 * e, 0.1 * e);
            self.cevir(BAS, -0.66 * e + dal * 0.07 * g, se(4.0) * 0.34 * e, (0.42 + se(6.0) * 0.16) * e + sar * 0.1);
            for (y, q) in [1.0, -1.0].into_iter().enumerate() {
                let kay = if q > 0.0 { 0.0 } else { 2.5 };
                let (k, a) = ((v + kay).sin() * g, (v + 3.5 + kay).sin() * g);
                self.cevir(BACAK[y], (-1.52 + k * 0.62) * e, 0.0, q * 0.4 * e);
                self.cevir(BACAK[y] + 1, (1.62 - k * 0.5) * e, 0.0, 0.0);
                self.cevir(BACAK[y] + 2, 0.3 * e, 0.0, 0.0);
                self.cevir(KOL[y], (-1.34 - a * 0.74) * e, 0.0, q * 0.44 * e);
                self.cevir(KOL[y] + 1, (-0.42 - a.max(0.0) * 0.75) * e, 0.0, -q * 0.18 * e);
            }
            // yerden atılırken eller, gövde daha doğrulmadan hedefe uzanır
            if poz == Poz::Uzan { for (y, q) in [1.0, -1.0].into_iter().enumerate() { self.uzan(y, Vec3::new(q * 0.13, 1.41 - 0.55 * e, 0.56 + 0.2 * e), [q * 0.5, -1.0, 0.0], 1.0 - e); } }
        }
        for y in KOL { self.olcek[y] = Vec3::new(1.0 - b * 0.1, 1.0 + b * 0.32, 1.0 - b * 0.1); self.olcek[y + 1] = Vec3::new(1.0, 1.0 + b * 0.16, 1.0); }
        self.olcek[BOYUN] = Vec3::new(1.0, 1.0 + b * 0.45, 1.0);
        self.olcek[BAS] = Vec3::new(1.0, 1.0 / (1.0 + b * 0.45), 1.0);
    }
}

/// Yüzün o anki hâli
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Yuz {
    /// 0 kapalı, 1 sonuna kadar açık
    pub agiz: f32,
    /// 0 göz açık, 1 kapalı
    pub kapak: f32,
    /// gözlerin dönüşü (radyan): aşağı, yana
    pub bakis: [f32; 2],
}

/// Sahnedeki bir kişinin o anki yeri ve hâli
#[derive(Clone, Debug)]
pub struct KisiAn {
    /// `KISILER`deki adı
    pub ad: String,
    /// ayaklarının arası
    pub yer: Vec3,
    /// derece, kameranınki gibi: 0 kuzeye bakar, artınca sola döner
    pub yon: f32,
    pub durus: Durus,
    pub yuz: Yuz,
    /// gözleri yakındaki kameraya döner
    pub bakar: bool,
    /// gözlerin karanlıkta parlaması, 0..1
    pub parilti: f32,
    /// poz yeni değiştiyse önceki duruş ve ondan kalan pay
    pub once: Option<(Durus, f32)>,
}
impl KisiAn {
    pub fn yeni(ad: &str, yer: Vec3, yon: f32) -> Self { Self { ad: ad.into(), yer, yon, durus: Durus::default(), yuz: Yuz::default(), bakar: true, parilti: 0.0, once: None } }
    /// Figürün çerçevesinden dünyaya. Bertuğ çıplak ayak, çamura biraz batar
    pub fn matris(&self) -> Mat4 {
        let y = self.yer - Vec3::Y * if self.ad == "bertug" { 0.035 } else { 0.0 };
        Mat4::from_rotation_translation(Quat::from_rotation_y(self.yon.to_radians() + std::f32::consts::PI), y)
    }
}
impl Yuz {
    /// Gözlerin `hedef`e dönüşü; hedef arkada ya da uzaktaysa düz bakar. `bas`: başın dünyadaki yeri
    pub fn bak(&mut self, bas: Mat4, hedef: Vec3) {
        let p = bas.inverse().transform_point3(hedef) - Vec3::Y * 0.118;
        let (yan, uzak) = (p.x.atan2(p.z), p.length());
        self.bakis = if yan.abs() < 0.95 && uzak < 9.0 { [(-p.y.atan2(p.x.hypot(p.z))).clamp(-0.3, 0.3), yan.clamp(-0.5, 0.5)] } else { [0.0; 2] };
    }
}

/// Kişinin aynı malzemeyle çizilen parçası
#[derive(Clone, Debug)]
pub struct KisiParca {
    pub ad: &'static str,
    /// `gorsel/yuz` içindeki resim
    pub doku: Option<String>,
    pub indis: Range<u32>,
    pub renk: f32,
    pub puruz: f32,
    pub metal: f32,
    pub ortam: f32,
    pub saydam: f32,
    /// köşe rengi de çarpılır
    pub kose_rengi: bool,
    pub cift: bool,
}

/// Oyundaki bir kişinin bedeni, yüzü, saçı ve gözleri
#[derive(Clone, Debug)]
pub struct KisiModel {
    pub ad: String,
    pub o: f32,
    pub kose: Vec<Kose>,
    pub indis: Vec<u32>,
    pub parca: Vec<KisiParca>,
    /// köşe başına iki kemik ve ikincinin payı
    bag: Vec<([u8; 2], f32)>,
    /// yüz derisi: ilk köşesi ve köşe başına göz kapağıyla çenenin tam açıkken kayması
    yuz_ilk: usize,
    kapak: Vec<Vec3>,
    cene: Vec<Vec3>,
    /// gözlerin köşeleri ve merkezleri
    goz: [(Range<usize>, Vec3); 2],
}

/// Blender'daki yüzün ölçüleri (`ek`): göz aralığı, eni, kapakları, eğimi, derinliği; ağzın yeri ve eni
#[derive(serde::Deserialize)]
struct YuzOlcu { ara: f32, en: f32, ust: f32, alt: f32, eg: f32, der: f32, ay: f32, aen: f32, gul: f32, boy: f32 }
const GOZ_Y: f32 = 1.683;
/// bu kişilerin kendi bedeni yok, benzer yapılı birininkini giyer
const BEDEN: [(&str, &str); 3] = [("bertug", "cin"), ("yigit", "kadir"), ("erdem", "kadir")];

/// Sahneye konabilecek kişiler: adı, ekrandaki adı
pub const KISILER: [(&str, &str); 12] = [("bertug", "Bertuğ"), ("kadir", "Kadir"), ("yigit", "Yiğit"), ("erdem", "Erdem"), ("omer", "Ömer"), ("ahmet", "Ahmet"), ("alperen", "Alperen"), ("berk", "Berk"), ("devrim", "Devrim"), ("mehdi", "Mehdi"), ("okbi", "Okbi"), ("ozan", "Ozan")];

impl KisiModel {
    pub fn oku(kok: &Path, ad: &str) -> Result<Self, Hata> {
        if !KISILER.iter().any(|k| k.0 == ad) { return Err(Hata::yeni(format!("`{ad}` diye biri yok. Olanlar: {}", KISILER.map(|k| k.0).join(", ")))); }
        let (cin, omer) = (ad == "bertug", ad == "omer");
        let beden = BEDEN.iter().find(|b| b.0 == ad).map_or(ad, |b| b.1);
        let kafa = if cin { "cin" } else { ad };
        let ac = |d: &str| Model::oku(&kok.join("model/yer").join(format!("{d}.bin.gz")));
        let (b, k) = (ac(&format!("beden-{beden}"))?, ac(&format!("kafa-{kafa}"))?);
        let q: YuzOlcu = serde_json::from_value(k.ek.clone()).map_err(|e| Hata::yeni(format!("kafa-{kafa}: yüz ölçüleri eksik: {e}")))?;
        let mut m = Self { ad: ad.into(), o: if cin { 0.176 } else { 0.182 }, kose: vec![], indis: vec![], parca: vec![], bag: vec![], yuz_ilk: 0, kapak: vec![], cene: vec![], goz: [(0..0, Vec3::ZERO), (0..0, Vec3::ZERO)] };
        // --- beden: kemikler köşe renginde durur ---
        let kuru = !cin && !omer;
        for a in b.dugum.get("beden").into_iter().flatten() {
            let bag = a.kose.iter().map(|k| ([(k.c[0] as f32 / 15.0).round() as u8, (k.c[1] as f32 / 15.0).round() as u8], k.c[2] as f32 / 255.0)).collect();
            m.ekle(a, bag, KisiParca { ad: "kumas", doku: Some(format!("beden-{beden}.jpg")), indis: 0..0, renk: if cin { 0.6 } else if kuru { 0.4 } else { 0.5 }, puruz: if cin { 0.6 } else if kuru { 0.9 } else { 0.74 }, metal: 0.0, ortam: if kuru { 0.35 } else { 0.55 }, saydam: 1.0, kose_rengi: false, cift: false });
        }
        // --- kafa: boynu iki kemiğe bağlı, saç ve göz başla birlikte döner ---
        let islak = cin || omer;
        let sec = |a, b| if islak { a } else { b };
        for a in k.dugum.get("kafa").into_iter().flatten() {
            let ilk = m.kose.len();
            let duz = |ad, doku: Option<String>, puruz, ortam| KisiParca { ad, doku, indis: 0..0, renk: 1.0, puruz, metal: 0.0, ortam, saydam: 1.0, kose_rengi: true, cift: false };
            let p = match a.malzeme.as_str() {
                "ten" => {
                    m.yuz_ilk = ilk;
                    (m.kapak, m.cene) = a.kose.iter().map(|k| yuz_kay(Vec3::from(k.p), &q)).unzip();
                    KisiParca { renk: if cin { 0.62 } else if omer { 0.5 } else { 0.34 }, ..duz("ten", Some(format!("{}.jpg", if omer { "omer-yara" } else { kafa })), sec(0.4, 0.62), sec(0.8, 0.45)) }
                }
                "sac" => KisiParca { cift: true, ..duz("sac", Some("tel.jpg".into()), sec(0.36, 0.58), sec(0.9, 0.6)) },
                "goz" => {
                    let y = a.kose.len() / 2;
                    m.goz = [0, 1].map(|i| (ilk + i * y..ilk + (i + 1) * y, Vec3::new(if i == 1 { q.ara } else { -q.ara }, GOZ_Y, 0.0735 - q.der)));
                    KisiParca { renk: if cin { 0.63 } else { 0.262 }, ..duz("goz", None, 0.07, 1.2) }
                }
                "cerceve" => duz("cerceve", None, 0.2, 1.2),
                "altin" => KisiParca { metal: 0.9, ..duz("altin", None, 0.28, 1.3) },
                _ => KisiParca { renk: 0.8, saydam: 0.1, kose_rengi: false, cift: true, ..duz("mercek", None, 0.04, 1.6) },
            };
            let bag = a.kose.iter().map(|k| if p.ad == "ten" { ([BOYUN as u8, BAS as u8], yumusat(1.478, 1.572, k.p[1])) } else { ([BAS as u8; 2], 0.0) }).collect();
            m.ekle(a, bag, p);
        }
        if m.kose.iter().zip(&m.bag).any(|(_, (k, _))| k.iter().any(|k| *k > 16)) { return Err(Hata::yeni(format!("beden-{beden}: kemik bilgisi bozuk"))); }
        for k in &mut m.kose { k.u[1] = 1.0 - k.u[1]; k.nesne = 0; } // tarayıcı resmi alttan başlatır, ekran kartı üstten
        m.parca.sort_by_key(|p| p.saydam < 1.0);
        Ok(m)
    }
    fn ekle(&mut self, a: &Ag, bag: Vec<([u8; 2], f32)>, mut p: KisiParca) {
        let (k, i) = (self.kose.len() as u32, self.indis.len() as u32);
        self.kose.extend_from_slice(&a.kose);
        self.bag.extend(bag);
        self.indis.extend(a.indis.iter().map(|x| x + k));
        p.indis = i..self.indis.len() as u32;
        self.parca.push(p);
    }
    /// Duruşa girmiş köşeler, figürün kendi çerçevesinde; ayrıca kutusu
    pub fn deri(&self, i: &Iskelet, y: &Yuz, c: &mut Vec<Kose>) -> (Vec3, Vec3) {
        let m = i.deri();
        let (mut alt, mut ust) = (Vec3::INFINITY, Vec3::NEG_INFINITY);
        let goz = Mat3::from_quat(Quat::from_euler(EulerRot::YXZ, y.bakis[1], y.bakis[0], 0.0));
        c.clear();
        c.reserve(self.kose.len());
        for (s, (k, (b, w))) in self.kose.iter().zip(&self.bag).enumerate() {
            let (mut p, mut n) = (Vec3::from(k.p), Vec3::new(k.n[0] as f32, k.n[1] as f32, k.n[2] as f32));
            if let Some(t) = s.checked_sub(self.yuz_ilk).filter(|t| *t < self.kapak.len()) { p += self.kapak[t] * y.kapak + self.cene[t] * y.agiz; }
            for (r, o) in &self.goz { if r.contains(&s) { p = *o + goz * (p - *o); n = goz * n; } }
            let (a, b) = (&m[b[0] as usize], &m[b[1] as usize]);
            let (pa, na) = (a.transform_point3(p), a.transform_vector3(n));
            let (p, n) = if *w > 0.0 { (pa.lerp(b.transform_point3(p), *w), na.lerp(b.transform_vector3(n), *w)) } else { (pa, na) };
            let n = n.normalize_or_zero() * 127.0;
            (alt, ust) = (alt.min(p), ust.max(p));
            c.push(Kose { p: p.to_array(), n: [n.x.round() as i8, n.y.round() as i8, n.z.round() as i8, 0], ..*k });
        }
        (alt, ust)
    }
}

/// Yüz köşesinin göz kapanınca ve ağız sonuna kadar açılınca ne kadar kaydığı (oyundaki `src/oyun/kafa.js` ile aynı)
fn yuz_kay(p: Vec3, q: &YuzOlcu) -> (Vec3, Vec3) {
    let (mut kapak, mut cene) = (Vec3::ZERO, Vec3::ZERO);
    let (s, c) = q.eg.sin_cos();
    let kure = |x: f32, y: f32| 0.0147 * (1.0 - (x / 0.017).powi(2) - (y / 0.0148).powi(2)).max(0.0).sqrt();
    let (dx, dy, dz) = (p.x.abs() - q.ara, p.y - GOZ_Y, p.z - (0.0735 - q.der));
    let (u, v) = (dx * c + dy * s, -dx * s + dy * c);
    let t = (u / q.en).clamp(-1.0, 1.0);
    let kk = (1.0 - t * t).max(0.0).powf(0.72);
    let (yu, yl) = (q.ust * kk * (1.0 - 0.1 * t), -q.alt * kk * (1.0 + 0.2 * t));
    if dz > 0.003 && u.abs() < q.en * 1.12 && v > yu - 0.0014 && v < yu + 0.0085 {
        let f = yumusat(yu + 0.0085, yu + 0.0006, v);
        let v2 = v - (yu - yl) * f;
        kapak = Vec3::new(-p.x.signum() * s * (v2 - v), c * (v2 - v), (kure(u, v2) - kure(u, v)).clamp(-0.004, 0.004) * f);
    }
    let alt = GOZ_Y - p.y;
    let ys = if alt <= 0.0 { p.y } else if alt < 0.116 * q.boy { GOZ_Y - alt / q.boy } else { p.y + 0.116 * q.boy - 0.116 };
    let a = p.x.abs() / (0.0268 * q.aen);
    let cz = 1.6124 + q.ay + q.gul * 0.0052 * a.min(1.3).powi(2) - 0.00035;
    let e = 0.0007 + 0.017 * ((a - 0.9) / 0.6).clamp(0.0, 1.0);
    let w = yumusat(cz + e, cz - e, ys) * yumusat(-0.005, 0.045, p.z) * yumusat(1.54, 1.572, ys);
    if w > 0.0 {
        let (ry, (s2, c2)) = (p.y - 1.652, 0.17f32.sin_cos());
        cene = Vec3::new(0.0, ry * c2 - p.z * s2 - ry, p.z * c2 + ry * s2 - p.z) * w;
    }
    (kapak, cene)
}

fn yumusat(a: f32, b: f32, x: f32) -> f32 { let t = ((x - a) / (b - a)).clamp(0.0, 1.0); t * t * (3.0 - 2.0 * t) }

/// Oyundaki değer gürültüsünün aynısı, sonuç -1..1
fn gurultu(x: f32, y: f32, z: f32) -> f32 {
    let karma = |x: i32, y: i32, z: i32| {
        let mut h = (x.wrapping_mul(374761393) ^ y.wrapping_mul(668265263) ^ z.wrapping_mul(2147483647)) as u32;
        h = (h ^ (h >> 13)).wrapping_mul(1274126177);
        (h ^ (h >> 16)) as f32 / 4294967296.0
    };
    let (x0, y0, z0) = (x.floor(), y.floor(), z.floor());
    let y3 = |f: f32| f * f * (3.0 - 2.0 * f);
    let (u, v, w) = (y3(x - x0), y3(y - y0), y3(z - z0));
    let c = |i: i32, j: i32, k: i32| karma(x0 as i32 + i, y0 as i32 + j, z0 as i32 + k);
    let l = |a: f32, b: f32, t: f32| a + (b - a) * t;
    let kat = |k: i32| l(l(c(0, 0, k), c(1, 0, k), u), l(c(0, 1, k), c(1, 1, k), u), v);
    l(kat(0), kat(1), w) * 2.0 - 1.0
}

#[cfg(test)]
mod sinama {
    use super::*;
    use std::collections::BTreeMap;

    #[derive(serde::Deserialize)]
    struct Ornek { ad: String, poz: String, t: f32, #[serde(default)] evre: f32, #[serde(default)] hiz: f32, #[serde(default)] emek: f32, #[serde(default)] kam: f32, #[serde(default)] bozul: f32, #[serde(default)] sure: f32, kemik: BTreeMap<String, Vec<f32>> }
    #[derive(serde::Deserialize)]
    struct Dosya { o: f32, sira: Vec<String>, durus: Vec<Ornek> }

    /// Her duruşta her kemik oyundakiyle aynı yerde ve aynı yönde durur
    #[test]
    fn duruslar_oyundakiyle_ayni() {
        let d: Dosya = serde_json::from_str(include_str!("../sinama/durus.json")).unwrap();
        assert_eq!(d.sira, KEMIK);
        assert!(d.durus.len() >= 15);
        let mut i = Iskelet::yeni(d.o);
        for q in &d.durus {
            i.dur(&Durus { poz: Poz::coz(&q.poz).unwrap(), evre: q.evre, hiz: q.hiz, emek: q.emek, kamas: q.kam, bozul: q.bozul, sure: q.sure, zaman: q.t });
            for (k, m) in KEMIK.iter().zip(i.matrisler()) {
                let (b, c) = (&q.kemik[*k], m.to_cols_array());
                let fark = b.iter().zip(&c).map(|(x, y)| (x - y).abs()).fold(0.0, f32::max);
                assert!(fark < 2e-3, "{} duruşunda {k} kemiği {fark:.4} şaşıyor\noyun {b:?}\nmotor {c:?}", q.ad);
            }
        }
    }

    #[test]
    fn karisim_iki_durusun_arasindadir() {
        let kur = |poz| { let mut i = Iskelet::yeni(0.18); i.dur(&Durus { poz, ..Default::default() }); i };
        let (a, b) = (kur(Poz::Dur), kur(Poz::Cok));
        let el = |i: &Iskelet| i.matrisler()[7].transform_point3(Vec3::ZERO);
        let ara = |p| { let mut q = a.clone(); q.karistir(&b, p); el(&q) };
        assert!(ara(0.0).distance(el(&a)) < 1e-4 && ara(1.0).distance(el(&b)) < 1e-4);
        let m = ara(0.5);
        assert!(m.distance(el(&a)) > 0.05 && m.distance(el(&b)) > 0.05);
    }

    /// Dört ayaktan doğrulup atılırken eller hemen öne uzanır
    #[test]
    fn dogrulurken_eller_one_uzanir() {
        let on = |emek| { let mut i = Iskelet::yeni(0.176); i.dur(&Durus { poz: Poz::Uzan, emek, zaman: 2.0, ..Default::default() }); let m = i.matrisler(); [7, 10].map(|k| m[k].transform_point3(Vec3::ZERO).z) };
        let (tam, yari) = (on(0.0), on(0.2));
        assert!(tam.iter().all(|z| *z > 0.4), "{tam:?}");
        assert!(yari.iter().all(|z| *z > 0.3), "{yari:?}");
    }

    fn kok() -> std::path::PathBuf { Path::new(env!("CARGO_MANIFEST_DIR")).join("../..") }

    /// Herkesin modeli açılır; dimdik dururken köşeler yerinden oynamaz, ayaklar yerdedir
    #[test]
    fn herkes_acilir_ve_dimdik_durur() {
        for (ad, _) in KISILER {
            let m = KisiModel::oku(&kok(), ad).unwrap();
            assert_eq!(m.kose.len(), m.bag.len(), "{ad}");
            for p in ["kumas", "ten", "sac", "goz"] { assert!(m.parca.iter().any(|q| q.ad == p && !q.indis.is_empty()), "{ad}: {p} yok"); }
            assert!(m.indis.iter().all(|i| (*i as usize) < m.kose.len()), "{ad}");
            assert!(m.bag.iter().all(|(k, w)| k.iter().all(|k| *k < 17) && (0.0..=1.0).contains(w)), "{ad}: kemik payı bozuk");
            for p in &m.parca { if let Some(d) = &p.doku { assert!(kok().join("gorsel/yuz").join(d).is_file(), "{ad}: {d} yok"); } }
            let mut c = vec![];
            let (alt, ust) = m.deri(&Iskelet::yeni(m.o), &Yuz::default(), &mut c);
            assert_eq!(c.len(), m.kose.len());
            for (a, b) in c.iter().zip(&m.kose) { assert!(Vec3::from(a.p).distance(Vec3::from(b.p)) < 1e-4, "{ad}: dinlenme duruşu kaydı"); }
            assert!((-0.06..0.06).contains(&alt.y) && (1.6..2.1).contains(&ust.y), "{ad}: {alt} {ust}");
        }
        assert!(KisiModel::oku(&kok(), "hayali").is_err());
    }

    /// Koşarken beden kopmaz: üçgen kenarları aşırı uzamaz, gözler kafanın içinde kalır
    #[test]
    fn hareket_ederken_beden_kopmaz() {
        let m = KisiModel::oku(&kok(), "bertug").unwrap();
        let mut i = Iskelet::yeni(m.o);
        let kenar = |k: &[Kose], a: u32, b: u32| Vec3::from(k[a as usize].p).distance(Vec3::from(k[b as usize].p));
        for (poz, emek) in [(Poz::Kos, 0.0), (Poz::Kos, 1.0), (Poz::Yuru, 0.0), (Poz::Cok, 0.0), (Poz::Uzan, 0.0)] {
            i.dur(&Durus { poz, emek, evre: 2.0, hiz: 5.0, zaman: 1.7, ..Default::default() });
            let mut c = vec![];
            m.deri(&i, &Yuz::default(), &mut c);
            let uzun = m.indis.chunks_exact(3).flat_map(|t| [(t[0], t[1]), (t[1], t[2])]).filter(|(a, b)| kenar(&c, *a, *b) > kenar(&m.kose, *a, *b) + 0.09).count();
            assert!(uzun * 400 < m.indis.len(), "{poz:?}: {uzun} kenar koptu");
            let bas = i.matrisler()[4].transform_point3(Vec3::new(0.0, 0.118, 0.07));
            let goz = m.parca.iter().find(|p| p.ad == "goz").unwrap();
            for k in &m.indis[goz.indis.start as usize..goz.indis.end as usize] { assert!(Vec3::from(c[*k as usize].p).distance(bas) < 0.075, "{poz:?}: göz yerinden çıktı"); }
        }
    }

    /// Ağız çeneyi indirir, göz kapağı yalnız gözün çevresini oynatır
    #[test]
    fn agiz_ve_goz_kapagi_yalniz_yuzu_oynatir() {
        let m = KisiModel::oku(&kok(), "bertug").unwrap();
        let i = Iskelet::yeni(m.o);
        let fark = |y: Yuz| { let mut c = vec![]; m.deri(&i, &y, &mut c); c.iter().zip(&m.kose).map(|(a, b)| (Vec3::from(b.p), Vec3::from(a.p) - Vec3::from(b.p))).filter(|(_, d)| d.length() > 2e-4).collect::<Vec<_>>() };
        let cene = fark(Yuz { agiz: 1.0, ..Default::default() });
        assert!(cene.len() > 200 && cene.iter().all(|(p, _)| p.y > 1.53 && p.y < 1.64 && p.z > -0.01), "{}", cene.len());
        assert!(cene.iter().map(|(_, d)| d.y).fold(0.0, f32::min) < -0.008);
        let kapak = fark(Yuz { kapak: 1.0, ..Default::default() });
        assert!(kapak.len() > 40 && kapak.iter().all(|(p, _)| (p.y - 1.683).abs() < 0.03 && p.z > 0.04), "{}", kapak.len());
    }
}
