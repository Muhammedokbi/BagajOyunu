//! Modellerdeki kısa adların okunaklı karşılıkları.

const ADLAR: &[(&str, &str)] = &[
    ("tas_blok", "Taş blok"), ("tas_yuz", "Taş yüz"), ("tas_duvar", "Taş duvar"), ("tahta_duvar", "Tahta duvar"), ("tugla_duvar", "Tuğla duvar"), ("kutuk_duvar", "Kütük duvar"),
    ("kiris", "Kiriş"), ("arada", "Kiriş"), ("dikme", "Dikme"), ("torna", "Yuvarlak parça"), ("cubuk", "Çubuk"), ("hortum", "Boru"), ("civi", "Çivi"), ("kok", "Kök"), ("yuzey", "Yüzey"), ("doseme", "Döşeme"), ("parca", "Parça"),
    ("sise", "Şişe"), ("caput", "Çaput"), ("izolator", "İzolatör"), ("kurek", "Kürek"), ("yigin", "Tomruk yığını"), ("alinlik", "Alınlık"), ("tumsek", "Tümsek"), ("kasnak8", "Kasnak"), ("kapi", "Kapı"), ("cark", "Çark"), ("egik", "Eğik parça"),
    ("cekmece", "Çekmece"), ("govde", "Gövde"), ("parmaklik", "Parmaklık"), ("halat_kangal", "Halat kangalı"), ("tufek", "Tüfek"), ("dedektor", "Dedektör"), ("bicki", "Bıçkı"), ("kapi_dogu", "Doğu kapısı"), ("kapi_kg", "Güney kapısı"),
    ("surgu_dogu", "Doğu sürgüsü"), ("surgu_kg", "Güney sürgüsü"), ("ocak_kapak", "Ocak kapağı"), ("koruk", "Körük"), ("mazot", "Mazot bidonu"), ("devrik", "Devrilmiş çam"), ("yikik", "Yıkık duvar"), ("sandik", "Sandık"), ("surgu", "Sürgü"),
    ("ust", "Üst taş"), ("disli", "Dişli"), ("ok", "Yön oku"), ("cuval", "Çuval"), ("cadira", "Çadır A"), ("cadirb", "Çadır B"), ("canta", "Çanta"), ("cizme", "Çizme"), ("k0", "Kuzey köprüsü"), ("k1", "Güney köprüsü"), ("fisek", "Fişek"),
    ("ayakkabi", "Ayakkabı"), ("nisan", "Nişan aleti"), ("cati", "Çatı"), ("yagmurluk", "Yağmurluk"), ("cati_kaplama", "Çatı kaplaması"), ("jenerator", "Jeneratör"), ("fici", "Fıçı"), ("gaz_lambasi", "Gaz lambası"), ("tas", "Mezar taşı"),
    ("demirkapi", "Demir kapı"), ("kaburga", "Kemer"), ("sutun", "Sütun"), ("oyma", "Oyma taş"), ("kandil_asma", "Asma kandil"), ("sarkit", "Sarkıt"), ("kafatasi", "Kafatası"), ("taskapi", "Taş kapı"), ("cark_ayak", "Çark ayağı"), ("cikis", "Çıkış"),
    ("cikis_tas", "Çıkış taşı"), ("kuyu_kapak", "Kuyu kapağı"), ("kup", "Küp"), ("kup_kirik", "Kırık küp"), ("k_tas", "Taş"), ("k_ampul", "Ampul"), ("k_pirinc", "Pirinç parça"), ("k_koyu", "Koyu parça"), ("basamaklar -z'ye çıkar", "Basamaklar"), ("ön yüz z=0", "Ön yüz"), ("k_pas", "Paslı demir"),
];

/// `tas_blok` → `Taş blok`, `kepenk2` → `Kepenk 3`
pub fn guzel(ad: &str) -> String {
    let k = ad.trim().to_lowercase();
    let bul = |a: &str| ADLAR.iter().find(|(x, _)| *x == a).map(|(_, y)| y.to_string());
    if let Some(y) = bul(&k) {
        return y;
    }
    let kok = k.trim_end_matches(|c: char| c.is_ascii_digit());
    let sayi = k[kok.len()..].parse::<u32>().ok();
    let y = bul(kok).unwrap_or_else(|| buyut(&kok.replace('_', " ")));
    match sayi {
        Some(n) if !kok.is_empty() => format!("{y} {}", n + 1),
        _ => y,
    }
}

/// İlk harfi Türkçe kurala göre büyütür
pub fn buyut(s: &str) -> String {
    let mut h = s.trim().chars();
    match h.next() {
        None => "Parça".into(),
        Some('i') => format!("İ{}", h.as_str()),
        Some('ı') => format!("I{}", h.as_str()),
        Some(c) => c.to_uppercase().collect::<String>() + h.as_str(),
    }
}

/// Komut satırında yazılacak ad: küçük harf, boşluksuz, Türkçe harfsiz
pub fn sade(s: &str) -> String {
    let mut c = String::new();
    for h in s.chars() {
        let h = match h {
            'ç' | 'Ç' => 'c', 'ğ' | 'Ğ' => 'g', 'ı' | 'I' | 'İ' => 'i', 'ö' | 'Ö' => 'o', 'ş' | 'Ş' => 's', 'ü' | 'Ü' => 'u', 'â' => 'a',
            _ => h.to_ascii_lowercase(),
        };
        if h.is_ascii_alphanumeric() { c.push(h) } else if !c.ends_with('-') && !c.is_empty() { c.push('-') }
    }
    c.trim_end_matches('-').into()
}

#[cfg(test)]
mod sinama {
    use super::*;
    #[test]
    fn adlar_okunakli() {
        assert_eq!(guzel("tas_blok"), "Taş blok");
        assert_eq!(guzel("kepenk2"), "Kepenk 3");
        assert_eq!(guzel("iskele"), "İskele");
        assert_eq!(guzel("açık takım çantası"), "Açık takım çantası");
        assert_eq!(sade("Açık takım çantası"), "acik-takim-cantasi");
        assert_eq!(sade("sac kapı (batı yüzü)"), "sac-kapi-bati-yuzu");
    }
}
