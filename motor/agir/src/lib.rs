//! C++ ile yazılmış ağır hesap katmanının Rust yüzü.
//!
//! Kapsadığı işler: ışın atma (nesne seçme, çarpışma), nesne altındaki boşluğu ölçme, havada duranları bulma.

use std::os::raw::c_int;

#[repr(C)]
struct Ham {
    _gizli: [u8; 0],
}

#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct Vurus {
    pub uzaklik: f32,
    pub ucgen: u32,
    pub nesne: u32,
    pub normal: [f32; 3],
}

#[repr(C)]
#[derive(Clone, Copy, Debug, Default)]
pub struct Havada {
    pub nesne: u32,
    /// altındaki ilk şeye kadar, metre
    pub bosluk: f32,
    /// havada kalan yerin ortası ve boyu
    pub orta: [f32; 3],
    pub boy: [f32; 3],
    /// 1: çevresinde 7 cm içinde başka bir şey var; 0: gerçekten havada
    pub yakin: u8,
    /// 1: nesnenin bütünü değil, bir parçası havada
    pub parca: u8,
}

unsafe extern "C" {
    fn agir_kur(kose: *const f32, nk: usize, indis: *const u32, nu: usize, nesne: *const u32, nn: u32) -> *mut Ham;
    fn agir_birak(a: *mut Ham);
    fn agir_yerlestir(a: *mut Ham, nesne: u32, m: *const f32);
    fn agir_isin(a: *const Ham, bas: *const f32, yon: *const f32, en_uzak: f32, haric: u32) -> Vurus;
    fn agir_zemin(a: *mut Ham, y: *const f32, nx: c_int, nz: c_int, x0: f32, z0: f32, adim: f32);
    fn agir_zemin_y(a: *const Ham, x: f32, z: f32) -> f32;
    fn agir_bosluk(a: *const Ham, nesne: u32) -> f32;
    fn agir_havada(a: *const Ham, cikti: *mut Havada, kap: usize) -> usize;
    fn agir_kutu(a: *const Ham, nesne: u32, alt: *mut f32, ust: *mut f32);
}

/// Dünyanın üçgenleri. İçindeki veri C++ tarafındadır, `Drop` ile bırakılır.
pub struct Agir {
    h: *mut Ham,
    nesne_sayisi: u32,
}

// SAFETY: C++ nesnesi yalnız bu tutamakla değişir; okuyan işlevler paylaşılan durum tutmaz.
unsafe impl Send for Agir {}
unsafe impl Sync for Agir {}

impl Agir {
    /// `kose`: konumlar; `indis`: üçgen başına üç köşe; `nesne`: üçgen başına nesne numarası.
    pub fn yeni(kose: &[[f32; 3]], indis: &[u32], nesne: &[u32], nesne_sayisi: u32) -> Self {
        assert_eq!(indis.len(), nesne.len() * 3, "üçgen başına üç indis gerekir");
        assert!(indis.iter().all(|&i| (i as usize) < kose.len()), "indis köşe dışına taşıyor");
        assert!(nesne.iter().all(|&n| n < nesne_sayisi), "nesne numarası taşıyor");
        // SAFETY: boylar yukarıda denetlendi; C++ tarafı veriyi kopyalar.
        let h = unsafe { agir_kur(kose.as_ptr().cast(), kose.len(), indis.as_ptr(), nesne.len(), nesne.as_ptr(), nesne_sayisi) };
        Self { h, nesne_sayisi }
    }
    pub fn zemin(&mut self, y: &[f32], nx: usize, nz: usize, x0: f32, z0: f32, adim: f32) {
        assert_eq!(y.len(), nx * nz);
        unsafe { agir_zemin(self.h, y.as_ptr(), nx as c_int, nz as c_int, x0, z0, adim) }
    }
    pub fn zemin_y(&self, x: f32, z: f32) -> f32 {
        unsafe { agir_zemin_y(self.h, x, z) }
    }
    pub fn isin(&self, bas: [f32; 3], yon: [f32; 3], en_uzak: f32) -> Option<Vurus> {
        let v = unsafe { agir_isin(self.h, bas.as_ptr(), yon.as_ptr(), en_uzak, u32::MAX) };
        (v.uzaklik >= 0.0).then_some(v)
    }
    /// Nesneyi asıl yerine göre taşır. `m`: satır satır 3x4 dönüşüm; öncekinin üstüne eklenmez, yerine geçer.
    pub fn yerlestir(&mut self, nesne: u32, m: [f32; 12]) {
        if nesne < self.nesne_sayisi {
            unsafe { agir_yerlestir(self.h, nesne, m.as_ptr()) }
        }
    }
    /// Asıl yerinden `d` kadar kaydırır.
    pub fn kaydir(&mut self, nesne: u32, d: [f32; 3]) {
        self.yerlestir(nesne, [1.0, 0.0, 0.0, d[0], 0.0, 1.0, 0.0, d[1], 0.0, 0.0, 1.0, d[2]]);
    }
    pub fn bosluk(&self, nesne: u32) -> f32 {
        unsafe { agir_bosluk(self.h, nesne) }
    }
    pub fn kutu(&self, nesne: u32) -> ([f32; 3], [f32; 3]) {
        let (mut a, mut b) = ([0.0; 3], [0.0; 3]);
        if nesne < self.nesne_sayisi {
            unsafe { agir_kutu(self.h, nesne, a.as_mut_ptr(), b.as_mut_ptr()) }
        }
        (a, b)
    }
    /// Yere kadar inen bir zincire değmeyen nesneler; gerçekten havada olanlar önde.
    pub fn havada(&self) -> Vec<Havada> {
        let mut l = vec![Havada::default(); self.nesne_sayisi as usize];
        let n = unsafe { agir_havada(self.h, l.as_mut_ptr(), l.len()) };
        l.truncate(n);
        l
    }
}

impl Drop for Agir {
    fn drop(&mut self) {
        unsafe { agir_birak(self.h) }
    }
}

#[cfg(test)]
mod sinama {
    use super::*;

    /// 8 köşeli kutu ekler
    fn kutu(k: &mut Vec<[f32; 3]>, ix: &mut Vec<u32>, no: &mut Vec<u32>, n: u32, a: [f32; 3], b: [f32; 3]) {
        let t = k.len() as u32;
        for i in 0..8 {
            k.push([if i & 1 == 0 { a[0] } else { b[0] }, if i & 2 == 0 { a[1] } else { b[1] }, if i & 4 == 0 { a[2] } else { b[2] }]);
        }
        for q in [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]] {
            ix.extend([t + q[0], t + q[1], t + q[2], t + q[0], t + q[2], t + q[3]]);
            no.extend([n, n]);
        }
    }
    fn dunya() -> Agir {
        let (mut k, mut ix, mut no) = (vec![], vec![], vec![]);
        kutu(&mut k, &mut ix, &mut no, 0, [-2.0, 0.0, -2.0], [2.0, 0.8, 2.0]); // masa: yerde
        kutu(&mut k, &mut ix, &mut no, 1, [-0.2, 0.8, -0.2], [0.2, 1.1, 0.2]); // masanın üstünde duran kutu
        kutu(&mut k, &mut ix, &mut no, 2, [1.0, 1.05, 1.0], [1.3, 1.35, 1.3]); // masanın 25 cm üstünde, havada
        kutu(&mut k, &mut ix, &mut no, 3, [5.0, 3.0, 5.0], [5.5, 3.5, 5.5]); // boşlukta, 3 m
        let mut a = Agir::yeni(&k, &ix, &no, 4);
        a.zemin(&[0.0; 16], 4, 4, -10.0, -10.0, 8.0);
        a
    }

    #[test]
    fn yalniz_havada_olanlar_bulunur() {
        let l = dunya().havada();
        let mut n: Vec<u32> = l.iter().map(|h| h.nesne).collect();
        n.sort();
        assert_eq!(n, [2, 3]);
        assert!(l.iter().all(|h| h.yakin == 0));
    }
    #[test]
    fn bosluk_santimine_kadar_olculur() {
        let a = dunya();
        assert!((a.bosluk(2) - 0.25).abs() < 0.002, "{}", a.bosluk(2));
        assert!((a.bosluk(3) - 3.0).abs() < 0.002, "{}", a.bosluk(3));
        assert!(a.bosluk(1) < 0.002);
    }
    #[test]
    fn indirilen_nesne_artik_havada_degil() {
        let mut a = dunya();
        let b = a.bosluk(2);
        a.kaydir(2, [0.0, -b, 0.0]);
        assert_eq!(a.havada().iter().map(|h| h.nesne).collect::<Vec<_>>(), [3]);
    }
    #[test]
    fn nesnenin_havada_kalan_parcasi_da_bulunur() {
        let (mut k, mut ix, mut no) = (vec![], vec![], vec![]);
        kutu(&mut k, &mut ix, &mut no, 0, [-0.3, 0.0, -0.3], [0.3, 1.8, 0.3]); // kapı ayağı
        kutu(&mut k, &mut ix, &mut no, 0, [-0.2, 1.94, -0.2], [0.2, 2.3, 0.2]); // aynı nesnenin başlığı, 14 cm yukarıda
        let mut a = Agir::yeni(&k, &ix, &no, 1);
        a.zemin(&[0.0; 4], 2, 2, -5.0, -5.0, 10.0);
        let l = a.havada();
        assert_eq!(l.len(), 1);
        assert_eq!((l[0].nesne, l[0].parca), (0, 1));
        assert!((l[0].bosluk - 0.14).abs() < 0.002, "{}", l[0].bosluk);
        assert!((l[0].orta[1] - 2.12).abs() < 0.01);
    }
    #[test]
    fn birbirine_degen_havadaki_parcalar_tek_kayit_olur() {
        let (mut k, mut ix, mut no) = (vec![], vec![], vec![]);
        kutu(&mut k, &mut ix, &mut no, 0, [0.0, 1.05, 0.0], [0.4, 1.5, 0.4]);
        kutu(&mut k, &mut ix, &mut no, 1, [0.0, 1.0, 0.0], [0.4, 1.05, 0.4]); // ince tabla: üsttekinin altı da ölçüye girer
        let mut a = Agir::yeni(&k, &ix, &no, 2);
        a.zemin(&[0.0; 4], 2, 2, -5.0, -5.0, 10.0);
        let l = a.havada();
        assert_eq!(l.len(), 1);
        assert!((l[0].bosluk - 1.0).abs() < 0.002, "{}", l[0].bosluk);
        assert!((l[0].boy[1] - 0.5).abs() < 1e-3);
    }
    #[test]
    fn dondurulen_nesne_yeni_yerinde_vurulur_ve_geri_doner() {
        let mut a = dunya();
        // 3 numaralı kutu: (5.25, _, 5.25) çevresinde 2 kat büyür
        let (s, m) = (2.0, 5.25);
        a.yerlestir(3, [s, 0.0, 0.0, m - s * m, 0.0, s, 0.0, 0.0, 0.0, 0.0, s, m - s * m]);
        let (alt, ust) = a.kutu(3);
        assert!((alt[0] - 4.75).abs() < 1e-4 && (ust[1] - 7.0).abs() < 1e-4);
        assert_eq!(a.isin([4.8, 9.0, 5.25], [0.0, -1.0, 0.0], 50.0).unwrap().nesne, 3);
        a.kaydir(3, [0.0; 3]);
        assert!(a.isin([4.8, 9.0, 5.25], [0.0, -1.0, 0.0], 50.0).is_none());
    }
    #[test]
    fn isin_en_yakin_nesneye_deger() {
        let a = dunya();
        let v = a.isin([0.0, 5.0, 0.0], [0.0, -1.0, 0.0], 100.0).unwrap();
        assert_eq!(v.nesne, 1);
        assert!((v.uzaklik - 3.9).abs() < 1e-3);
        assert!(v.normal[1] > 0.99);
        assert!(a.isin([0.0, 5.0, 0.0], [0.0, 1.0, 0.0], 100.0).is_none());
    }
}
