//! Zaman çizelgesinin bir anı: kim nerede, hangi duruşta; fener nereyi aydınlatıyor, hava nasıl.
//! Aynı an hep aynı sonucu verir: ileri geri sarılsa da, kareler ayrı ayrı çekilse de adımlar kaymaz.

use crate::{
    cizim::{Ayar, Fener},
    kamera::Kamera,
    kisi::{Durus, KisiAn, Poz, Yuz},
    zaman::{Cizelge, FENER, HAVA, KisiSahne},
};
use glam::Vec3;

/// Çizelgenin bir anı
pub struct An {
    pub kisi: Vec<KisiAn>,
    pub fener: Option<Fener>,
    pub ayar: Ayar,
}

/// `kamera`: o anki kamera; yeri verilmeyen fener onun elindedir
pub fn an(c: &Cizelge, t: f32, mut ayar: Ayar, kamera: &Kamera, zemin: &dyn Fn(f32, f32) -> f32) -> An {
    for (ad, y) in [("aydinlik", &mut ayar.aydinlik), ("yagmur", &mut ayar.yagmur), ("sis", &mut ayar.sis), ("huzme", &mut ayar.huzme), ("simsek", &mut ayar.simsek), ("pozlama", &mut ayar.pozlama), ("lamba", &mut ayar.lamba)] {
        if let Some(v) = c.deger(HAVA, ad, t) { *y = v.max(0.0); }
    }
    let fener = (c.iz.contains_key(FENER) || c.taban.contains_key(FENER)).then(|| {
        let al = |a: &str| c.deger(FENER, a, t);
        let guc = al("guc").unwrap_or(1.0).max(0.0);
        match (al("x"), al("y"), al("z")) {
            (Some(x), Some(y), Some(z)) => Fener { yer: Vec3::new(x, y, z), yon: Kamera { yon: al("yon").unwrap_or(0.0), egim: al("egim").unwrap_or(0.0), ..*kamera }.ileri(), guc, elde: false },
            _ => Fener { guc, ..Fener::elde(kamera) },
        }
    });
    if fener.is_some() { ayar.fener = true; }
    An { kisi: c.kisi.iter().map(|k| kisi_an(c, k, t, zemin)).collect(), fener, ayar }
}

/// Adımların hesaplandığı aralık (saniye)
const ADIM: f32 = 1.0 / 60.0;
/// Bir pozdan ötekine geçiş süresi
const GECIS: f32 = 0.24;

/// Kişinin `t` anındaki hâli. Adım evresi, gövdenin dönüşü ve yere inişi baştan `t`ye kadar biriktirilir
pub fn kisi_an(c: &Cizelge, k: &KisiSahne, t: f32, zemin: &dyn Fn(f32, f32) -> f32) -> KisiAn {
    let h = k.hedef();
    let al = |a: &str, t: f32| c.deger(&h, a, t);
    let yer = |t: f32| (al("x", t).unwrap_or(0.0), al("z", t).unwrap_or(0.0));
    let hiz = |t: f32| { let (a, b) = (yer(t - ADIM / 2.0), yer(t + ADIM / 2.0)); ((b.0 - a.0) / ADIM, (b.1 - a.1) / ADIM) };
    let yone = |(x, z): (f32, f32)| (-x).atan2(-z).to_degrees();
    let buyuk = |(x, z): (f32, f32)| x.hypot(z);
    // başlangıçta verilen yöne, verilmediyse ilk gideceği yöne bakar
    let mut yon = al("yon", 0.0).unwrap_or_else(|| (0..=(c.sure * 10.0) as u32).map(|i| hiz(i as f32 * 0.1)).find(|v| buyuk(*v) > 0.05).map_or(0.0, yone));
    let sira = |t: f32| k.poz.iter().rposition(|p| p.t <= t + 1e-4).unwrap_or(0);
    let dort = |t: f32| k.poz.get(sira(t)).is_some_and(|p| p.ad == "dort") as u32 as f32;
    let (mut evre, mut emek, mut an) = (0.0, dort(0.0), 0.0f32);
    while an < t - 1e-6 {
        let dt = ADIM.min(t - an);
        let h = hiz(an + dt / 2.0);
        let v = buyuk(h);
        emek += (dort(an + dt / 2.0) - emek) * (1.0 - (-dt * 6.0).exp());
        if v > 0.05 { yon += ((yone(h) - yon + 180.0).rem_euclid(360.0) - 180.0) * (1.0 - (-dt * 9.0).exp()); }
        evre += v * dt / if v > 3.0 { if emek > 0.5 { 0.92 } else { 0.78 } } else { 0.52 } * std::f32::consts::PI;
        an += dt;
    }
    let v = buyuk(hiz(t));
    // herkes aynı anda titremesin, göz kırpmasın
    let faz = k.ad.bytes().fold(0u32, |a, b| a.wrapping_mul(31).wrapping_add(b as u32)) % 1000;
    let zaman = t + faz as f32 * 0.037;
    let durus = |i: usize| {
        let (poz, bas) = match k.poz.get(i) {
            Some(p) => (if p.ad == "dort" { Poz::Kos } else { Poz::coz(&p.ad).unwrap_or_default() }, if i == 0 { p.t.min(0.0) - 1.0 } else { p.t }),
            None => (if v < 0.12 { Poz::Dur } else if v < 2.4 { Poz::Yuru } else { Poz::Kos }, -1.0),
        };
        Durus { poz, evre, hiz: v, emek, kamas: al("kamas", t).unwrap_or(0.0), bozul: al("bozul", t).unwrap_or(0.0), sure: t - bas, zaman }
    };
    let i = sira(t);
    let gec = k.poz.get(i).filter(|_| i > 0).map(|p| (t - p.t) / GECIS).filter(|u| *u < 1.0);
    let (x, z) = yer(t);
    let kirp = (zaman / 3.4).fract() * 3.4;
    KisiAn {
        durus: durus(i),
        once: gec.map(|u| (durus(i - 1), 1.0 - u * u * (3.0 - 2.0 * u))),
        yuz: Yuz { agiz: al("agiz", t).unwrap_or(0.0).clamp(0.0, 1.0), kapak: if kirp < 0.17 { (kirp / 0.17 * std::f32::consts::PI).sin() } else { 0.0 }, ..Default::default() },
        parilti: al("goz", t).unwrap_or(0.0).clamp(0.0, 1.0),
        ..KisiAn::yeni(k.kim(), Vec3::new(x, al("y", t).unwrap_or_else(|| zemin(x, z)), z), c.iz_degeri(&h, "yon", t).unwrap_or((yon + 180.0).rem_euclid(360.0) - 180.0))
    }
}

#[cfg(test)]
mod sinama {
    use super::*;
    use crate::zaman::{Gecis, PozKare};

    fn sahne(iz: &[(&str, &str, &[(f32, f32)])], poz: &[(f32, &str)]) -> Cizelge {
        let mut c = Cizelge { sure: 6.0, ..Default::default() };
        for (h, a, k) in iz { for (t, v) in *k { c.koy(h, a, *t, *v); } for q in &mut c.iz.get_mut(*h).unwrap().get_mut(*a).unwrap().0 { q.g = Gecis::Duz; } }
        c.kisi.push(KisiSahne { ad: "bertug".into(), poz: poz.iter().map(|(t, a)| PozKare { t: *t, ad: a.to_string() }).collect() });
        c
    }
    const DUZ: fn(f32, f32) -> f32 = |x, _| x * 0.1;
    fn bak(c: &Cizelge, t: f32) -> KisiAn { kisi_an(c, &c.kisi[0], t, &DUZ) }

    #[test]
    fn yol_alan_kisi_adimini_yoluna_gore_atar_ve_gittigi_yere_bakar() {
        let c = sahne(&[("kisi/bertug", "x", &[(0.0, 0.0), (2.0, 10.0)]), ("kisi/bertug", "z", &[(0.0, 4.0)])], &[(0.0, "kos")]);
        let k = bak(&c, 1.0);
        assert!((k.yer - Vec3::new(5.0, 0.5, 4.0)).length() < 1e-3, "{}", k.yer);
        assert!((k.durus.hiz - 5.0).abs() < 0.05, "{}", k.durus.hiz);
        assert!((k.durus.evre - 5.0 / 0.78 * std::f32::consts::PI).abs() < 0.1, "{}", k.durus.evre);
        assert!((k.yon + 90.0).abs() < 1.0, "{}", k.yon); // doğuya
        assert_eq!(bak(&c, 1.0).durus.evre, k.durus.evre);
    }
    #[test]
    fn durunca_son_yonunde_kalir_yon_izi_varsa_ona_uyar() {
        let mut c = sahne(&[("kisi/bertug", "x", &[(0.0, 0.0), (1.0, 4.0)])], &[]);
        assert!((bak(&c, 4.0).yon + 90.0).abs() < 1.0);
        assert_eq!((bak(&c, 0.5).durus.poz, bak(&c, 4.0).durus.poz), (Poz::Kos, Poz::Dur)); // poz verilmemiş: hızından
        c.koy("kisi/bertug", "yon", 0.0, 30.0);
        assert!((bak(&c, 0.5).yon - 30.0).abs() < 1e-3);
        c.koy("kisi/bertug", "y", 0.0, 22.9);
        assert_eq!(bak(&c, 0.5).yer.y, 22.9);
    }
    /// Sahneye konurken verilen yön başlangıçtır; yürümeye başlayınca gittiği yere döner
    #[test]
    fn sabit_yon_yuruyunce_degisir() {
        let mut c = sahne(&[("kisi/bertug", "x", &[(0.0, 0.0), (1.0, 0.0), (3.0, 4.0)])], &[]);
        c.degistir("kisi/bertug", "yon", 0.0, 140.0);
        c.degistir("kisi/bertug", "z", 0.0, 7.0);
        assert!((bak(&c, 0.9).yon - 140.0).abs() < 1e-3 && bak(&c, 0.9).yer.z == 7.0);
        assert!((((bak(&c, 2.5).yon + 90.0) + 180.0).rem_euclid(360.0) - 180.0).abs() < 2.0, "{}", bak(&c, 2.5).yon);
        c.taban.clear();
        c.degistir("fener", "guc", 0.0, 0.3);
        assert_eq!(an(&c, 1.0, Ayar::gece(), &Kamera::default(), &DUZ).fener.unwrap().guc, 0.3);
    }
    #[test]
    fn pozlar_sirayla_gelir_ve_yumusak_gecer() {
        let c = sahne(&[("kisi/bertug", "x", &[(0.0, 1.0)])], &[(0.0, "dur"), (2.0, "bak"), (3.0, "dort")]);
        let (a, b, d) = (bak(&c, 1.9), bak(&c, 2.05), bak(&c, 2.9));
        assert_eq!((a.durus.poz, b.durus.poz), (Poz::Dur, Poz::Bak));
        assert!((b.durus.sure - 0.05).abs() < 1e-4 && (d.durus.sure - 0.9).abs() < 1e-4);
        let (o, w) = b.once.expect("geçiş sürerken önceki poz da bilinir");
        assert!(o.poz == Poz::Dur && w > 0.0 && w < 1.0 && d.once.is_none());
        assert!(bak(&c, 3.1).durus.emek < 0.7 && bak(&c, 4.5).durus.emek > 0.98 && a.durus.emek == 0.0);
    }
    /// Dörtlüler yanıp söner, sahnenin ortasında elektrik kesilir
    #[test]
    fn lambalarin_gucu_zamana_baglanir() {
        let c = sahne(&[("hava", "lamba", &[(0.0, 1.0), (1.0, 0.0)])], &[]);
        let al = |t| an(&c, t, Ayar::gece(), &Kamera::default(), &DUZ).ayar.lamba;
        assert_eq!((al(0.0), al(1.0)), (1.0, 0.0));
        assert_eq!(an(&sahne(&[], &[]), 1.0, Ayar::gece(), &Kamera::default(), &DUZ).ayar.lamba, 1.0, "izi yoksa yanar");
    }
    #[test]
    fn hava_ve_fener_izleri_ayarlarin_yerine_gecer() {
        let mut c = sahne(&[("hava", "yagmur", &[(0.0, 0.0), (2.0, 1.0)]), ("fener", "x", &[(0.0, 3.0)]), ("fener", "y", &[(0.0, 1.5)]), ("fener", "z", &[(0.0, 0.0)]), ("fener", "yon", &[(0.0, 90.0)]), ("fener", "guc", &[(0.0, 0.4)])], &[]);
        let a = an(&c, 1.0, Ayar::gece(), &Kamera::default(), &DUZ);
        let f = a.fener.unwrap();
        assert!((a.ayar.yagmur - 0.5).abs() < 1e-4 && a.ayar.sis == Ayar::gece().sis);
        assert!((f.yer - Vec3::new(3.0, 1.5, 0.0)).length() < 1e-4 && (f.yon - Vec3::NEG_X).length() < 1e-4 && f.guc == 0.4);
        // yalnız gücü verilen fener kameranın elinde kalır
        c.iz.get_mut("fener").unwrap().remove("x");
        let f = an(&c, 1.0, Ayar::gece(), &Kamera::default(), &DUZ).fener.unwrap();
        assert!(f.elde && f.guc == 0.4 && f.yon == Kamera::default().ileri());
        c.iz.remove("fener");
        assert!(an(&c, 1.0, Ayar::gece(), &Kamera::default(), &DUZ).fener.is_none());
    }
    #[test]
    fn eski_sahne_dosyasi_da_okunur() {
        let c: Cizelge = serde_json::from_str(r#"{"ad":"a","sure":3,"iz":{}}"#).unwrap();
        assert!(c.kisi.is_empty() && !serde_json::to_string(&c).unwrap().contains("kisi"));
        let c: Cizelge = serde_json::from_str(r#"{"ad":"a","sure":3,"iz":{},"kisi":[{"ad":"bertug-2","poz":[{"t":0,"ad":"kos"}]}]}"#).unwrap();
        assert_eq!((c.kisi[0].kim(), c.kisi[0].hedef().as_str()), ("bertug", "kisi/bertug-2"));
    }
}
