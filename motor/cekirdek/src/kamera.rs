//! Serbest kamera: duvarlardan geçer, yer çekimi bilmez.

use glam::{Mat4, Vec2, Vec3, Vec4Swizzles};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Kamera {
    pub konum: Vec3,
    /// derece; 0: kuzeye (−z) bakar, artınca sola döner
    pub yon: f32,
    /// derece; artı yukarı
    pub egim: f32,
    /// düşey görüş açısı, derece
    pub aci: f32,
}
impl Default for Kamera {
    fn default() -> Self {
        Self { konum: Vec3::new(-81.0, 5.4, 68.0), yon: 42.0, egim: -12.0, aci: 58.0 }
    }
}

pub const YAKIN: f32 = 0.04;

impl Kamera {
    pub fn ileri(&self) -> Vec3 {
        let (y, e) = (self.yon.to_radians(), self.egim.to_radians());
        Vec3::new(-y.sin() * e.cos(), e.sin(), -y.cos() * e.cos())
    }
    pub fn sag(&self) -> Vec3 {
        let y = self.yon.to_radians();
        Vec3::new(y.cos(), 0.0, -y.sin())
    }
    pub fn cevir(&mut self, sag: f32, yukari: f32) {
        self.yon = (self.yon - sag + 180.0).rem_euclid(360.0) - 180.0;
        self.egim = (self.egim + yukari).clamp(-89.0, 89.0);
    }
    pub fn bak(&mut self, hedef: Vec3) {
        let d = hedef - self.konum;
        if d.length_squared() > 1e-8 {
            self.yon = (-d.x).atan2(-d.z).to_degrees();
            self.egim = d.y.atan2(d.with_y(0.0).length()).to_degrees().clamp(-89.0, 89.0);
        }
    }
    pub fn gorus(&self) -> Mat4 {
        Mat4::look_to_rh(self.konum, self.ileri(), Vec3::Y)
    }
    /// Ters derinlik: yakın 1, sonsuz 0
    pub fn izdusum(&self, en_boy: f32) -> Mat4 {
        Mat4::perspective_infinite_reverse_rh(self.aci.to_radians(), en_boy, YAKIN)
    }
    pub fn vp(&self, en_boy: f32) -> Mat4 {
        self.izdusum(en_boy) * self.gorus()
    }
    /// `n`: ekrandaki yer, −1..1 (y yukarı). Kameradan çıkan ışının yönü
    pub fn isin(&self, n: Vec2, en_boy: f32) -> Vec3 {
        let k = (self.aci.to_radians() / 2.0).tan();
        let yukari = self.sag().cross(self.ileri());
        (self.ileri() + self.sag() * n.x * k * en_boy + yukari * n.y * k).normalize()
    }
    /// Dünyadaki noktanın ekrandaki yeri (−1..1); kameranın arkasındaysa yok
    pub fn ekranda(&self, p: Vec3, en_boy: f32) -> Option<Vec2> {
        let q = self.vp(en_boy) * p.extend(1.0);
        (q.w > YAKIN).then(|| q.xy() / q.w)
    }
}

#[cfg(test)]
mod sinama {
    use super::*;
    #[test]
    fn bakilan_nokta_ekranin_ortasinda() {
        let mut k = Kamera { konum: Vec3::new(3.0, 2.0, 5.0), ..Default::default() };
        let p = Vec3::new(-7.0, 0.5, -4.0);
        k.bak(p);
        assert!(k.ekranda(p, 1.6).unwrap().length() < 1e-4);
        assert!(k.ekranda(k.konum - k.ileri(), 1.6).is_none());
    }
    #[test]
    fn isin_ve_izdusum_birbirinin_tersi() {
        let k = Kamera { konum: Vec3::new(1.0, 2.0, 3.0), yon: 130.0, egim: -21.0, aci: 63.0 };
        let n = Vec2::new(0.6, -0.35);
        let p = k.konum + k.isin(n, 1.7) * 9.0;
        assert!((k.ekranda(p, 1.7).unwrap() - n).length() < 1e-4);
    }
}
