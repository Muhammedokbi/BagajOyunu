//! Sahnedekiler: kişiler, ayrı duran fener, hava. Sahne dosyaları ve sahneyi videoya çekme de burada.

use super::*;
use bagaj_cekirdek::{
    cizim::Fener,
    kisi::{KISILER, KisiAn},
    oyna::{self, An},
    zaman::{FENER, FENER_IZ, HAVA, HAVA_IZ, KISI_IZ, KisiSahne},
};

/// Pozlar ve ekrandaki adları
const POZLAR: [(&str, &str); 11] = [("dur", "Durur"), ("bak", "Başını eğip bakar"), ("yuru", "Yürür"), ("kos", "Koşar"), ("dort", "Dört ayak üstünde"), ("cok", "Yere çöker"), ("kokla", "Yeri koklar"), ("yan", "Işıktan yanar"), ("uzan", "Uzanıp yakalar"), ("vurul", "Vurulur"), ("at", "Taş atar")];
const KENDILIGINDEN: &str = "Hızına göre";
pub(super) fn poz_adi(p: &str) -> &str { POZLAR.iter().find(|q| q.0 == p).map_or(p, |q| q.1) }

/// Kişinin ekrandaki adı: Bertuğ, ikincisi Bertuğ 2
pub(super) fn kisi_adi(k: &KisiSahne) -> String {
    let ad = KISILER.iter().find(|q| q.0 == k.kim()).map_or(k.kim(), |q| q.1);
    k.ad.strip_prefix(k.kim()).and_then(|s| s.strip_prefix('-')).map_or(ad.to_string(), |n| format!("{ad} {n}"))
}
/// Işının kutuya girdiği uzaklık
pub(super) fn kutuya(g: Vec3, v: Vec3, a: Vec3, b: Vec3) -> Option<f32> {
    let (p, q) = ((a - g) / v, (b - g) / v);
    let (gir, cik) = (p.min(q).max_element().max(0.0), p.max(q).min_element());
    (gir <= cik).then_some(gir)
}

/// Süren video çekimi: kaç kare bitti, bitince dosyası
pub(super) enum FilmHaber { Kare(String), Bitti(Result<PathBuf, String>) }

impl Duzenleyici {
    pub(super) fn an(&self) -> An { oyna::an(&self.z.c, self.z.t, self.ayar, &self.k, &|x, z| self.s.zemin.y(x, z)) }
    fn kisi_an(&self, i: usize) -> KisiAn { oyna::kisi_an(&self.z.c, &self.z.c.kisi[i], self.z.t, &|x, z| self.s.zemin.y(x, z)) }

    /// Kişi, fener ya da hava izinin o anki değeri
    pub(super) fn sahne_degeri(&self, hedef: &str, ayar: &str) -> Option<f32> {
        if let Some(i) = self.z.c.kisi.iter().position(|k| k.hedef() == hedef) {
            let k = self.kisi_an(i);
            return Some(match ayar { "x" => k.yer.x, "y" => k.yer.y, "z" => k.yer.z, "yon" => k.yon, "goz" => k.parilti, "agiz" => k.yuz.agiz, "kamas" => k.durus.kamas, _ => k.durus.bozul });
        }
        let a = self.an();
        match hedef {
            HAVA => Some(match ayar { "aydinlik" => a.ayar.aydinlik, "yagmur" => a.ayar.yagmur, "sis" => a.ayar.sis, "huzme" => a.ayar.huzme, "simsek" => a.ayar.simsek, "lamba" => a.ayar.lamba, _ => a.ayar.pozlama }),
            FENER => { let f = a.fener.unwrap_or(Fener::elde(&self.k)); let (yon, egim) = fener_acisi(&f); Some(match ayar { "x" => f.yer.x, "y" => f.yer.y, "z" => f.yer.z, "yon" => yon, "egim" => egim, _ => f.guc }) }
            _ => None,
        }
    }
    pub(super) fn sahne_izleri(h: &str) -> Option<&'static [(&'static str, &'static str)]> {
        if h.starts_with("kisi/") { Some(&KISI_IZ) } else { match h { FENER => Some(&FENER_IZ), HAVA => Some(&HAVA_IZ), _ => None } }
    }
    pub(super) fn sahne_adi(&self, h: &str) -> Option<String> {
        match h { FENER => Some("Fener".into()), HAVA => Some("Hava ve ışık".into()), _ => self.z.c.kisi.iter().find(|k| k.hedef() == h).map(kisi_adi) }
    }
    fn degis(&mut self, hedef: &str, ayar: &str, v: f32) {
        self.z.c.degistir(hedef, ayar, self.z.t, v);
        (self.z.degisti, self.kirli) = (true, true);
    }

    // ---- kişiler ----
    /// Verilen noktanın altındaki döşeme ya da toprak
    fn basilan(&self, p: Vec3) -> f32 {
        let y = self.s.zemin.y(p.x, p.z);
        let alt = p + Vec3::Y * 0.6;
        self.s.isin(alt, Vec3::NEG_Y, 30.0).map(|(_, u)| alt.y - u).filter(|a| p.y < -20.0 || *a > y).unwrap_or(y)
    }
    /// Kişinin duracağı yer: ekranın ortasına en yakın, basılabilen, çevresi boş ve kameradan görünen nokta
    fn bakilan(&self) -> Vec3 {
        let en_boy = self.son_boy.0.max(1) as f32 / self.son_boy.1.max(1) as f32;
        let g = self.k.konum;
        for (x, y) in [(0.0, 0.0), (0.0, -0.18), (0.16, -0.1), (-0.16, -0.1), (0.0, -0.36), (0.3, -0.22), (-0.3, -0.22), (0.16, -0.5), (-0.16, -0.5), (0.42, -0.4), (-0.42, -0.4), (0.0, -0.66), (0.3, -0.7), (-0.3, -0.7), (0.5, -0.1), (-0.5, -0.1)] {
            let v = self.k.isin(Vec2::new(x, y), en_boy);
            let Some(u) = self.vur_uzak(v).filter(|u| *u < 45.0) else { continue };
            let p = g + v * u;
            let q = p.with_y(self.basilan(p));
            if (q.y - p.y).abs() > 0.12 { continue; } // duvara çarptı
            // çatıya konmaz
            let cati = |n: u32| self.s.nesne[n as usize].malzeme.iter().any(|m| ["sac", "hartama", "kiremit", "kubbe", "kursun"].contains(&self.s.malzeme[*m as usize].ad.trim_start_matches("k_")));
            if q.y - self.s.zemin.y(q.x, q.z) > 0.1 && self.s.isin(q + Vec3::Y * 0.5, Vec3::NEG_Y, 0.8).is_some_and(|(n, _)| cati(n)) { continue; }
            let gogus = q + Vec3::Y * 1.2;
            let d = gogus - g;
            if self.vur_uzak(d.normalize_or(Vec3::Z)).is_some_and(|m| m < d.length() - 0.4) { continue; }
            let dar = (0..8).any(|i| { let a = i as f32 * std::f32::consts::FRAC_PI_4; [0.5, 1.4].iter().any(|h| self.s.isin(q + Vec3::Y * *h, Vec3::new(a.sin(), 0.0, a.cos()), 0.4).is_some()) });
            if !dar { return q; }
        }
        let p = g + self.k.ileri().with_y(0.0).normalize_or(Vec3::Z) * 5.0;
        p.with_y(self.basilan(p))
    }
    fn kisiyi_koy(&mut self, i: usize, p: Vec3) {
        let h = self.z.c.kisi[i].hedef();
        self.degis(&h, "x", p.x);
        self.degis(&h, "z", p.z);
        // toprağın üstündeyse yüksekliği zeminden gelir: yürürken yokuşu çıkar
        if (p.y - self.s.zemin.y(p.x, p.z)).abs() > 0.08 || self.z.c.deger(&h, "y", 0.0).is_some() { self.degis(&h, "y", p.y); }
    }
    fn kisi_ekle(&mut self, c: &egui::Context, kim: &str) {
        let (p, i) = (self.bakilan(), self.z.c.kisi_ekle(kim));
        self.kisiyi_koy(i, p);
        let h = self.z.c.kisi[i].hedef();
        self.degis(&h, "yon", ((self.k.yon + 180.0 + 180.0).rem_euclid(360.0) - 180.0).round());
        self.acik.insert("kisiler".into());
        self.sec = Secim::Kisi(i);
        self.kisi_sec = false;
        if !self.panel[1] { self.panel_degis(1); }
        let ad = kisi_adi(&self.z.c.kisi[i]);
        self.soyle(c, format!("{ad} sahnede. Okundan tutup taşı, pozunu sağdan seç"), true);
    }
    pub(super) fn kisi_sil(&mut self, i: usize) {
        self.z.c.kisi_sil(i);
        (self.sec, self.z.sec, self.z.degisti, self.kirli) = (Secim::Yok, None, true, true);
    }
    /// Kişinin belinden tutulur
    pub(super) fn kisi_ortasi(&self, i: usize) -> Vec3 { self.kisi_an(i).yer + Vec3::Y * 0.95 }
    /// Okla ya da turkuaz kareyle çekilen kişi. `eksen`: 1 yalnız yükseklik
    pub(super) fn kisi_cek(&mut self, i: usize, ilk: Vec3, d: Vec3, eksen: usize) {
        let (h, p) = (self.z.c.kisi[i].hedef(), ilk - Vec3::Y * 0.95 + d);
        if eksen == 1 { self.degis(&h, "y", p.y); return; }
        self.degis(&h, "x", p.x);
        self.degis(&h, "z", p.z);
    }
    pub(super) fn kisi_bak(&mut self, i: usize) {
        let k = self.kisi_an(i);
        let on = Kamera { yon: k.yon, egim: 0.0, ..self.k }.ileri();
        self.k.konum = k.yer + on * 2.9 + self.k.sag().with_y(0.0) * 0.4 + Vec3::Y * 1.45;
        self.k.bak(k.yer + Vec3::Y * 1.15);
        self.kirli = true;
    }
    pub(super) fn kisi_ayar(&mut self, ui: &mut Ui, i: usize) {
        if i >= self.z.c.kisi.len() { self.sec = Secim::Yok; return; }
        let c = ui.ctx().clone();
        let (h, k) = (self.z.c.kisi[i].hedef(), self.kisi_an(i));
        let mut p = k.yer;
        for (e, ad) in ["konum x", "konum y", "konum z"].iter().enumerate() { let a = ["x", "y", "z"][e]; if self.iz_satiri(ui, &h, a, ad, &mut p[e], 0.01, " m", None) { self.degis(&h, a, p[e]); } }
        let mut yon = k.yon;
        if self.iz_satiri(ui, &h, "yon", "yön", &mut yon, 0.5, "°", None) { self.degis(&h, "yon", yon); }
        self.poz_satiri(ui, i);
        for (a, ad, mut v) in [("goz", "göz ışığı", k.parilti), ("agiz", "ağız", k.yuz.agiz), ("kamas", "kamaşma", k.durus.kamas), ("bozul", "uzama", k.durus.bozul)] { if self.iz_satiri(ui, &h, a, ad, &mut v, 0.004, "", Some((0.0, 1.0))) { self.degis(&h, a, v.clamp(0.0, 1.0)); } }
        ayrac(ui);
        bilgi(ui, "hızı", &format!("{:.1} m/sn", k.durus.hiz), YAZI);
        if self.z.c.izli(&h, "yon") { bilgi(ui, "yönü", "karelerden geliyor", SOLUK); }
        ui.add_space(8.0);
        egui::Frame::new().inner_margin(egui::Margin::symmetric(KENAR as i8, 0)).show(ui, |ui| ui.horizontal_wrapped(|ui| {
            ui.spacing_mut().item_spacing = vec2(6.0, 6.0);
            if ui.button("Buraya getir").on_hover_text("Kameranın baktığı yere gelir").clicked() { let p = self.bakilan(); self.kisiyi_koy(i, p); }
            if ui.button("Yakından bak").on_hover_text("F").clicked() { self.kisi_bak(i); }
            if self.z.c.izli(&h, "yon") && ui.button("Gittiği yere baksın").on_hover_text("Yön kareleri silinir").clicked() { if let Some(z) = self.z.c.iz.get_mut(&h) { z.remove("yon"); } self.z.c.temizle(); (self.z.degisti, self.kirli) = (true, true); }
            if ui.button("Bu ana kare koy").on_hover_text("K").clicked() { self.kareleri_koy(&c); }
            if ui.button("Sahneden al").on_hover_text("Delete").clicked() { self.kisi_sil(i); }
        }));
        ui.add_space(6.0);
        egui::Frame::new().inner_margin(egui::Margin::symmetric(KENAR as i8, 0)).show(ui, |ui| ui.add(egui::Label::new(egui::RichText::new("Yürütmek için: K'ye bas, zamanı ilerlet, kişiyi gideceği yere çek. Yürür mü koşar mı, hızından anlaşılır.").color(SOLUK)).wrap()));
    }
    fn poz_satiri(&mut self, ui: &mut Ui, i: usize) {
        let t = self.z.t;
        let l = self.z.c.kisi[i].poz.clone();
        let burada = l.iter().position(|p| (p.t - t).abs() < AYNI);
        let simdi = l.iter().rev().find(|p| p.t <= t + AYNI).or(l.first()).map(|p| p.ad.clone());
        let (r, _) = ui.allocate_exact_size(vec2(ui.available_width(), OZ_BOY), Sense::hover());
        let o = r.left_center() + vec2(KENAR + 12.0, 0.0);
        let d = ui.interact(Rect::from_center_size(o, vec2(13.0, 20.0)), ui.scope_id().with(("poz", i)), Sense::click()).on_hover_text(if burada.is_some() { "Bu andaki pozu sil" } else { "Bu andan sonra yeni poz" });
        elmas(ui.painter(), o, 4.2, if d.hovered() { YAZI } else if l.is_empty() { KISIK } else { SARI }, burada.is_some());
        if d.clicked() {
            match burada { Some(j) => { self.z.c.kisi[i].poz.remove(j); } None => self.z.c.poz_koy(i, t, simdi.as_deref().unwrap_or("dur")) }
            (self.z.degisti, self.kirli) = (true, true);
        }
        kisa_yazi(ui.painter(), r.left_center() + vec2(KENAR + 32.0, 0.0), Align2::LEFT_CENTER, "poz", 14.0, SOLUK, 82.0);
        let alan = Rect::from_min_max(pos2(r.min.x + KENAR + 118.0, r.min.y + 2.0), pos2(r.max.x - KENAR, r.max.y - 2.0));
        let mut yeni: Option<Option<&str>> = None;
        ui.scope_builder(egui::UiBuilder::new().max_rect(alan), |ui| {
            egui::ComboBox::from_id_salt(("poz", i)).selected_text(simdi.as_deref().map_or(KENDILIGINDEN, poz_adi)).width(alan.width() - 8.0).height(320.0).show_ui(ui, |ui| {
                if ui.selectable_label(simdi.is_none(), KENDILIGINDEN).on_hover_text("Durursa durur, yavaşsa yürür, hızlıysa koşar").clicked() { yeni = Some(None); }
                for (a, ad) in POZLAR { if ui.selectable_label(simdi.as_deref() == Some(a), ad).clicked() { yeni = Some(Some(a)); } }
            });
        });
        if let Some(p) = yeni { self.z.c.poz_ver(i, t, p); (self.z.degisti, self.kirli) = (true, true); }
    }
    /// Kimi ekleyeceğini soran pencere
    pub(super) fn kisi_penceresi(&mut self, c: &egui::Context) {
        if !self.kisi_sec { return; }
        let mut kim = None;
        let y = Area::new(Id::unique("kisi-ekle")).fixed_pos(pos2(KENAR + 268.0, KENAR + 78.0)).order(Order::Foreground).show(c, |ui| {
            egui::Frame::new().fill(PANEL).stroke(Stroke::new(1.0, CIZGI)).corner_radius(KOSE).inner_margin(egui::Margin::symmetric(12, 10)).show(ui, |ui| {
                ui.label(egui::RichText::new("Sahneye kimi koyalım?").color(YAZI));
                ui.add_space(6.0);
                egui::Grid::new("kisi-izgara").spacing(vec2(6.0, 6.0)).show(ui, |ui| for (n, (ad, baslik)) in KISILER.iter().enumerate() {
                    let d = egui::Button::new(egui::RichText::new(*baslik).color(if n == 0 { UYARI } else { YAZI })).min_size(vec2(84.0, 26.0));
                    if ui.add(d).clicked() { kim = Some(*ad); }
                    if n % 3 == 2 { ui.end_row(); }
                });
            });
        }).response;
        if let Some(k) = kim { self.kisi_ekle(c, k); } else if c.input(|i| i.pointer.any_click()) && !y.contains_pointer() && self.kisi_yeni == 0 { self.kisi_sec = false; }
        self.kisi_yeni = self.kisi_yeni.saturating_sub(1);
    }
    /// Farenin altındaki kişi; önünde duvar varsa sayılmaz
    pub(super) fn kisi_vur(&self, v: Vec3) -> Option<usize> {
        let engel = self.vur_uzak(v).unwrap_or(f32::INFINITY);
        self.cizer.kisi_kutulari().enumerate().filter_map(|(i, (a, b))| kutuya(self.k.konum, v, a, b).map(|u| (i, u))).filter(|(_, u)| *u < engel).min_by(|a, b| a.1.total_cmp(&b.1)).map(|x| x.0)
    }

    // ---- fener ve hava ----
    pub(super) fn fener_ayar(&mut self, ui: &mut Ui) {
        let f = self.an().fener.unwrap_or(Fener::elde(&self.k));
        if !f.elde {
            let (mut yon, mut egim) = fener_acisi(&f);
            let mut p = f.yer;
            for (e, ad) in ["konum x", "konum y", "konum z"].iter().enumerate() { let a = ["x", "y", "z"][e]; if self.iz_satiri(ui, FENER, a, ad, &mut p[e], 0.01, " m", None) { self.degis(FENER, a, p[e]); } }
            if self.iz_satiri(ui, FENER, "yon", "yön", &mut yon, 0.5, "°", None) { self.degis(FENER, "yon", yon); }
            if self.iz_satiri(ui, FENER, "egim", "eğim", &mut egim, 0.4, "°", Some((-89.0, 89.0))) { self.degis(FENER, "egim", egim.clamp(-89.0, 89.0)); }
        }
        let mut guc = f.guc;
        if self.iz_satiri(ui, FENER, "guc", "güç", &mut guc, 0.006, "", Some((0.0, 1.5))) { self.degis(FENER, "guc", guc.clamp(0.0, 3.0)); }
        ui.add_space(6.0);
        egui::Frame::new().inner_margin(egui::Margin::symmetric(KENAR as i8, 0)).show(ui, |ui| {
            ui.add(egui::Label::new(egui::RichText::new(if f.elde { "Fener kameranın elinde: nereye bakarsan orayı aydınlatır." } else { "Fener sahnede bir yerde duruyor; kamera gezse de o yerinden aydınlatır." }).color(SOLUK)).wrap());
            ui.add_space(6.0);
            ui.horizontal_wrapped(|ui| {
                ui.spacing_mut().item_spacing = vec2(6.0, 6.0);
                if ui.button(if f.elde { "Feneri buraya bırak" } else { "Buraya getir" }).on_hover_text("Kameranın durduğu yerden, baktığı yöne").clicked() {
                    let k = Fener::elde(&self.k);
                    for (a, v) in [("x", k.yer.x), ("y", k.yer.y), ("z", k.yer.z), ("yon", self.k.yon), ("egim", self.k.egim)] { self.degis(FENER, a, v); }
                    self.ayar.fener = true;
                }
                if !f.elde && ui.button("Kameranın eline ver").clicked() { self.z.c.birak(FENER); (self.z.degisti, self.kirli) = (true, true); }
            });
        });
    }
    /// Zamana bağlanabilen hava ayarları. İzi yoksa genel ayar değişir
    pub(super) fn hava_izleri(&mut self, ui: &mut Ui) {
        for (a, ad, u) in [("aydinlik", "aydınlık", 1.0), ("yagmur", "yağmur", 1.5), ("sis", "sis", 3.0), ("huzme", "huzme", 3.0), ("simsek", "şimşek", 1.5), ("pozlama", "pozlama", 3.0), ("lamba", "lamba gücü", 1.5)] {
            let mut v = self.sahne_degeri(HAVA, a).unwrap_or(0.0);
            if !self.iz_satiri(ui, HAVA, a, ad, &mut v, u * 0.004, "", Some((0.0, u))) { continue; }
            let v = v.max(0.0);
            if self.z.c.izli(HAVA, a) { self.degis(HAVA, a, v); continue; }
            let q = &mut self.ayar;
            *match a { "aydinlik" => &mut q.aydinlik, "yagmur" => &mut q.yagmur, "sis" => &mut q.sis, "huzme" => &mut q.huzme, "simsek" => &mut q.simsek, "lamba" => &mut q.lamba, _ => &mut q.pozlama } = if a == "aydinlik" { v.min(1.0) } else { v };
            self.kirli = true;
        }
    }

    // ---- sahne dosyaları ----
    pub(super) fn sahne_yolu(&self) -> PathBuf { self.s.kok.join(SAHNELER).join(format!("{}.json", self.z.c.ad)) }
    pub(super) fn sahneler(&self) -> Vec<String> {
        let mut l: Vec<String> = std::fs::read_dir(self.s.kok.join(SAHNELER)).into_iter().flatten().flatten().filter_map(|e| e.path().file_name()?.to_str()?.strip_suffix(".json").map(String::from)).collect();
        if !l.contains(&self.z.c.ad) { l.push(self.z.c.ad.clone()); }
        l.sort_by_cached_key(|s| siralama(s));
        l
    }
    /// Açık sahne kaydedilir, öbürü açılır
    pub(super) fn sahne_ac(&mut self, c: &egui::Context, ad: &str) {
        self.birak_zaman();
        if self.z.degisti { let mut k = self.z.c.clone(); k.ayar = Some(self.ayar); if let Err(e) = k.yaz(&self.sahne_yolu()) { self.soyle(c, e.to_string(), false); return; } }
        let yol = self.s.kok.join(SAHNELER).join(format!("{ad}.json"));
        let mut k = if yol.is_file() { match Cizelge::oku(&yol) { Ok(k) => k, Err(e) => { self.soyle(c, e.to_string(), false); return; } } } else { Cizelge::default() };
        k.ad = ad.into();
        if let Some(a) = k.ayar { self.ayar = a; }
        self.z = Zaman { en: k.sure * 1.06, c: k, ..Default::default() };
        self.sec = Secim::Yok;
        self.gecmis.sahne_acildi(&self.z.c);
        self.cizer.seyrelt(&self.q, &self.s, &self.z.c.seyrelt);
        self.zamani_uygula();
    }
    pub(super) fn sahne_secici(&mut self, ui: &mut Ui) {
        let c = ui.ctx().clone();
        let mut ac = None;
        egui::ComboBox::from_id_salt("sahne").selected_text(self.z.c.ad.clone()).width(112.0).show_ui(ui, |ui| {
            let l = self.sahneler();
            for a in &l { if ui.selectable_label(*a == self.z.c.ad, a).clicked() { ac = Some(a.clone()); } }
            ui.separator();
            if ui.button("Yeni sahne").clicked() { ac = (1..).map(|n| format!("sahne-{n}")).find(|a| !l.contains(a)); }
        }).response.on_hover_text("Sahneler: motor/dunya/sahneler");
        if let Some(a) = ac { if a != self.z.c.ad { self.sahne_ac(&c, &a); } }
    }

    // ---- video ----
    pub(super) fn video_dugmesi(&mut self, ui: &mut Ui) {
        while let Some(h) = self.film.as_ref().and_then(|f| f.try_recv().ok()) {
            match h {
                FilmHaber::Kare(s) => self.film_yazi = s,
                FilmHaber::Bitti(r) => {
                    self.film = None;
                    let c = ui.ctx().clone();
                    match r { Ok(y) => { paketle::klasoru_ac(&paketle::klasor(&self.s.kok)); self.soyle(&c, format!("Video hazır: motor/cikti/{}", y.file_name().unwrap_or_default().to_string_lossy()), true); } Err(e) => self.soyle(&c, e, false) }
                }
            }
        }
        if self.film.is_some() { ui.spinner(); ui.label(egui::RichText::new(&self.film_yazi).color(SOLUK)); ui.ctx().request_repaint_after(std::time::Duration::from_millis(200)); return; }
        let mut boy = None;
        ui.menu_button("Videoya çek", |ui| for (ad, b) in [("Yatay 1920 × 1080", "1920x1080"), ("Dikey 1080 × 1920", "1080x1920"), ("Hızlı deneme 960 × 540", "960x540")] { if ui.button(ad).clicked() { boy = Some(b); ui.close(); } }).response.on_hover_text("Sahneyi baştan sona videoya çeker");
        if let Some(b) = boy { let c = ui.ctx().clone(); self.videoya_cek(&c, b); }
    }
    /// Çekimi ayrı bir süreç yapar: düzenleyici donmaz, sahne o sırada da değiştirilebilir
    fn videoya_cek(&mut self, c: &egui::Context, boy: &str) {
        self.kaydet(c);
        let (g, a) = std::sync::mpsc::channel();
        let klasor = paketle::klasor(&self.s.kok);
        let _ = std::fs::create_dir_all(&klasor);
        let ffmpeg = penceresiz(std::process::Command::new(std::env::var_os("FFMPEG").unwrap_or("ffmpeg".into())).arg("-version").stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null())).status().is_ok_and(|s| s.success());
        let cik = klasor.join(if ffmpeg { format!("{}.mp4", self.z.c.ad) } else { format!("{}-kareler", self.z.c.ad) });
        let program = match std::env::current_exe() { Ok(p) => p, Err(e) => { self.soyle(c, format!("program bulunamadı: {e}"), false); return; } };
        let mut k = std::process::Command::new(program);
        k.arg("film").arg(self.sahne_yolu()).arg("--kok").arg(&self.s.kok).args(["--boy", boy, "--bulanik", if boy.starts_with("960") { "1" } else { "4" }]).arg("-o").arg(&cik).stdout(std::process::Stdio::null()).stderr(std::process::Stdio::piped());
        let mut s = match penceresiz(&mut k).spawn() { Ok(s) => s, Err(e) => { self.soyle(c, format!("çekim başlamadı: {e}"), false); return; } };
        let (hata, c) = (s.stderr.take().unwrap(), c.clone());
        (self.film, self.film_yazi) = (Some(a), if ffmpeg { "Çekim başlıyor".into() } else { "ffmpeg yok: kareler PNG olarak çekiliyor".into() });
        std::thread::spawn(move || {
            use std::io::BufRead;
            let mut son = String::new();
            for l in std::io::BufReader::new(hata).split(b'\r').map_while(Result::ok) { let l = String::from_utf8_lossy(&l).trim().to_string(); if !l.is_empty() { son = l.clone(); let _ = g.send(FilmHaber::Kare(l)); c.request_repaint(); } }
            let _ = g.send(FilmHaber::Bitti(match s.wait() { Ok(d) if d.success() => Ok(cik), _ => Err(format!("Video çekilemedi. {son}")) }));
            c.request_repaint();
        });
    }
}

/// Windows'ta arkada çalışan programın siyah penceresi açılmaz
fn penceresiz(k: &mut std::process::Command) -> &mut std::process::Command {
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; k.creation_flags(0x0800_0000); }
    k
}
/// Fenerin baktığı yönün açıları (derece), kameranınki gibi
fn fener_acisi(f: &Fener) -> (f32, f32) {
    let mut k = Kamera { konum: Vec3::ZERO, yon: 0.0, egim: 0.0, aci: 60.0 };
    k.bak(f.yon);
    (k.yon, k.egim)
}

#[cfg(test)]
mod sinama {
    use super::*;
    use bagaj_cekirdek::kisi::Poz;
    #[test]
    fn isin_kutuya_girer_ya_da_yanindan_gecer() {
        let (a, b) = (Vec3::new(-1.0, 0.0, -6.0), Vec3::new(1.0, 2.0, -5.0));
        assert_eq!(kutuya(Vec3::Y, Vec3::NEG_Z, a, b), Some(5.0));
        assert_eq!(kutuya(Vec3::Y, Vec3::Z, a, b), None);
        assert_eq!(kutuya(Vec3::new(3.0, 1.0, 0.0), Vec3::NEG_Z, a, b), None);
        assert_eq!(kutuya(Vec3::new(0.0, 1.0, -5.5), Vec3::NEG_Z, a, b), Some(0.0)); // içindeyken
    }
    #[test]
    fn kisi_ve_poz_adlari_motorun_bildikleriyle_ayni() {
        assert_eq!((kisi_adi(&KisiSahne { ad: "bertug".into(), poz: vec![] }), kisi_adi(&KisiSahne { ad: "bertug-2".into(), poz: vec![] })), ("Bertuğ".into(), "Bertuğ 2".into()));
        for (p, _) in POZLAR { assert!(p == "dort" || Poz::coz(p).is_some(), "{p}"); }
        for (p, _) in Poz::HEPSI { assert!(POZLAR.iter().any(|q| q.0 == p), "{p} düzenleyicide yok"); }
    }
    #[test]
    fn fenerin_acisi_yonunu_geri_verir() {
        let k = Kamera { konum: Vec3::ZERO, yon: 35.0, egim: -20.0, aci: 60.0 };
        let (y, e) = fener_acisi(&Fener::elde(&k));
        assert!((y - 35.0).abs() < 1e-2 && (e + 20.0).abs() < 1e-2);
    }
}
