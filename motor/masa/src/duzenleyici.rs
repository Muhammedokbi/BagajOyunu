//! Düzenleyici: bütün pencereyi kaplayan dünya, üstünde solda nesneler, sağda ayarlar, altta zaman çizelgesi.

mod gecmis;
mod kisiler;

use crate::{komut, paketle, tema::{self, *}};
use bagaj_cekirdek::{
    Hata,
    cizim::{Ayar, Cizer, Gorunum},
    duzeltme::Duzeltmeler,
    kamera::Kamera,
    sahne::{Asili, Donusum, Sahne},
    zaman::{AYNI, Cizelge, FENER, Gecis, HAVA, KAMERA, KAMERA_IZ, NESNE_IZ},
};
use eframe::egui::{self, Align2, Area, Color32, Id, Key, Modifiers, Order, PointerButton, Pos2, Rect, Sense, Stroke, StrokeKind, Ui, ViewportCommand, pos2, vec2};
use gecmis::Is;
use glam::{Vec2, Vec3};
use std::{collections::{BTreeMap, HashMap, HashSet}, path::PathBuf};

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Secim { Yok, Nesne(u32), Yer(usize), Kamera, Hava, Fener, Kisi(usize) }

/// Ağaçtaki bir satır
struct Satir { derin: u8, ad: String, tur: SatirTur, acilir: Option<bool>, anahtar: String, not: Option<String> }
#[derive(Clone, PartialEq)]
enum SatirTur { Baslik, Yer(usize), Grup, Nesne(u32), Kamera, Hava, Havada(usize), Fener, Kisi(usize), KisiEkle }

struct Tasi { eksen: usize, bas_yer: Vec3, ilk: Donusum, basladi: bool, kisi: Vec3 }

#[derive(Default)]
struct Zaman {
    c: Cizelge,
    t: f32,
    oynuyor: bool,
    /// ekranın gösterdiği aralık: ilk saniye ve genişlik
    ilk: f32,
    en: f32,
    sec: Option<(String, String, usize)>,
    /// oynatırken yerinden oynayan nesnelerin asıl durumu
    asil: HashMap<u32, Donusum>,
    degisti: bool,
}

pub struct Duzenleyici {
    dev: wgpu::Device,
    q: wgpu::Queue,
    cizer: Cizer,
    s: Sahne,
    duz: Duzeltmeler,
    doku: Option<egui::TextureId>,
    k: Kamera,
    ayar: Ayar,
    sec: Secim,
    ust: Option<u32>,
    acik: HashSet<String>,
    ara: String,
    kaydir_satira: bool,
    havada: Option<Vec<Asili>>,
    /// tarama bir kare sonra başlar: önce "aranıyor" yazısı görünsün
    tara: u8,
    havada_sira: usize,
    hiz: f32,
    hayalet: bool,
    panel: [bool; 3],
    yardim: bool,
    z: Zaman,
    tasi: Option<Tasi>,
    bildirim: Option<(String, bool, f64)>,
    son_boy: (u32, u32),
    kirli: bool,
    cikis: bool,
    /// süren paketleme: haberler ve sonuç
    paket: Option<std::sync::mpsc::Receiver<Paket>>,
    paket_acik: bool,
    paket_son: Option<(String, bool)>,
    logo: egui::TextureHandle,
    /// farenin altındaki kişi, kişi ekleme penceresi (açıldığı kareyi tıklama saymasın diye sayaç)
    ust_kisi: Option<usize>,
    kisi_sec: bool,
    kisi_yeni: u8,
    film: Option<std::sync::mpsc::Receiver<kisiler::FilmHaber>>,
    film_yazi: String,
    gecmis: gecmis::Gecmis,
}
enum Paket { Haber(String), Bitti(Result<paketle::Sonuc, Hata>) }

const SAHNELER: &str = "motor/dunya/sahneler";

/// Hangi panellerin açık olduğu: program kapanıp açılınca aynı kalır
#[derive(serde::Serialize, serde::Deserialize)]
struct Pencere { panel: [bool; 3] }
impl Pencere {
    const DOSYA: &str = "motor/pencere.json";
    fn oku(kok: &std::path::Path) -> Self { std::fs::read(kok.join(Self::DOSYA)).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or(Self { panel: [true, true, false] }) }
}

impl Duzenleyici {
    pub fn yeni(rs: &egui_wgpu::RenderState, kok: &std::path::Path, logo: egui::TextureHandle) -> Result<Self, Hata> {
        let mut s = Sahne::yukle(kok)?;
        let duz = Duzeltmeler::oku(&mut s)?;
        let cizer = Cizer::yeni(&rs.device, &rs.queue, &mut s)?;
        let (mut k, y) = (Kamera::default(), s.yer_bul("kulube").unwrap_or(0));
        let (g, h) = s.yer_bakisi(y);
        k.konum = g;
        k.bak(h);
        let sahipsiz = duz.sahipsiz.len();
        let c = Cizelge::oku(&kok.join(SAHNELER).join("gezinti.json")).unwrap_or_default();
        let (en, ayar) = (c.sure * 1.06, c.ayar.unwrap_or_default());
        let mut d = Self {
            dev: rs.device.clone(), q: rs.queue.clone(), cizer, s, duz, doku: None, k, ayar, sec: Secim::Yok, ust: None, acik: ["harita", "gezinti", "kisiler"].map(String::from).into(), ara: String::new(), kaydir_satira: false, havada: None, tara: 0, havada_sira: 0, hiz: 6.0, hayalet: false, panel: Pencere::oku(kok).panel, yardim: false,
            gecmis: gecmis::Gecmis::yeni(&c), z: Zaman { c, en, ..Default::default() }, tasi: None, bildirim: None, son_boy: (0, 0), kirli: true, cikis: false, paket: None, paket_acik: false, paket_son: None, logo, ust_kisi: None, kisi_sec: false, kisi_yeni: 0, film: None, film_yazi: String::new(),
        };
        if sahipsiz > 0 { d.bildirim = Some((format!("{sahipsiz} düzeltmenin nesnesi artık yok; kayıtları duruyor"), false, 0.0)); }
        Ok(d)
    }

    fn soyle(&mut self, c: &egui::Context, s: impl Into<String>, iyi: bool) {
        self.bildirim = Some((s.into(), iyi, c.input(|i| i.time)));
        c.request_repaint();
    }
    fn nesne_sec(&mut self, i: u32) {
        self.sec = Secim::Nesne(i);
        let n = &self.s.nesne[i as usize];
        let y = &self.s.yerler[n.yer];
        self.acik.insert("harita".into());
        self.acik.insert(format!("yer/{}", y.ad));
        self.acik.insert(format!("grup/{}/{}", y.ad, kok_ad(&n.ad)));
        self.kaydir_satira = true;
        self.kirli = true;
    }
    fn donustur(&mut self, i: u32, d: Donusum, surdur: bool) {
        if self.s.kilit(i).is_some() { return; }
        self.duz.yap(&mut self.s, i, d, surdur);
        self.cizer.nesne_tazele(&self.q, &mut self.s, i);
        self.z.asil.remove(&i);
        self.kirli = true;
    }
    /// Bir yer yeniden taranır: düzeltilen parça listeden düşsün
    fn yeri_tara(&mut self, i: u32) {
        let y = self.s.nesne[i as usize].yer;
        if let Some(l) = &mut self.havada {
            l.retain(|h| self.s.nesne[h.nesne as usize].yer != y);
            l.extend(self.s.havada(y).into_iter().filter(|h| !h.yakin));
        }
    }
    fn oturt(&mut self, c: &egui::Context) {
        let Secim::Nesne(i) = self.sec else { return };
        if let Some(n) = self.s.kilit(i) { self.soyle(c, n, false); return; }
        self.birak_zaman();
        let b = self.duz.oturt(&mut self.s, i);
        self.cizer.nesne_tazele(&self.q, &mut self.s, i);
        self.kirli = true;
        self.soyle(c, if b > 0.0015 { format!("{} {:.1} cm indi", self.s.nesne[i as usize].ad, b * 100.0) } else { "Zaten yerinde duruyor".into() }, true);
        self.yeri_tara(i);
    }
    fn geri(&mut self, c: &egui::Context, yinele: bool) {
        self.birak_zaman();
        self.gecmis.bak(&self.z.c, self.duz.sira);
        match if yinele { self.gecmis.yinele() } else { self.gecmis.geri() } {
            Some(Is::Nesne) => if let Some(i) = if yinele { self.duz.yinele(&mut self.s) } else { self.duz.geri(&mut self.s) } { self.cizer.nesne_tazele(&self.q, &mut self.s, i); self.nesne_sec(i); },
            Some(Is::Sahne(y)) => {
                self.z.c = Cizelge { ayar: self.z.c.ayar, ..y };
                self.z.sec = None;
                if matches!(self.sec, Secim::Kisi(i) if i >= self.z.c.kisi.len()) { self.sec = Secim::Yok; }
                (self.z.degisti, self.kirli) = (true, true);
            }
            None => self.soyle(c, if yinele { "Yinelenecek bir şey yok" } else { "Geri alınacak bir şey yok" }, true),
        }
    }
    fn kaydet(&mut self, c: &egui::Context) {
        self.birak_zaman();
        let r = self.duz.yaz(&self.s).and_then(|_| if self.z.degisti || !self.z.c.iz.is_empty() || !self.z.c.kisi.is_empty() { self.z.c.ayar = Some(self.ayar); self.z.c.yaz(&self.sahne_yolu()) } else { Ok(()) });
        match r {
            Ok(()) => { self.z.degisti = false; let n = self.duz.kayitlar(&self.s).len(); self.soyle(c, format!("Kaydedildi: {n} düzeltme. Oyun açılınca aynısı görünür"), true); }
            Err(e) => self.soyle(c, e.to_string(), false),
        }
    }
    fn odakla(&mut self) {
        if let Secim::Kisi(i) = self.sec { self.kisi_bak(i); return; }
        let (g, h) = match self.sec { Secim::Nesne(i) => self.s.bakis(i), Secim::Yer(y) => self.s.yer_bakisi(y), _ => return };
        self.k.konum = g;
        self.k.bak(h);
        self.kirli = true;
    }
    fn siradaki_havada(&mut self, c: &egui::Context) {
        let Some(l) = &self.havada else { self.tara = 2; self.acik.insert("havada".into()); return };
        if l.is_empty() { self.soyle(c, "Havada duran bir şey kalmadı", true); return; }
        self.havada_sira = (self.havada_sira + 1) % l.len();
        self.havadakine_git(self.havada_sira);
    }
    fn havadakine_git(&mut self, i: usize) {
        let Some(h) = self.havada.as_ref().and_then(|l| l.get(i)).cloned() else { return };
        self.havada_sira = i;
        self.nesne_sec(h.nesne);
        self.odakla();
        // parça büyük bir nesnenin ucundaysa parçanın kendisine bakılır
        if h.parca {
            let r = (h.boy.length() * 1.5).max(1.0);
            let v = (self.k.konum - h.orta).normalize_or(Vec3::Z);
            self.k.konum = h.orta + v * self.s.isin(h.orta + v * h.boy.length() * 0.6, v, r).map_or(r, |q| h.boy.length() * 0.6 + q.1 * 0.85);
            self.k.bak(h.orta);
        }
    }

    // ---- zaman ----
    fn zamani_uygula(&mut self) {
        for h in self.z.c.iz.keys().filter(|h| *h != KAMERA) { if let Some(i) = self.s.bul(h) { self.z.asil.entry(i).or_insert(self.s.nesne[i as usize].don); } }
        for i in komut::uygula(&self.z.c, self.z.t, &mut self.k, &mut self.s) { self.cizer.nesne_tazele(&self.q, &mut self.s, i); }
        self.k.yon = (self.k.yon + 180.0).rem_euclid(360.0) - 180.0;
        self.kirli = true;
    }
    /// Oynatmayı bırakır; nesneler asıl yerlerine döner
    fn birak_zaman(&mut self) {
        self.z.oynuyor = false;
        for (i, d) in std::mem::take(&mut self.z.asil) { if self.s.nesne[i as usize].don != d { self.s.donustur(i, d); self.cizer.nesne_tazele(&self.q, &mut self.s, i); self.kirli = true; } }
    }
    fn hedef(&self) -> Option<(String, &'static [(&'static str, &'static str)])> {
        match self.sec { Secim::Nesne(i) => Some((self.s.nesne[i as usize].kimlik.clone(), &NESNE_IZ)), Secim::Kisi(i) => { let h = self.z.c.kisi.get(i)?.hedef(); let l = Self::sahne_izleri(&h)?; Some((h, l)) } Secim::Fener => Some((FENER.into(), Self::sahne_izleri(FENER)?)), Secim::Kamera | Secim::Yok | Secim::Hava | Secim::Yer(_) => Some((KAMERA.into(), &KAMERA_IZ)) }
    }
    fn simdiki(&self, hedef: &str, ayar: &str) -> Option<f32> {
        if hedef == KAMERA {
            return Some(match ayar { "x" => self.k.konum.x, "y" => self.k.konum.y, "z" => self.k.konum.z, "yon" => self.k.yon, "egim" => self.k.egim, _ => self.k.aci });
        }
        if Self::sahne_izleri(hedef).is_some() { return self.sahne_degeri(hedef, ayar); }
        let n = &self.s.nesne[self.s.bul(hedef)? as usize];
        let k = n.konum();
        Some(match ayar { "x" => k.x, "y" => k.y, "z" => k.z, "dx" => n.don.don.x, "dy" => n.don.don.y, "dz" => n.don.don.z, _ => n.don.olcek })
    }
    fn kare_koy(&mut self, hedef: &str, ayar: &str) {
        let Some(v) = self.simdiki(hedef, ayar) else { return };
        if matches!(ayar, "yon" | "dx" | "dy" | "dz") { self.z.c.koy_aci(hedef, ayar, self.z.t, v) } else { self.z.c.koy(hedef, ayar, self.z.t, v) }
        self.z.degisti = true;
    }
    /// Seçili nesnenin (yoksa kameranın) bütün ayarlarına bu anda kare koyar
    fn kareleri_koy(&mut self, c: &egui::Context) {
        let Some((h, l)) = self.hedef() else { return };
        // kişinin yürüyüşü konumundan çıkar: yönü ve yüksekliği ancak elle verilmişse kareye girer
        let kisi = matches!(self.sec, Secim::Kisi(_));
        for (a, _) in l { if !kisi || matches!(*a, "x" | "z") || self.z.c.iz.get(&h).is_some_and(|i| i.contains_key(*a)) { self.kare_koy(&h, a); } }
        if !self.panel[2] { self.panel_degis(2); }
        let ad = if h == KAMERA { "Kamera".to_string() } else { self.sahne_adi(&h).unwrap_or_else(|| self.s.bul(&h).map_or(h.clone(), |i| self.s.nesne[i as usize].ad.clone())) };
        let t = sure_yaz(self.z.t);
        self.soyle(c, format!("{ad}: {t} anına kare kondu"), true);
    }

    // ---- girdi ----
    fn tuslar(&mut self, c: &egui::Context) {
        let yaziyor = yaziyor(c);
        let bas = |k: Key| c.input_mut(|i| i.consume_key(Modifiers::NONE, k));
        let kom = |k: Key| c.input_mut(|i| i.consume_key(Modifiers::COMMAND, k));
        if kom(Key::S) { self.kaydet(c); }
        if yaziyor { return; }
        if c.input_mut(|i| i.consume_key(Modifiers::COMMAND | Modifiers::SHIFT, Key::Z)) || kom(Key::Y) { self.geri(c, true); }
        if kom(Key::Z) { self.geri(c, false); }
        // bırakıldığı karede daha bakılmaz: çekişin son parçası bu karenin içinde uygulanacak
        if !c.input(|i| i.pointer.any_down() || i.pointer.any_released()) && !self.z.oynuyor { self.gecmis.bak(&self.z.c, self.duz.sira); }
        if bas(Key::F2) { self.hayalet_degis(c); }
        if bas(Key::F1) { self.yardim = !self.yardim; }
        if bas(Key::Escape) { if self.hayalet { self.hayalet_degis(c); } else if self.paket_acik { self.paket_acik = false; } else if self.yardim { self.yardim = false; } else if self.z.oynuyor || !self.z.asil.is_empty() { self.birak_zaman(); } else { self.sec = Secim::Yok; self.kirli = true; } }
        if bas(Key::N) { self.siradaki_havada(c); }
        if bas(Key::G) { self.oturt(c); }
        if bas(Key::F) && !matches!(self.sec, Secim::Yok) { self.odakla(); }
        if bas(Key::L) { self.gece_degis(); }
        if bas(Key::T) { self.ayar.fener = !self.ayar.fener; self.kirli = true; }
        if bas(Key::K) { self.kareleri_koy(c); }
        if bas(Key::Z) { self.panel_degis(2); }
        if bas(Key::Delete) || bas(Key::Backspace) {
            if let Some((h, a, i)) = self.z.sec.take() { self.kare_sil(&h, &a, i); }
            else if let Secim::Nesne(i) = self.sec { let mut d = self.s.nesne[i as usize].don; d.gizli = !d.gizli; self.donustur(i, d, false); }
            else if let Secim::Kisi(i) = self.sec { self.kisi_sil(i); }
        }
        if !self.ucuyor(c) && bas(Key::Space) { self.oynat(); }
    }
    fn oynat(&mut self) {
        self.z.oynuyor = !self.z.oynuyor && !(self.z.c.iz.is_empty() && self.z.c.kisi.is_empty());
        if self.z.oynuyor && self.z.t >= self.z.c.sure - 0.01 { self.z.t = 0.0; }
    }
    /// 0 nesneler, 1 ayarlar, 2 zaman çizelgesi
    fn panel_degis(&mut self, i: usize) {
        self.panel[i] ^= true;
        if i == 2 && !self.panel[2] { self.birak_zaman(); }
        let _ = std::fs::write(self.s.kok.join(Pencere::DOSYA), serde_json::to_string(&Pencere { panel: self.panel }).unwrap()); // yazılamazsa yalnız hatırlanmaz
    }
    fn gece_degis(&mut self) {
        self.ayar = if self.ayar.aydinlik > 0.5 { Ayar::gece() } else { Ayar::default() };
        self.kirli = true;
    }
    fn hayalet_degis(&mut self, c: &egui::Context) {
        self.hayalet = !self.hayalet;
        c.send_viewport_cmd(ViewportCommand::CursorGrab(if self.hayalet { egui::CursorGrab::Locked } else { egui::CursorGrab::None }));
        c.send_viewport_cmd(ViewportCommand::CursorVisible(!self.hayalet));
        if self.hayalet { self.birak_zaman(); }
    }
    fn ucuyor(&self, c: &egui::Context) -> bool {
        self.hayalet || (c.input(|i| i.pointer.button_down(PointerButton::Secondary)) && !egui::Popup::is_any_open(c))
    }
    fn uc(&mut self, c: &egui::Context) {
        if yaziyor(c) { return; }
        let dt = c.input(|i| i.stable_dt).min(0.1);
        let (v, kos, teker) = c.input(|i| {
            let k = |a: Key, b: Key| (i.key_down(a) || i.key_down(b)) as i32 as f32;
            (Vec3::new(k(Key::D, Key::ArrowRight) - k(Key::A, Key::ArrowLeft), k(Key::Space, Key::E) - k(Key::C, Key::Q), k(Key::W, Key::ArrowUp) - k(Key::S, Key::ArrowDown)), i.modifiers.shift, i.smooth_scroll_delta().y)
        });
        if teker != 0.0 { self.hiz = (self.hiz * (teker * 0.004).exp()).clamp(0.3, 80.0); }
        if v != Vec3::ZERO {
            let y = self.k.ileri() * v.z + self.k.sag() * v.x + Vec3::Y * v.y;
            self.k.konum += y.normalize_or_zero() * self.hiz * if kos { 4.0 } else { 1.0 } * dt;
            self.kirli = true;
        }
        c.request_repaint();
    }

    // ---- dünya ----
    fn dunya(&mut self, ui: &mut Ui) {
        let c = ui.ctx().clone();
        let r = ui.max_rect();
        let y = ui.interact(r, Id::unique("dunya"), Sense::click_and_drag());
        let en_boy = r.width() / r.height().max(1.0);
        let ekran = |p: Pos2| Vec2::new((p.x - r.min.x) / r.width() * 2.0 - 1.0, 1.0 - (p.y - r.min.y) / r.height() * 2.0);
        if y.clicked() || y.dragged() || y.secondary_clicked() { c.memory_mut(|m| if let Some(f) = m.focused() { m.surrender_focus(f) }); }
        let bak = |d: &mut Self, v: egui::Vec2| { let h = d.k.aci / r.height().max(1.0) * 1.35; d.k.cevir(v.x * h, -v.y * h); d.kirli = true; };
        if self.hayalet {
            let v = c.input(|i| i.events.iter().filter_map(|e| if let egui::Event::MouseMoved(v) = e { Some(*v) } else { None }).fold(egui::Vec2::ZERO, |a, b| a + b));
            if v != egui::Vec2::ZERO { bak(self, v); }
            self.uc(&c);
        } else if y.dragged_by(PointerButton::Secondary) || (y.is_pointer_button_down_on() && c.input(|i| i.pointer.secondary_down())) {
            self.birak_zaman_kamera();
            bak(self, y.drag_delta());
            self.uc(&c);
            c.set_cursor_icon(egui::CursorIcon::None);
        } else if y.dragged_by(PointerButton::Middle) {
            let (v, u) = (y.drag_delta(), self.uzaklik() * (self.k.aci.to_radians() / 2.0).tan() * 2.0 / r.height());
            self.k.konum += (self.k.sag() * -v.x + self.k.sag().cross(self.k.ileri()) * v.y) * u;
            self.kirli = true;
        } else if y.hovered() {
            let t = c.input(|i| i.smooth_scroll_delta().y);
            if t != 0.0 { let p = y.hover_pos().map_or(self.k.ileri(), |p| self.k.isin(ekran(p), en_boy)); self.k.konum += p * t * 0.006 * self.uzaklik().clamp(1.0, 40.0); self.kirli = true; }
        }
        // taşıma okları ve seçme
        let fare = y.hover_pos().or(y.interact_pointer_pos());
        let isin = fare.map(|p| self.k.isin(ekran(p), en_boy));
        let mut ok_ustu = None;
        let kisi = match self.sec { Secim::Kisi(i) if !self.hayalet && i < self.z.c.kisi.len() => Some(i), _ => None };
        let tutan = if let Some(i) = kisi { Some((u32::MAX, self.kisi_ortasi(i))) } else if let (Some(i), false) = (self.oynar(), self.hayalet) { let (a, b) = self.s.nesne[i as usize].kutu(); Some((i, (a + b) / 2.0)) } else { None };
        let ok_boy = tutan.map(|(_, o)| o.distance(self.k.konum) * (self.k.aci.to_radians() / 2.0).tan() * 0.24);
        let ekrana = |p: Vec3| self.k.ekranda(p, en_boy).map(|v| pos2(r.min.x + (v.x + 1.0) / 2.0 * r.width(), r.min.y + (1.0 - v.y) / 2.0 * r.height()));
        // 0-2 oklar, 3 ortadaki kare
        let ok_bul = |f: Pos2| -> Option<usize> {
            let (o, b) = (tutan?.1, ok_boy?);
            let m = ekrana(o)?;
            if m.distance(f) < 8.0 { return Some(3); }
            (0..3).rev().find(|e| ekrana(o + Vec3::AXES[*e] * b).is_some_and(|u| parcaya(f, m, u) < 7.0))
        };
        if self.tasi.is_none() { ok_ustu = fare.and_then(ok_bul); }
        // basılan yere bakılır: ağır kareler arasında fare uzaklaşmış olsa da ok elden kaçmaz
        let basilan = if y.drag_started_by(PointerButton::Primary) { c.input(|i| i.pointer.press_origin()).or(fare) } else { None };
        let tutulan = basilan.and_then(|p| Some((ok_bul(p)?, self.k.isin(ekran(p), en_boy), tutan?)));
        if let Some((e, v, (i, o))) = tutulan {
            self.birak_zaman();
            let bas = eksende(self.k.konum, v, o, e);
            self.tasi = Some(Tasi { eksen: e, bas_yer: bas, ilk: self.s.nesne.get(i as usize).map(|n| n.don).unwrap_or_default(), basladi: false, kisi: o });
        }
        let mut bitti = None;
        // bırakıldığı karede de uygulanır: kareler ağırsa çekişin son parçası kaybolmasın
        let (basili, birakti) = c.input(|i| (i.pointer.primary_down(), i.pointer.primary_released()));
        if let (Some(i), Some(mut t)) = (kisi, self.tasi.take_if(|_| kisi.is_some())) {
            if let (true, Some(v)) = (basili || birakti, isin) {
                let d = eksende(self.k.konum, v, t.kisi, t.eksen) - t.bas_yer;
                if d.is_finite() && (t.basladi || d.length() > 0.002) && d.length() < 200.0 { self.z.oynuyor = false; self.kisi_cek(i, t.kisi, d, t.eksen); t.basladi = true; }
                ok_ustu = Some(t.eksen);
                if basili { self.tasi = Some(t); }
            }
        } else if let Some(mut t) = self.tasi.take() {
            if let (Secim::Nesne(i), true, Some(v)) = (self.sec, basili || birakti, isin) {
                let n = &self.s.nesne[i as usize];
                let (a, b) = n.kutu();
                let o = (a + b) / 2.0 - n.don.kaydir + t.ilk.kaydir;
                let mut d = eksende(self.k.konum, v, o, t.eksen) - t.bas_yer;
                if c.input(|i| i.modifiers.command) { d = (d / 0.1).round() * 0.1; }
                if d.is_finite() && (t.basladi || d.length() > 0.002) && d.length() < 200.0 {
                    let mut y = t.ilk;
                    y.kaydir += d;
                    self.donustur(i, y, t.basladi);
                    t.basladi = true;
                }
                ok_ustu = Some(t.eksen);
                if basili { self.tasi = Some(t); } else if t.basladi { bitti = Some(i); }
            } else if t.basladi { if let Secim::Nesne(i) = self.sec { bitti = Some(i); } }
        }
        if let Some(i) = bitti { self.yeri_tara(i); }
        let eski = self.ust;
        self.ust = if self.tasi.is_some() || ok_ustu.is_some() || !y.hovered() { None } else { isin.and_then(|v| self.vur(v)) };
        let bos = self.tasi.is_none() && ok_ustu.is_none() && y.hovered();
        self.ust_kisi = isin.filter(|_| bos).and_then(|v| self.kisi_vur(v));
        if self.ust_kisi.is_some() { self.ust = None; c.set_cursor_icon(egui::CursorIcon::PointingHand); }
        if self.ust != eski { self.kirli = true; }
        if let (true, Some(i)) = (y.clicked(), self.ust_kisi) { self.sec = Secim::Kisi(i); self.kirli = true; } else if y.clicked() && ok_ustu.is_none() { match self.ust { Some(i) => self.nesne_sec(i), None => { self.sec = Secim::Yok; self.kirli = true; } } }
        if y.double_clicked() { self.odakla(); }

        // çizim
        let pd = c.pixels_per_point();
        let boy = ((r.width() * pd).round() as u32, (r.height() * pd).round() as u32);
        if boy != self.son_boy && boy.0 > 0 && boy.1 > 0 { self.son_boy = boy; self.kirli = true; }
        if self.kirli || self.doku.is_none() {
            let yeni = self.cizer.boyutla(&self.dev, &self.q, boy.0, boy.1);
            let secili = match self.sec { Secim::Nesne(i) => Some(i), _ => None };
            let an = self.an();
            if let Err(e) = self.cizer.kisiler(&self.dev, &self.q, &self.s, &an.kisi, self.k.konum) { self.soyle(&c, e.to_string(), false); }
            self.cizer.ciz(&self.dev, &self.q, &self.s, &Gorunum { secili, uzerinde: self.ust.filter(|u| Some(*u) != secili), fener: an.fener, ..Gorunum::yeni(self.k, an.ayar, c.input(|i| i.time) as f32) });
            self.kirli = false;
            if yeni { self.doku = None; }
        }
        ui.data_mut(|d| d.insert_temp(Id::unique("ok"), (ok_ustu, ok_boy.unwrap_or(0.0))));
    }
    fn birak_zaman_kamera(&mut self) { if self.z.oynuyor { self.birak_zaman(); } }
    fn uzaklik(&self) -> f32 {
        self.vur_uzak(self.k.ileri()).unwrap_or(12.0).clamp(0.4, 60.0)
    }
    fn vur_uzak(&self, v: Vec3) -> Option<f32> {
        let z = (self.k.konum.y > -20.0).then(|| self.s.zemine(self.k.konum, v, 200.0)).flatten();
        match (self.s.isin(self.k.konum, v, 200.0), z) { (Some((_, a)), Some(b)) => Some(a.min(b)), (Some((_, a)), None) => Some(a), (None, b) => b }
    }
    fn vur(&self, v: Vec3) -> Option<u32> {
        let (i, u) = self.s.isin(self.k.konum, v, 200.0)?;
        (self.k.konum.y < -20.0 || self.s.zemine(self.k.konum, v, u).is_none()).then_some(i)
    }
    /// Seçili ve oynatılabilir nesne
    fn oynar(&self) -> Option<u32> {
        match self.sec { Secim::Nesne(i) if self.s.kilit(i).is_none() => Some(i), _ => None }
    }
    /// Seçili nesnenin kutusu ve taşıma okları
    fn isaretler(&self, ui: &Ui, r: Rect) {
        if self.hayalet { return; }
        let (ustte, b): (Option<usize>, f32) = ui.data(|d| d.get_temp(Id::unique("ok"))).unwrap_or((None, 0.0));
        let en_boy = r.width() / r.height().max(1.0);
        let e = |p: Vec3| self.k.ekranda(p, en_boy).map(|v| pos2(r.min.x + (v.x + 1.0) / 2.0 * r.width(), r.min.y + (1.0 - v.y) / 2.0 * r.height()));
        let (k, tut) = match self.sec {
            Secim::Nesne(i) => { let (a, u) = self.s.nesne[i as usize].kutu(); (self.s.nesne[i as usize].koseler(), self.oynar().map(|_| (a + u) / 2.0)) }
            Secim::Kisi(i) => { let Some((a, u)) = self.cizer.kisi_kutulari().nth(i) else { return }; (std::array::from_fn(|n| Vec3::new([a, u][n & 1].x, [a, u][n >> 1 & 1].y, [a, u][n >> 2].z)), Some(self.kisi_ortasi(i))) }
            _ => return,
        };
        for (a, b) in [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)] { if let (Some(a), Some(b)) = (e(k[a]), e(k[b])) { ui.painter().line_segment([a, b], Stroke::new(1.0, VURGU.gamma_multiply(0.75))); } }
        let Some(o) = tut else { return };
        let Some(m) = e(o) else { return };
        let mut l: Vec<usize> = (0..3).collect();
        l.sort_by(|x, y| self.k.ileri().dot(Vec3::AXES[*y]).total_cmp(&self.k.ileri().dot(Vec3::AXES[*x]))); // arkaya giden önce
        for x in l {
            let Some(u) = e(o + Vec3::AXES[x] * b) else { continue };
            let v = u - m;
            if v.length() < 6.0 { continue; }
            let (d, renk) = (v.normalized(), if ustte == Some(x) { Color32::WHITE } else { EKSEN[x] });
            ui.painter().line_segment([m + d * 6.0, u - d * 8.0], Stroke::new(if ustte == Some(x) { 3.0 } else { 2.2 }, renk));
            let n = d.rot90();
            ui.painter().add(egui::Shape::convex_polygon(vec![u, u - d * 12.0 + n * 5.0, u - d * 12.0 - n * 5.0], renk, Stroke::NONE));
        }
        ui.painter().rect(Rect::from_center_size(m, vec2(9.0, 9.0)), 2, if ustte == Some(3) { Color32::WHITE } else { OYNAT }, Stroke::new(1.0, Color32::from_black_alpha(120)), StrokeKind::Outside);
    }

    // ---- sol: nesneler ----
    fn satirlar(&self) -> Vec<Satir> {
        let mut l = vec![];
        let ara = bagaj_cekirdek::adlar::sade(&self.ara);
        let acik = |a: &str| self.acik.contains(a);
        let ekle = |l: &mut Vec<Satir>, derin, ad: &str, tur, anahtar: String, acilir: Option<bool>, not: Option<String>| l.push(Satir { derin, ad: ad.into(), tur, acilir, anahtar, not });
        ekle(&mut l, 0, "Bagaj", SatirTur::Baslik, "bagaj".into(), None, None);
        ekle(&mut l, 1, "Sahne", SatirTur::Baslik, "gezinti".into(), Some(acik("gezinti")), Some(self.z.c.ad.clone()));
        if acik("gezinti") {
            ekle(&mut l, 2, "Kamera", SatirTur::Kamera, "kamera".into(), None, None);
            ekle(&mut l, 2, "Hava ve ışık", SatirTur::Hava, "hava".into(), None, None);
            ekle(&mut l, 2, "Fener", SatirTur::Fener, "fener".into(), None, None);
            ekle(&mut l, 2, "Kişiler", SatirTur::Baslik, "kisiler".into(), Some(acik("kisiler")), Some(self.z.c.kisi.len().to_string()).filter(|_| !self.z.c.kisi.is_empty()));
            if acik("kisiler") {
                for (i, k) in self.z.c.kisi.iter().enumerate() { ekle(&mut l, 3, &kisiler::kisi_adi(k), SatirTur::Kisi(i), k.hedef(), None, None); }
                ekle(&mut l, 3, "Kişi ekle", SatirTur::KisiEkle, "kisi-ekle".into(), None, None);
            }
        }
        let h = self.havada.as_ref().map(|h| h.len());
        ekle(&mut l, 1, "Havada duranlar", SatirTur::Baslik, "havada".into(), Some(acik("havada")), h.map(|n| n.to_string()));
        if acik("havada") {
            match &self.havada {
                None => ekle(&mut l, 2, "Aranıyor", SatirTur::Grup, String::new(), None, None),
                Some(h) if h.is_empty() => ekle(&mut l, 2, "Hepsi yerinde", SatirTur::Grup, String::new(), None, None),
                Some(h) => for (i, h) in h.iter().enumerate() { ekle(&mut l, 2, &self.s.nesne[h.nesne as usize].ad, SatirTur::Havada(i), format!("havada/{i}"), None, Some(format!("{:.0} cm", h.bosluk * 100.0))); },
            }
        }
        ekle(&mut l, 1, "Harita", SatirTur::Baslik, "harita".into(), Some(acik("harita") || !ara.is_empty()), None);
        if !acik("harita") && ara.is_empty() { return l; }
        for (yi, y) in self.s.yerler.iter().enumerate() {
            let uyan: Vec<u32> = y.nesneler.iter().copied().filter(|i| ara.is_empty() || self.s.nesne[*i as usize].kimlik.contains(&ara)).collect();
            if uyan.is_empty() { continue; }
            let a = format!("yer/{}", y.ad);
            let ac = acik(&a) || !ara.is_empty();
            ekle(&mut l, 2, &y.baslik, SatirTur::Yer(yi), a.clone(), Some(ac), (!ara.is_empty()).then(|| uyan.len().to_string()));
            if !ac { continue; }
            // aynı adlılar bir başlıkta toplanır; tek olanlar üstte, adlarıyla
            let mut g: BTreeMap<String, Vec<u32>> = BTreeMap::new();
            for i in uyan { g.entry(kok_ad(&self.s.nesne[i as usize].ad)).or_default().push(i); }
            let mut g: Vec<_> = g.into_iter().collect();
            g.sort_by_cached_key(|(ad, n)| (n.len() > 3, siralama(ad)));
            for (ad, n) in g {
                if n.len() > 3 {
                    let a = format!("grup/{}/{ad}", y.ad);
                    let ac = acik(&a);
                    ekle(&mut l, 3, &ad, SatirTur::Grup, a, Some(ac), Some(n.len().to_string()));
                    if ac { for i in n { ekle(&mut l, 4, &numarali(&self.s, i), SatirTur::Nesne(i), self.s.nesne[i as usize].kimlik.clone(), None, None); } }
                } else { for i in &n { let ad = if n.len() == 1 { self.s.nesne[*i as usize].ad.clone() } else { numarali(&self.s, *i) }; ekle(&mut l, 3, &ad, SatirTur::Nesne(*i), self.s.nesne[*i as usize].kimlik.clone(), None, None); } }
            }
        }
        l
    }
    fn agac(&mut self, c: &egui::Context, r: Rect) {
        let satirlar = self.satirlar();
        let secili = |t: &SatirTur| match (t, self.sec) { (SatirTur::Nesne(a), Secim::Nesne(b)) => *a == b, (SatirTur::Yer(a), Secim::Yer(b)) => *a == b, (SatirTur::Kisi(a), Secim::Kisi(b)) => *a == b, (SatirTur::Kamera, Secim::Kamera) | (SatirTur::Hava, Secim::Hava) | (SatirTur::Fener, Secim::Fener) => true, _ => false };
        // seçilenin üstündeki başlıklar da hafif boyanır
        let mut yol = HashSet::new();
        if let Some(i) = satirlar.iter().position(|s| secili(&s.tur)) { let mut d = satirlar[i].derin; for s in satirlar[..i].iter().rev() { if s.derin < d { d = s.derin; yol.insert(s.anahtar.clone()); } } }
        let mut tikla: Option<(SatirTur, bool)> = None;
        let (mut ac, mut gizle) = (None, None);
        Area::new(Id::unique("agac")).default_size(r.size()).fixed_pos(r.min).order(Order::Middle).constrain(false).show(c, |ui| {
            ui.set_width(r.width());
            ui.set_max_height(r.height());
            // arama
            let (k, _) = ui.allocate_exact_size(vec2(r.width().min(228.0), 26.0), Sense::hover());
            ui.painter().rect_filled(k, KOSE, SATIR);
            isaret(ui.painter(), Rect::from_center_size(k.left_center() + vec2(14.0, 0.0), vec2(13.0, 13.0)), Isaret::Ara, KISIK);
            let y = ui.put(Rect::from_min_max(k.min + vec2(25.0, 2.0), k.max - vec2(4.0, 2.0)), egui::TextEdit::singleline(&mut self.ara).hint_text("Nesne ara").frame(egui::Frame::NONE).font(yazi(14.0)).desired_width(f32::INFINITY));
            if y.has_focus() { ui.painter().rect_stroke(k, KOSE, Stroke::new(1.0, VURGU), StrokeKind::Inside); }
            ui.add_space(5.0);
            let git = std::mem::take(&mut self.kaydir_satira).then(|| satirlar.iter().position(|s| secili(&s.tur))).flatten();
            let mut sa = egui::ScrollArea::vertical().max_height(r.height() - 32.0).max_width(r.width()).auto_shrink([false, true]);
            if let Some(g) = git {
                let (y, h) = (g as f32 * (SATIR_BOY + 3.0), r.height() - 32.0);
                let simdi: f32 = ui.data(|d| d.get_temp(Id::unique("agac-kay"))).unwrap_or(0.0);
                if y < simdi + 20.0 || y > simdi + h - 50.0 { sa = sa.vertical_scroll_offset((y - h * 0.4).max(0.0)); }
            }
            let cik = sa.show_rows(ui, SATIR_BOY, satirlar.len(), |ui, aralik| {
                for s in &satirlar[aralik] {
                    let (tam, y) = ui.allocate_exact_size(vec2(r.width() - 8.0, SATIR_BOY), Sense::click());
                    let x = tam.min.x + s.derin as f32 * 14.0;
                    let sec = secili(&s.tur);
                    let gizli = matches!(s.tur, SatirTur::Nesne(i) if self.s.nesne[i as usize].don.gizli);
                    let oynadi = matches!(s.tur, SatirTur::Nesne(i) if self.s.nesne[i as usize].oynadi());
                    let not_en = s.not.as_ref().map_or(0.0, |n| 10.0 + n.len() as f32 * 7.2);
                    let renk = if sec { Color32::WHITE } else if gizli || s.anahtar.is_empty() { KISIK } else { YAZI };
                    let ol = ui.painter().layout_no_wrap(s.ad.clone(), yazi(14.0), renk);
                    let en = (24.0 + ol.size().x + 9.0 + not_en).min(tam.max.x - x);
                    let k = Rect::from_min_size(pos2(x, tam.min.y), vec2(en, SATIR_BOY));
                    let ustte = y.hovered() && c.pointer_hover_pos().is_some_and(|p| k.expand2(vec2(24.0, 2.0)).contains(p));
                    ui.painter().rect_filled(k, KOSE, if sec { SECILI } else if ustte { SATIR_USTU } else if yol.contains(&s.anahtar) { SATIR_YOL } else { SATIR });
                    let ik = Rect::from_center_size(k.left_center() + vec2(13.0, 0.0), vec2(13.0, 13.0));
                    match (&s.tur, s.acilir) { (_, Some(a)) => ok(ui.painter(), ik.center(), a, SOLUK), (SatirTur::Kamera, _) => isaret(ui.painter(), ik, Isaret::Kamera, renk), (SatirTur::Hava, _) => isaret(ui.painter(), ik, Isaret::Hava, renk), (SatirTur::Fener, _) => isaret(ui.painter(), ik, Isaret::Fener, renk), (SatirTur::Kisi(_), _) => isaret(ui.painter(), ik, Isaret::Kisi, renk), (SatirTur::KisiEkle, _) => isaret(ui.painter(), ik, Isaret::Arti, OYNAT), (SatirTur::Havada(_), _) => isaret(ui.painter(), ik, Isaret::Uyari, UYARI), (SatirTur::Baslik, _) => ok(ui.painter(), ik.center(), true, SOLUK), (SatirTur::Grup, _) => {} (_, _) => isaret(ui.painter(), ik, Isaret::Kutu, if oynadi && !sec { VURGU } else { renk.gamma_multiply(0.8) }) }
                    kisa_yazi(ui.painter(), k.left_center() + vec2(24.0, 0.0), Align2::LEFT_CENTER, &s.ad, 14.0, renk, en - 30.0 - not_en);
                    if let Some(n) = &s.not { ui.painter().text(k.right_center() - vec2(8.0, 0.0), Align2::RIGHT_CENTER, n, yazi(12.5), if matches!(s.tur, SatirTur::Havada(_)) { UYARI } else { KISIK }); }
                    if y.has_focus() { ui.painter().rect_stroke(k, KOSE, Stroke::new(1.0, OYNAT), StrokeKind::Inside); }
                    y.widget_info(|| egui::WidgetInfo::selected(egui::Role::TreeItem, true, sec, &s.ad));
                    // göz: gizle, göster
                    if let SatirTur::Nesne(i) = s.tur { if ustte || gizli {
                        let g = Rect::from_center_size(pos2((k.max.x + 13.0).min(tam.max.x - 8.0), k.center().y), vec2(20.0, SATIR_BOY));
                        let gy = ui.interact(g, Id::unique(("goz", i)), Sense::click());
                        isaret(ui.painter(), Rect::from_center_size(g.center(), vec2(15.0, 15.0)), if gizli { Isaret::GozKapali } else { Isaret::Goz }, if gy.hovered() { YAZI } else { SOLUK });
                        if gy.clicked() { gizle = Some(i); }
                    } }
                    if y.clicked() { let ok_mu = y.interact_pointer_pos().is_none_or(|p| p.x < k.min.x + 24.0); if s.acilir.is_some() && (ok_mu || !matches!(s.tur, SatirTur::Yer(_))) { ac = Some(s.anahtar.clone()); } else { tikla = Some((s.tur.clone(), false)); } }
                    if y.double_clicked() { tikla = Some((s.tur.clone(), true)); }
                }
            });
            ui.data_mut(|d| d.insert_temp(Id::unique("agac-kay"), cik.state.clamped_offset().y));
        });
        if let Some(a) = ac { if !self.acik.remove(&a) { if a == "havada" && self.havada.is_none() { self.tara = 2; } self.acik.insert(a); } }
        if let Some(i) = gizle { let mut d = self.s.nesne[i as usize].don; d.gizli = !d.gizli; self.donustur(i, d, false); }
        if let Some((t, cift)) = tikla {
            self.kirli = true;
            match t {
                SatirTur::Nesne(i) => { self.sec = Secim::Nesne(i); if cift { self.odakla(); } }
                SatirTur::Yer(y) => { self.sec = Secim::Yer(y); self.acik.insert(format!("yer/{}", self.s.yerler[y].ad)); if cift { self.odakla(); } }
                SatirTur::Kamera => self.sec = Secim::Kamera,
                SatirTur::Hava => self.sec = Secim::Hava,
                SatirTur::Fener => self.sec = Secim::Fener,
                SatirTur::Kisi(i) => { self.sec = Secim::Kisi(i); if cift { self.odakla(); } }
                SatirTur::KisiEkle => (self.kisi_sec, self.kisi_yeni) = (!self.kisi_sec, 2),
                SatirTur::Havada(i) => self.havadakine_git(i),
                _ => {}
            }
        }
    }

    // ---- sağ: ayarlar ----
    fn ayarlar(&mut self, c: &egui::Context, r: Rect) {
        Area::new(Id::unique("ayarlar")).default_size(r.size()).fixed_pos(r.min).order(Order::Middle).constrain(false).show(c, |ui| {
            egui::Frame::new().fill(PANEL).corner_radius(KOSE).show(ui, |ui| {
                ui.set_width(r.width());
                ui.set_max_height(r.height());
                ui.spacing_mut().item_spacing.y = 0.0;
                let yol = match self.sec { Secim::Yok => "Tuşlar".into(), Secim::Kamera => "Sahne  ›  Kamera".into(), Secim::Hava => "Sahne  ›  Hava ve ışık".into(), Secim::Fener => "Sahne  ›  Fener".into(), Secim::Kisi(i) => format!("Kişiler  ›  {}", self.z.c.kisi.get(i).map(kisiler::kisi_adi).unwrap_or_default()), Secim::Yer(y) => format!("Harita  ›  {}", self.s.yerler[y].baslik), Secim::Nesne(i) => format!("{}  ›  {}", self.s.yerler[self.s.nesne[i as usize].yer].baslik, self.s.nesne[i as usize].ad) };
                let (b, _) = ui.allocate_exact_size(vec2(r.width(), 32.0), Sense::hover());
                ui.painter().rect_filled(b, egui::CornerRadius { nw: 3, ne: 3, sw: 0, se: 0 }, PANEL_BAS);
                kisa_yazi(ui.painter(), b.left_center() + vec2(KENAR, 0.0), Align2::LEFT_CENTER, &yol, 14.0, YAZI, r.width() - 2.0 * KENAR);
                egui::ScrollArea::vertical().max_height(r.height() - 34.0).auto_shrink([false, true]).show(ui, |ui| {
                    ui.add_space(6.0);
                    match self.sec { Secim::Nesne(i) => self.nesne_ayar(ui, i), Secim::Yer(y) => self.yer_ayar(ui, y), Secim::Hava => self.hava_ayar(ui), Secim::Fener => self.fener_ayar(ui), Secim::Kisi(i) => self.kisi_ayar(ui, i), Secim::Kamera => self.kamera_ayar(ui), Secim::Yok => self.bos_ayar(ui) }
                    ui.add_space(10.0);
                });
            });
        });
    }
    /// Zamana bağlanabilen sayı satırı. Soldaki ‹◆›: bu ana kare koyar, siler, komşu kareye gider
    fn iz_satiri(&mut self, ui: &mut Ui, hedef: &str, ayar: &str, ad: &str, v: &mut f32, hiz: f32, ek: &str, aralik: Option<(f32, f32)>) -> bool {
        let (r, _) = ui.allocate_exact_size(vec2(ui.available_width(), OZ_BOY), Sense::hover());
        let iz = self.z.c.iz.get(hedef).and_then(|h| h.get(ayar));
        let t = self.z.t;
        let (var, burada) = (iz.is_some_and(|i| !i.0.is_empty()), iz.and_then(|i| i.0.iter().position(|k| (k.t - t).abs() < AYNI)));
        let once = iz.and_then(|i| i.0.iter().rev().find(|k| k.t < t - AYNI)).map(|k| k.t);
        let sonra = iz.and_then(|i| i.0.iter().find(|k| k.t > t + AYNI)).map(|k| k.t);
        let o = r.left_center() + vec2(KENAR + 12.0, 0.0);
        let d = ui.interact(Rect::from_center_size(o, vec2(13.0, 20.0)), ui.scope_id().with(("kare", hedef, ayar)), Sense::click()).on_hover_text(if burada.is_some() { "Bu andaki kareyi sil" } else { "Bu ana kare koy" });
        elmas(ui.painter(), o, 4.2, if d.hovered() { YAZI } else if var { SARI } else { KISIK }, burada.is_some());
        for (x, hed) in [(-11.0, once), (11.0, sonra)] {
            let y = ui.interact(Rect::from_center_size(o + vec2(x, 0.0), vec2(10.0, 20.0)), ui.scope_id().with(("komsu", hedef, ayar, x as i32)), if hed.is_some() { Sense::click() } else { Sense::hover() });
            let renk = if hed.is_none() { KISIK.gamma_multiply(if var { 0.9 } else { 0.55 }) } else if y.hovered() { YAZI } else { SARI };
            let s = x.signum() * 1.6;
            ui.painter().add(egui::Shape::line(vec![o + vec2(x - s, -3.2), o + vec2(x + s, 0.0), o + vec2(x - s, 3.2)], Stroke::new(1.3, renk)));
            if let (true, Some(h)) = (y.clicked(), hed) { self.z.t = h; self.zamani_uygula(); }
        }
        if d.clicked() { match burada { Some(i) => self.kare_sil(hedef, ayar, i), None => self.kare_koy(hedef, ayar) } }
        kisa_yazi(ui.painter(), r.left_center() + vec2(KENAR + 32.0, 0.0), Align2::LEFT_CENTER, ad, 14.0, SOLUK, 82.0);
        let degisti = sayi_alani(ui, Rect::from_min_max(pos2(r.min.x + KENAR + 118.0, r.min.y + 2.0), pos2(r.max.x - KENAR, r.max.y - 2.0)), v, hiz, ek, aralik, ad);
        degisti
    }
    fn nesne_ayar(&mut self, ui: &mut Ui, i: u32) {
        let c = ui.ctx().clone();
        let (h, n) = (self.s.nesne[i as usize].kimlik.clone(), self.s.nesne[i as usize].clone());
        if let Some(neden) = self.s.kilit(i) {
            egui::Frame::new().inner_margin(egui::Margin::symmetric(KENAR as i8, 4)).show(ui, |ui| ui.label(egui::RichText::new(neden).color(UYARI)));
            let k = n.konum();
            bilgi(ui, "konum", &format!("{:.2}, {:.2}, {:.2}", k.x, k.y, k.z), YAZI);
            let b = n.ust - n.alt;
            bilgi(ui, "boy", &format!("{:.2} × {:.2} × {:.2} m", b.x, b.y, b.z), YAZI);
            bilgi(ui, "adı", &n.kimlik, SOLUK);
            ui.add_space(8.0);
            ui.horizontal(|ui| { ui.add_space(KENAR); if ui.button("Yakından bak").on_hover_text("F").clicked() { self.odakla(); } });
            return;
        }
        let (mut d, a) = (n.don, n.ayak());
        let mut k = a + d.kaydir;
        let mut degisti = false;
        for (e, ad) in ["konum x", "konum y", "konum z"].iter().enumerate() { degisti |= self.iz_satiri(ui, &h, ["x", "y", "z"][e], ad, &mut k[e], 0.01, " m", None); }
        for (e, ad) in ["dönüş x", "dönüş y", "dönüş z"].iter().enumerate() { degisti |= self.iz_satiri(ui, &h, ["dx", "dy", "dz"][e], ad, &mut d.don[e], 0.5, "°", None); }
        degisti |= self.iz_satiri(ui, &h, "olcek", "ölçek", &mut d.olcek, 0.005, "", Some((0.05, 3.0)));
        if degisti {
            d.kaydir = k - a;
            d.olcek = d.olcek.clamp(0.01, 100.0);
            let surdur = c.input(|i| i.pointer.is_decidedly_dragging());
            let ilk = ui.data(|q| q.get_temp::<bool>(Id::unique("suruyor"))).unwrap_or(false);
            self.birak_zaman();
            self.donustur(i, d, surdur && ilk);
            ui.data_mut(|q| q.insert_temp(Id::unique("suruyor"), surdur));
        } else if !c.input(|i| i.pointer.primary_down()) { ui.data_mut(|q| q.insert_temp(Id::unique("suruyor"), false)); }
        ayrac(ui);
        let (p, u) = self.s.nesne[i as usize].kutu();
        let b = u - p;
        bilgi(ui, "boy", &format!("{:.2} × {:.2} × {:.2} m", b.x, b.y, b.z), YAZI);
        let bos = self.s.bosluk(i);
        bilgi(ui, "altında", &if bos < 0.002 { "boşluk yok".into() } else if bos >= 5.99 { "6 m'den fazla boşluk".into() } else { format!("{:.1} cm boşluk", bos * 100.0) }, if bos > 0.02 { UYARI } else { YAZI });
        bilgi(ui, "malzeme", &n.malzeme.iter().map(|m| self.s.malzeme[*m as usize].ad.trim_start_matches("k_")).collect::<Vec<_>>().join(", "), YAZI);
        bilgi(ui, "üçgen", &n.ucgen.to_string(), YAZI);
        bilgi(ui, "adı", &n.kimlik, SOLUK);
        ui.add_space(8.0);
        egui::Frame::new().inner_margin(egui::Margin::symmetric(KENAR as i8, 0)).show(ui, |ui| ui.horizontal_wrapped(|ui| {
            ui.spacing_mut().item_spacing = vec2(6.0, 6.0);
            if ui.button("Yere oturt").on_hover_text("G").clicked() { self.oturt(&c); }
            if ui.button("Yakından bak").on_hover_text("F").clicked() { self.odakla(); }
            if ui.button(if n.don.gizli { "Göster" } else { "Gizle" }).on_hover_text("Delete").clicked() { let mut d = self.s.nesne[i as usize].don; d.gizli = !d.gizli; self.donustur(i, d, false); }
            if n.oynadi() && ui.button("Asıl yerine al").clicked() { self.birak_zaman(); self.donustur(i, Donusum::default(), false); self.yeri_tara(i); }
        }));
    }
    fn yer_ayar(&mut self, ui: &mut Ui, y: usize) {
        let q = &self.s.yerler[y];
        bilgi(ui, "nesne", &q.nesneler.len().to_string(), YAZI);
        bilgi(ui, "oynatılan", &q.nesneler.iter().filter(|i| self.s.nesne[**i as usize].oynadi()).count().to_string(), YAZI);
        bilgi(ui, "yeri", &format!("{:.0}, {:.0}", q.orta.x, q.orta.z), YAZI);
        ui.add_space(8.0);
        ui.horizontal(|ui| { ui.add_space(KENAR); if ui.button("Oraya git").on_hover_text("F").clicked() { self.odakla(); } });
    }
    fn kamera_ayar(&mut self, ui: &mut Ui) {
        let mut k = self.k;
        let mut d = false;
        for (e, ad) in ["konum x", "konum y", "konum z"].iter().enumerate() { d |= self.iz_satiri(ui, KAMERA, ["x", "y", "z"][e], ad, &mut k.konum[e], 0.03, " m", None); }
        d |= self.iz_satiri(ui, KAMERA, "yon", "yön", &mut k.yon, 0.4, "°", None);
        d |= self.iz_satiri(ui, KAMERA, "egim", "eğim", &mut k.egim, 0.3, "°", Some((-89.0, 89.0)));
        d |= self.iz_satiri(ui, KAMERA, "aci", "görüş açısı", &mut k.aci, 0.2, "°", Some((10.0, 110.0)));
        if d { (k.egim, k.aci) = (k.egim.clamp(-89.0, 89.0), k.aci.clamp(5.0, 130.0)); self.k = k; self.kirli = true; }
        ayrac(ui);
        satir(ui, "uçuş hızı", |ui, r| { sayi_alani(ui, r, &mut self.hiz, 0.1, " m/sn", Some((0.3, 80.0)), "uçuş hızı"); });
        ui.add_space(8.0);
        ui.horizontal(|ui| { ui.add_space(KENAR); if ui.button("Bu ana kare koy").on_hover_text("K").clicked() { let c = ui.ctx().clone(); self.sec = Secim::Kamera; self.kareleri_koy(&c); } });
    }
    fn hava_ayar(&mut self, ui: &mut Ui) {
        self.hava_izleri(ui);
        ayrac(ui);
        let mut a = self.ayar;
        for (ad, v, u) in [("ıslaklık", &mut a.islak, 1.0), ("parlama", &mut a.parlama, 0.6), ("gren", &mut a.gren, 0.12)] { satir(ui, ad, |ui, r| { sayi_alani(ui, r, v, u * 0.004, "", Some((0.0, u)), ad); }); }
        satir(ui, "görüş", |ui, r| { sayi_alani(ui, r, &mut a.menzil, 1.0, " m", Some((30.0, 400.0)), "görüş"); });
        for (ad, v) in [("el feneri", &mut a.fener), ("lambalar", &mut a.lambalar), ("gölge", &mut a.golge)] { satir(ui, ad, |ui, r| { ui.put(Rect::from_min_size(r.min, vec2(24.0, r.height())), egui::Checkbox::without_text(v)); }); }
        if a != self.ayar { a.aydinlik = a.aydinlik.clamp(0.0, 1.0); a.menzil = a.menzil.clamp(20.0, 600.0); self.ayar = a; self.kirli = true; }
        ui.add_space(8.0);
        ui.horizontal(|ui| { ui.add_space(KENAR); if ui.button("Oyundaki gece").clicked() { self.ayar = Ayar::gece(); self.kirli = true; } if ui.button("Çalışma aydınlığı").clicked() { self.ayar = Ayar::default(); self.kirli = true; } });
    }
    fn bos_ayar(&mut self, ui: &mut Ui) {
        for (t, n) in KISAYOL { kisayol(ui, t, n); }
    }

    // ---- alt: zaman çizelgesi ----
    fn kare_sil(&mut self, h: &str, a: &str, i: usize) {
        if let Some(iz) = self.z.c.iz.get_mut(h).and_then(|x| x.get_mut(a)) { if i < iz.0.len() { iz.0.remove(i); } }
        self.z.c.temizle();
        self.z.sec = None;
        self.z.degisti = true;
    }
    fn cizelge(&mut self, c: &egui::Context, r: Rect) {
        const ETIKET: f32 = 176.0;
        const UST: f32 = 32.0;
        const CETVEL: f32 = 20.0;
        const IZ: f32 = 23.0;
        Area::new(Id::unique("zaman")).fixed_pos(r.min).order(Order::Middle).constrain(false).show(c, |ui| {
            let (tam, _) = ui.allocate_exact_size(r.size(), Sense::hover());
            let p = ui.painter().with_clip_rect(tam);
            p.rect_filled(tam, KOSE, PANEL);
            p.rect_filled(Rect::from_min_size(tam.min, vec2(tam.width(), UST)), egui::CornerRadius { nw: 3, ne: 3, sw: 0, se: 0 }, PANEL_BAS);
            let alan = Rect::from_min_max(tam.min + vec2(ETIKET, UST), tam.max);
            p.rect_filled(alan, 0, IZ_ZEMIN);
            // üst şerit
            let mut u = ui.new_child(egui::UiBuilder::new().max_rect(Rect::from_min_size(tam.min + vec2(8.0, 1.0), vec2(tam.width() - 16.0, UST - 2.0))).layout(egui::Layout::left_to_right(egui::Align::Center)));
            for (i, ip) in [(Isaret::Basa, "Başa al"), (if self.z.oynuyor { Isaret::Dur } else { Isaret::Oynat }, "Oynat, durdur (Boşluk)")] {
                let (k, y) = u.allocate_exact_size(vec2(26.0, 24.0), Sense::click());
                isaret(u.painter(), Rect::from_center_size(k.center(), vec2(13.0, 13.0)), i, if y.hovered() { Color32::WHITE } else { YAZI });
                let y = y.on_hover_text(ip);
                if y.clicked() { if i == Isaret::Basa { self.z.t = 0.0; self.z.ilk = 0.0; self.zamani_uygula(); } else { self.oynat(); } }
            }
            u.add_space(4.0);
            self.sahne_secici(&mut u);
            u.add_space(4.0);
            u.label(egui::RichText::new(sure_yaz(self.z.t)).color(OYNAT));
            u.label(egui::RichText::new("/").color(KISIK));
            let mut sure = self.z.c.sure;
            if u.add(egui::DragValue::new(&mut sure).speed(0.1).range(1.0..=3600.0).suffix(" sn").max_decimals(1)).on_hover_text("Toplam süre").changed() { self.z.c.sure = sure; self.z.degisti = true; }
            u.add_space(6.0);
            if u.button("Kare koy").on_hover_text("Seçili nesnenin, seçim yoksa kameranın yeri bu ana yazılır (K)").clicked() { let c = c.clone(); self.kareleri_koy(&c); }
            self.video_dugmesi(&mut u);
            if !self.z.asil.is_empty() && u.button("Önizlemeyi bırak").on_hover_text("Nesneler asıl yerlerine döner (Esc)").clicked() { self.birak_zaman(); }
            u.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                let (k, y) = ui.allocate_exact_size(vec2(26.0, 24.0), Sense::click());
                if y.hovered() { ui.painter().rect_filled(k, KOSE, SATIR_USTU); }
                ok(ui.painter(), k.center(), true, if y.hovered() { Color32::WHITE } else { YAZI });
                y.widget_info(|| egui::WidgetInfo::labeled(egui::Role::Button, true, "Çizelgeyi gizle"));
                if y.on_hover_text("Gizle (Z)").clicked() { self.panel_degis(2); }
                if ui.available_width() > 130.0 { ui.label(egui::RichText::new("Zaman çizelgesi").color(SOLUK)); }
            });

            // cetvel: fareyle tutup sürüklenir, tekerlekle yakınlaşır
            self.z.en = self.z.en.clamp(1.0, self.z.c.sure * 1.5 + 2.0);
            self.z.ilk = self.z.ilk.clamp(0.0, (self.z.c.sure * 1.1 - self.z.en * 0.2).max(0.0));
            let (ilk, en) = (self.z.ilk, self.z.en);
            let (x0, genis) = (alan.min.x + 12.0, alan.width() - 24.0);
            let xe = |t: f32| x0 + (t - ilk) / en * genis;
            let te = |x: f32| ilk + (x - x0) / genis * en;
            let cet = Rect::from_min_size(alan.min, vec2(alan.width(), CETVEL));
            let adim = [0.1, 0.25, 0.5, 1.0, 2.0, 5.0, 10.0, 15.0, 30.0, 60.0, 120.0, 300.0, 600.0].into_iter().find(|a| a / en * genis > 58.0).unwrap_or(1200.0);
            let pa = p.with_clip_rect(alan);
            pa.rect_filled(Rect::from_min_max(pos2(xe(self.z.c.sure), alan.min.y), alan.max), 0, Color32::from_black_alpha(70));
            let mut i = (ilk / adim).floor() as i32;
            while i as f32 * adim < ilk + en * 1.05 {
                let x = xe(i as f32 * adim);
                if i >= 0 { pa.line_segment([pos2(x, alan.min.y + CETVEL), pos2(x, alan.max.y)], Stroke::new(1.0, CIZGI.gamma_multiply(0.6))); pa.text(pos2(x + 3.0, cet.center().y), Align2::LEFT_CENTER, sure_kisa(i as f32 * adim), yazi(12.0), KISIK); }
                i += 1;
            }
            let cy = ui.interact(cet, Id::unique("cetvel"), Sense::click_and_drag());
            if let (true, Some(f)) = (cy.dragged() || cy.clicked() || cy.is_pointer_button_down_on(), cy.interact_pointer_pos()) { self.z.oynuyor = false; self.z.t = te(f.x).clamp(0.0, self.z.c.sure); self.zamani_uygula(); }

            // izler
            let hedefler: Vec<(String, String, Vec<(String, String)>)> = {
                let ad = |h: &str| if h == KAMERA { "Kamera".to_string() } else if let Some(a) = self.sahne_adi(h) { a } else { self.s.bul(h).map_or_else(|| format!("{h} (yok)"), |i| numarali(&self.s, i)) };
                let mut l: Vec<String> = self.z.c.iz.keys().cloned().collect();
                for k in &self.z.c.kisi { if !k.poz.is_empty() && !l.contains(&k.hedef()) { l.push(k.hedef()); } }
                l.sort_by_key(|h| (h != KAMERA, !h.starts_with("kisi/"), h != FENER && h != HAVA, h.clone()));
                l.iter().map(|h| { let t: &[(&str, &str)] = if h == KAMERA { &KAMERA_IZ } else { Self::sahne_izleri(h).unwrap_or(&NESNE_IZ) }; (h.clone(), ad(h), t.iter().filter(|(a, _)| self.z.c.iz.get(h).is_some_and(|z| z.contains_key(*a))).map(|(a, b)| (a.to_string(), b.to_string())).collect()) }).collect()
            };
            let govde = Rect::from_min_max(pos2(tam.min.x, alan.min.y + CETVEL), tam.max);
            if hedefler.is_empty() { p.text(pos2(alan.center().x, govde.center().y), Align2::CENTER_CENTER, "Kamerayı bir yere uçur, K'ye bas.\nZamanı ilerlet, başka yere uç, yine K.\nBoşluk'a basınca kamera o yolu gezer.", yazi(14.0), SOLUK); }
            let mut ek = ui.new_child(egui::UiBuilder::new().max_rect(govde).layout(egui::Layout::top_down(egui::Align::Min)));
            let mut sil = None;
            let mut tut: Option<(String, String, usize, f32)> = None;
            egui::ScrollArea::vertical().id_salt("izler").auto_shrink([false, false]).show(&mut ek, |ui| {
                ui.spacing_mut().item_spacing.y = 0.0;
                for (h, ad, izler) in &hedefler {
                    let kapali = self.acik.contains(&format!("iz-kapali/{h}"));
                    let (s, y) = ui.allocate_exact_size(vec2(tam.width(), IZ), Sense::click());
                    if y.clicked() && y.interact_pointer_pos().is_some_and(|f| f.x < alan.min.x) { let a = format!("iz-kapali/{h}"); if !self.acik.remove(&a) { self.acik.insert(a); } }
                    let sp = ui.painter().clone();
                    ok(&sp, s.left_center() + vec2(18.0, 0.0), !kapali, SOLUK);
                    kisa_yazi(&sp, s.left_center() + vec2(30.0, 0.0), Align2::LEFT_CENTER, ad, 14.0, YAZI, ETIKET - 40.0);
                    let ap = sp.with_clip_rect(alan.intersect(ui.clip_rect()));
                    for a in izler { for k in &self.z.c.iz[h][&a.0].0 { elmas(&ap, pos2(xe(k.t), s.center().y), 4.0, VURGU_KOYU, false); } }
                    if kapali { continue; }
                    // kişinin pozları: her biri sonrakine kadar sürer
                    if let Some(i) = self.z.c.kisi.iter().position(|k| k.hedef() == *h && !k.poz.is_empty()) {
                        let (s, _) = ui.allocate_exact_size(vec2(tam.width(), IZ), Sense::hover());
                        ui.painter().text(pos2(tam.min.x + ETIKET - 14.0, s.center().y), Align2::RIGHT_CENTER, "poz", yazi(13.5), SOLUK);
                        let l = self.z.c.kisi[i].poz.clone();
                        for (j, k) in l.iter().enumerate() {
                            let (x, son) = (xe(k.t), l.get(j + 1).map_or(xe(self.z.c.sure), |n| xe(n.t)));
                            let r = Rect::from_x_y_ranges(x..=(son - 2.0).max(x + 6.0), s.shrink2(vec2(0.0, 3.5)).y_range());
                            let y = ui.interact(r.intersect(alan.expand(6.0)), Id::unique(("poz", h, j)), Sense::click_and_drag());
                            ap.rect_filled(r, 2, if y.hovered() { VURGU_KOYU } else { SECILI.gamma_multiply(0.75) });
                            kisa_yazi(&ap, r.left_center() + vec2(6.0, 0.0), Align2::LEFT_CENTER, kisiler::poz_adi(&k.ad), 12.5, YAZI, r.width() - 10.0);
                            if y.clicked() { self.z.t = k.t; self.zamani_uygula(); }
                            if let (true, Some(f)) = (y.dragged_by(PointerButton::Primary), y.interact_pointer_pos()) { if j > 0 {
                                let (a, b) = (l[j - 1].t + 0.05, l.get(j + 1).map_or(self.z.c.sure, |n| n.t - 0.05));
                                if a <= b { self.z.c.kisi[i].poz[j].t = ((te(f.x) * 100.0).round() / 100.0).clamp(a, b); (self.z.degisti, self.kirli) = (true, true); }
                            } }
                            y.context_menu(|ui| if ui.button("Pozu sil").clicked() { if j < self.z.c.kisi[i].poz.len() { self.z.c.kisi[i].poz.remove(j); } (self.z.degisti, self.kirli) = (true, true); ui.close(); });
                        }
                    }
                    for (a, aad) in izler {
                        let (s, _) = ui.allocate_exact_size(vec2(tam.width(), IZ), Sense::hover());
                        ui.painter().text(pos2(tam.min.x + ETIKET - 14.0, s.center().y), Align2::RIGHT_CENTER, aad, yazi(13.5), SOLUK);
                        let iz = self.z.c.iz[h][a].0.clone();
                        for w in iz.windows(2) { if w[0].g != Gecis::Bekle && (w[0].v - w[1].v).abs() > 1e-5 { ap.rect_filled(Rect::from_x_y_ranges(xe(w[0].t)..=xe(w[1].t), s.center().y - 1.5..=s.center().y + 1.5), 0, VURGU_KOYU); } }
                        for (i, k) in iz.iter().enumerate() {
                            let o = pos2(xe(k.t), s.center().y);
                            if o.x < alan.min.x - 6.0 || o.x > alan.max.x + 6.0 { continue; }
                            let y = ui.interact(Rect::from_center_size(o, vec2(14.0, IZ)), Id::unique(("k", h, a, i)), Sense::click_and_drag());
                            let sec = self.z.sec.as_ref() == Some(&(h.clone(), a.clone(), i));
                            let renk = if sec { Color32::WHITE } else if y.hovered() { OYNAT } else { VURGU };
                            if k.g == Gecis::Bekle { ap.rect_filled(Rect::from_center_size(o, vec2(8.5, 8.5)), 0, renk); } else { elmas(&ap, o, if y.hovered() || sec { 5.6 } else { 4.8 }, renk, true); }
                            if y.clicked() || y.drag_started() { self.z.sec = Some((h.clone(), a.clone(), i)); }
                            if y.clicked() { self.z.t = k.t; self.zamani_uygula(); }
                            if let (true, Some(f)) = (y.dragged_by(PointerButton::Primary), y.interact_pointer_pos()) { tut = Some((h.clone(), a.clone(), i, te(f.x))); }
                            y.context_menu(|ui| {
                                for (g, ad) in [(Gecis::Yumusak, "Yumuşak geç"), (Gecis::Duz, "Düz geç"), (Gecis::Bekle, "Sonraki kareye kadar bekle")] { if ui.selectable_label(k.g == g, ad).clicked() { if let Some(q) = self.z.c.iz.get_mut(h).and_then(|x| x.get_mut(a)).and_then(|x| x.0.get_mut(i)) { q.g = g; self.z.degisti = true; } ui.close(); } }
                                ui.separator();
                                if ui.button("Sil").clicked() { sil = Some((h.clone(), a.clone(), i)); ui.close(); }
                            });
                        }
                    }
                }
            });
            if let Some((h, a, i, t)) = tut {
                // komşusunu geçmez; oynatma çizgisine yapışır
                let iz = &mut self.z.c.iz.get_mut(&h).unwrap().get_mut(&a).unwrap().0;
                let (alt, ust) = (if i > 0 { iz[i - 1].t + 0.02 } else { 0.0 }, iz.get(i + 1).map_or(self.z.c.sure, |k| k.t - 0.02));
                let t = if (xe(t) - xe(self.z.t)).abs() < 6.0 { self.z.t } else { (t * 100.0).round() / 100.0 };
                if alt <= ust { iz[i].t = t.clamp(alt, ust); self.z.degisti = true; }
            }
            if let Some((h, a, i)) = sil { self.kare_sil(&h, &a, i); }
            // yakınlaştırma ve kaydırma
            if ui.rect_contains_pointer(alan) {
                let (d, ctrl, f) = c.input(|i| (i.smooth_scroll_delta(), i.modifiers.command || i.modifiers.shift, i.pointer.hover_pos()));
                let ustunde = f.is_some_and(|f| cet.contains(f));
                let z = c.input(|i| i.zoom_delta());
                if z != 1.0 || (ustunde && d.y != 0.0) { let o = f.map_or(self.z.t, |f| te(f.x)); let k = if z != 1.0 { 1.0 / z } else { (-d.y * 0.004).exp() }; let y = (en * k).clamp(1.0, self.z.c.sure * 1.5 + 2.0); self.z.ilk = (o - (o - ilk) * y / en).max(0.0); self.z.en = y; }
                else if d.x != 0.0 || (ctrl && d.y != 0.0) { self.z.ilk = (ilk - (d.x + if ctrl { d.y } else { 0.0 }) / genis * en).max(0.0); }
            }
            // oynatma çizgisi
            let x = xe(self.z.t);
            if x >= alan.min.x {
                pa.line_segment([pos2(x, alan.min.y + 4.0), pos2(x, alan.max.y)], Stroke::new(1.5, OYNAT));
                pa.add(egui::Shape::convex_polygon(vec![pos2(x - 5.0, alan.min.y + 1.0), pos2(x + 5.0, alan.min.y + 1.0), pos2(x + 5.0, alan.min.y + 9.0), pos2(x, alan.min.y + 15.0), pos2(x - 5.0, alan.min.y + 9.0)], OYNAT, Stroke::NONE));
            }
        });
    }

    /// Çizelge kapalıyken altta duran küçük sekme
    fn cizelge_sekmesi(&mut self, c: &egui::Context, r: Rect) {
        let en = 156.0;
        Area::new(Id::unique("zaman-sekme")).fixed_pos(pos2(r.center().x - en / 2.0, r.max.y - 26.0)).order(Order::Middle).constrain(false).show(c, |ui| {
            let (k, y) = ui.allocate_exact_size(vec2(en, 26.0), Sense::click());
            let renk = if y.hovered() { Color32::WHITE } else { SOLUK };
            ui.painter().rect_filled(k, egui::CornerRadius { nw: 4, ne: 4, sw: 0, se: 0 }, if y.hovered() { SATIR_USTU } else { PANEL_BAS });
            let o = k.left_center() + vec2(17.0, 0.0);
            ui.painter().add(egui::Shape::line(vec![o + vec2(-3.6, 1.8), o + vec2(0.0, -1.9), o + vec2(3.6, 1.8)], Stroke::new(1.5, renk)));
            ui.painter().text(k.left_center() + vec2(31.0, 0.0), Align2::LEFT_CENTER, "Zaman çizelgesi", yazi(14.0), renk);
            y.widget_info(|| egui::WidgetInfo::labeled(egui::Role::Button, true, "Zaman çizelgesini aç"));
            if y.on_hover_text("Aç (Z)").clicked() { self.panel_degis(2); }
        });
    }

    // ---- köşeler, bildirim, yardım ----
    fn koseler(&mut self, c: &egui::Context, r: Rect) {
        Area::new(Id::unique("sol-ust")).fixed_pos(r.min + vec2(KENAR, KENAR)).order(Order::Foreground).show(c, |ui| { ui.horizontal(|ui| {
            let (k, y) = ui.allocate_exact_size(vec2(30.0, 30.0), Sense::click());
            ui.painter().rect_filled(k, KOSE, Color32::BLACK);
            ui.painter().image(self.logo.id(), k, Rect::from_min_max(pos2(0.2, 0.2), pos2(0.8, 0.8)), Color32::WHITE);
            y.widget_info(|| egui::WidgetInfo::labeled(egui::Role::Button, true, "Bagaj Motoru"));
            if y.on_hover_text(concat!("Bagaj Motoru ", env!("CARGO_PKG_VERSION"))).clicked() { self.yardim ^= true; }
            if dugme(ui, Isaret::Agac, self.panel[0], "Nesneler").clicked() { self.panel_degis(0); }
            if dugme(ui, Isaret::Hayalet, false, "Hayalet gibi gez (F2)").clicked() { let c = ui.ctx().clone(); self.hayalet_degis(&c); }
        }); });
        let n = 6.0;
        Area::new(Id::unique("sag-ust")).fixed_pos(pos2(r.max.x - KENAR - n * 30.0 - (n - 1.0) * 6.0, r.min.y + KENAR)).order(Order::Foreground).show(c, |ui| { ui.horizontal(|ui| {
            let gece = self.ayar.aydinlik < 0.5;
            if dugme(ui, if gece { Isaret::Gunes } else { Isaret::Ay }, false, if gece { "Aydınlat (L)" } else { "Oyundaki gece (L)" }).clicked() { self.gece_degis(); }
            let degisti = self.duz.degisti || self.z.degisti;
            let k = dugme(ui, Isaret::Kaydet, false, "Kaydet (Ctrl+S)");
            if degisti { ui.painter().circle_filled(k.rect.right_top() + vec2(-6.0, 6.0), 3.2, UYARI); }
            if k.clicked() { let c = ui.ctx().clone(); self.kaydet(&c); }
            if dugme(ui, Isaret::Paket, self.paket_acik, "Paketle: itch.io, exe, Linux").clicked() { self.paket_acik ^= true; }
            if dugme(ui, Isaret::Yardim, self.yardim, "Tuşlar (F1)").clicked() { self.yardim ^= true; }
            if dugme(ui, Isaret::Zaman, self.panel[2], "Zaman çizelgesi (Z)").clicked() { self.panel_degis(2); }
            if dugme(ui, Isaret::Ayar, self.panel[1], "Ayarlar").clicked() { self.panel_degis(1); }
        }); });
    }
    /// Oyunu dışarı çıkarma penceresi. İş arka planda yürür, düzenleyici donmaz
    fn paket_penceresi(&mut self, c: &egui::Context) {
        while let Some(h) = self.paket.as_ref().and_then(|p| p.try_recv().ok()) {
            match h {
                Paket::Haber(s) => self.paket_son = Some((s, true)),
                Paket::Bitti(r) => { self.paket = None; self.paket_acik = true; self.paket_son = Some(match r { Ok(s) => (format!("Hazır: motor/cikti/{}  ({:.0} MB){}", s.yol.file_name().unwrap_or_default().to_string_lossy(), s.boy as f64 / 1048576.0, s.not.iter().map(|n| format!("\nDikkat: {n}")).collect::<String>()), s.not.is_empty()), Err(e) => (e.to_string(), false) }); }
            }
        }
        if self.paket.is_some() { c.request_repaint_after(std::time::Duration::from_millis(120)); }
        if !self.paket_acik { return; }
        Area::new(Id::unique("paket")).anchor(Align2::CENTER_CENTER, vec2(0.0, 0.0)).order(Order::Foreground).show(c, |ui| {
            egui::Frame::new().fill(PANEL).stroke(Stroke::new(1.0, CIZGI)).corner_radius(KOSE).inner_margin(egui::Margin::symmetric(18, 16)).show(ui, |ui| {
                ui.set_width(400.0);
                ui.label(egui::RichText::new("Oyunu paketle").size(17.0));
                ui.add_space(8.0);
                let suruyor = self.paket.is_some();
                ui.add_enabled_ui(!suruyor, |ui| for (t, ad, ne) in [(paketle::Tur::Itch, "itch.io için zip", "sayfaya yüklenir, tarayıcıda oynanır"), (paketle::Tur::Windows, "Windows için exe", "tek dosya, çift tıkla açılır"), (paketle::Tur::Linux, "Linux için program", "tek dosya")] {
                    ui.horizontal(|ui| {
                        if ui.add(egui::Button::new(ad).min_size(vec2(152.0, 28.0))).clicked() { self.paketle(t, ui.ctx()); }
                        ui.label(egui::RichText::new(ne).color(SOLUK));
                    });
                });
                if self.duz.degisti { ui.add_space(4.0); ui.label(egui::RichText::new("Kaydedilmemiş düzeltmeler pakete girmez; önce kaydet.").color(UYARI)); }
                if let Some((s, iyi)) = &self.paket_son { ui.add_space(8.0); ui.horizontal(|ui| { if suruyor { ui.spinner(); } ui.add(egui::Label::new(egui::RichText::new(s).color(if *iyi { YAZI } else { UYARI })).wrap()); }); }
                ui.add_space(12.0);
                ui.horizontal(|ui| {
                    if ui.button("Klasörü aç").clicked() { let k = paketle::klasor(&self.s.kok); let _ = std::fs::create_dir_all(&k); paketle::klasoru_ac(&k); }
                    if ui.button("Kapat").clicked() { self.paket_acik = false; }
                });
            });
        });
    }
    fn paketle(&mut self, t: paketle::Tur, c: &egui::Context) {
        let (g, a) = std::sync::mpsc::channel();
        let (kok, c) = (self.s.kok.clone(), c.clone());
        self.paket = Some(a);
        self.paket_son = Some(("Başlıyor".into(), true));
        std::thread::spawn(move || {
            let r = paketle::paketle(&kok, t, &|s| { let _ = g.send(Paket::Haber(s)); c.request_repaint(); });
            let _ = g.send(Paket::Bitti(r));
            c.request_repaint();
        });
    }
    fn haber(&mut self, c: &egui::Context, r: Rect) {
        let Some((s, iyi, t)) = self.bildirim.clone() else { return };
        let gecen = c.input(|i| i.time) - t;
        let sure = if iyi { 3.2 } else { 9.0 };
        if gecen > sure { self.bildirim = None; return; }
        c.request_repaint_after(std::time::Duration::from_secs_f64((sure - gecen).max(0.05)));
        Area::new(Id::unique("haber")).anchor(Align2::CENTER_TOP, vec2(0.0, KENAR)).order(Order::Tooltip).interactable(false).show(c, |ui| {
            egui::Frame::new().fill(PANEL_BAS).stroke(Stroke::new(1.0, if iyi { VURGU_KOYU } else { UYARI })).corner_radius(KOSE).inner_margin(egui::Margin::symmetric(14, 7)).show(ui, |ui| { ui.set_max_width(r.width() * 0.5); ui.label(s); });
        });
    }
    fn yardim_penceresi(&mut self, c: &egui::Context) {
        if !self.yardim { return; }
        Area::new(Id::unique("yardim")).anchor(Align2::CENTER_CENTER, vec2(0.0, 0.0)).order(Order::Foreground).show(c, |ui| {
            egui::Frame::new().fill(PANEL).stroke(Stroke::new(1.0, CIZGI)).corner_radius(KOSE).inner_margin(egui::Margin::symmetric(6, 12)).show(ui, |ui| {
                ui.set_width(430.0);
                ui.spacing_mut().item_spacing.y = 0.0;
                ui.horizontal(|ui| {
                    ui.add_space(KENAR);
                    let (k, _) = ui.allocate_exact_size(vec2(58.0, 58.0), Sense::hover());
                    ui.painter().rect_filled(k, KOSE, Color32::BLACK);
                    ui.painter().image(self.logo.id(), k, Rect::from_min_max(pos2(0.12, 0.12), pos2(0.88, 0.88)), Color32::WHITE);
                    ui.add_space(8.0);
                    ui.label(egui::RichText::new(concat!("Bagaj Motoru ", env!("CARGO_PKG_VERSION"))).size(18.0));
                });
                ui.add_space(8.0);
                for (t, n) in KISAYOL.iter().chain(KISAYOL_EK) { kisayol(ui, t, n); }
                ui.add_space(8.0);
                ui.vertical_centered(|ui| if ui.button("Kapat").clicked() { self.yardim = false; });
            });
        });
    }
    fn hayalet_yazisi(&self, c: &egui::Context) {
        Area::new(Id::unique("hayalet")).anchor(Align2::CENTER_BOTTOM, vec2(0.0, -14.0)).order(Order::Tooltip).interactable(false).show(c, |ui| {
            egui::Frame::new().fill(PANEL_BAS.gamma_multiply(0.8)).corner_radius(KOSE).inner_margin(egui::Margin::symmetric(14, 6)).show(ui, |ui| {
                let k = self.k.konum;
                let y = self.s.yerler.iter().filter(|y| y.ad != "arazi" && y.ad != "arabalar" && y.ad != "kopru").min_by(|a, b| a.orta.distance(k).total_cmp(&b.orta.distance(k)));
                let y = y.filter(|y| y.orta.distance(k) < y.r + 14.0).map_or("Orman".into(), |y| y.baslik.clone());
                ui.label(egui::RichText::new(format!("{y}   ·   {:.1} m/sn   ·   WASD uç, Boşluk yüksel, C alçal, Shift hızlan, tekerlek hız, L gece, T fener, F2 çık", self.hiz)).color(YAZI));
            });
        });
    }
}

const KISAYOL: &[(&str, &str)] = &[("Sol tık", "nesne ya da kişi seç"), ("Çift tık, F", "yakından bak"), ("Sağ tık basılı", "çevreye bak; WASD ile uç"), ("Orta tuş", "yana kaydır"), ("Tekerlek", "yaklaş, uzaklaş"), ("F2", "hayalet gibi gez"), ("N", "sıradaki havada duran"), ("G", "yere oturt"), ("L", "gece, aydınlık"), ("Ctrl+S", "kaydet")];
const KISAYOL_EK: &[(&str, &str)] = &[("Oku tutup çek", "o yönde taşı; Ctrl ile 10 cm adım"), ("Turkuaz kare", "yerde serbestçe taşı"), ("Delete", "nesneyi gizle, kişiyi sil"), ("Ctrl+Z, Ctrl+Y", "geri al, yinele"), ("Z", "zaman çizelgesini aç, gizle"), ("K", "bu ana kare koy"), ("Boşluk", "oynat, durdur"), ("T", "el feneri"), ("Esc", "seçimi bırak")];

/// Bir yazı kutusuna yazılıyor mu: o sırada harf tuşları kısayol sayılmaz
fn yaziyor(c: &egui::Context) -> bool {
    c.memory(|m| m.focused()).is_some_and(|i| egui::TextEdit::load_state(c, i).is_some())
}
fn kisayol(ui: &mut Ui, t: &str, n: &str) {
    let (r, _) = ui.allocate_exact_size(vec2(ui.available_width(), OZ_BOY), Sense::hover());
    kisa_yazi(ui.painter(), r.left_center() + vec2(KENAR, 0.0), Align2::LEFT_CENTER, t, 14.0, SARI, 116.0);
    kisa_yazi(ui.painter(), r.left_center() + vec2(KENAR + 118.0, 0.0), Align2::LEFT_CENTER, n, 14.0, YAZI, r.width() - 136.0);
}
fn satir(ui: &mut Ui, ad: &str, f: impl FnOnce(&mut Ui, Rect)) {
    let (r, _) = ui.allocate_exact_size(vec2(ui.available_width(), OZ_BOY), Sense::hover());
    kisa_yazi(ui.painter(), r.left_center() + vec2(KENAR, 0.0), Align2::LEFT_CENTER, ad, 14.0, SOLUK, 112.0);
    f(ui, Rect::from_min_max(pos2(r.min.x + KENAR + 118.0, r.min.y + 2.0), pos2(r.max.x - KENAR, r.max.y - 2.0)));
}
fn bilgi(ui: &mut Ui, ad: &str, d: &str, renk: Color32) {
    satir(ui, ad, |ui, r| { kisa_yazi(ui.painter(), r.left_center() + vec2(5.0, 0.0), Align2::LEFT_CENTER, d, 14.0, renk, r.width() - 5.0); });
}
fn ayrac(ui: &mut Ui) {
    let (r, _) = ui.allocate_exact_size(vec2(ui.available_width(), 13.0), Sense::hover());
    ui.painter().line_segment([r.left_center() + vec2(KENAR, 0.0), r.right_center() - vec2(KENAR, 0.0)], Stroke::new(1.0, CIZGI));
}
/// Sürüklenen ya da tıklanıp yazılan sayı. Aralığı varsa doluluğu arkasında görünür
fn sayi_alani(ui: &mut Ui, r: Rect, v: &mut f32, hiz: f32, ek: &str, aralik: Option<(f32, f32)>, ad: &str) -> bool {
    ui.painter().rect_filled(r, KOSE, Color32::from_rgb(29, 32, 37));
    if let Some((a, b)) = aralik { let k = ((*v - a) / (b - a)).clamp(0.0, 1.0); ui.painter().rect_filled(Rect::from_min_max(r.min, pos2(r.min.x + r.width() * k, r.max.y)), KOSE, Color32::from_rgb(36, 74, 84)); }
    let once = *v;
    let y = ui.scope_builder(egui::UiBuilder::new().max_rect(r).layout(egui::Layout::top_down_justified(egui::Align::LEFT)), |ui| {
        ui.spacing_mut().interact_size.y = r.height();
        ui.spacing_mut().button_padding = vec2(7.0, 0.0);
        let w = &mut ui.visuals_mut().widgets;
        for w in [&mut w.inactive, &mut w.hovered, &mut w.active] { (w.weak_bg_fill, w.bg_fill) = (Color32::TRANSPARENT, Color32::TRANSPARENT); }
        ui.add(egui::DragValue::new(v).speed(hiz).max_decimals(2).suffix(ek).update_while_editing(false))
    }).inner;
    y.widget_info(|| egui::WidgetInfo::drag_value(true, once as f64));
    let _ = ad;
    if !v.is_finite() { *v = once; }
    y.changed() && *v != once
}

fn kok_ad(ad: &str) -> String {
    ad.trim_end_matches(|c: char| c.is_ascii_digit() || c == ' ').to_string()
}
fn numarali(s: &Sahne, i: u32) -> String {
    let n = &s.nesne[i as usize];
    format!("{} {}", n.ad, n.kimlik.rsplit_once('-').map_or("", |k| k.1))
}
/// Türkçe harf sırası
fn siralama(s: &str) -> Vec<u32> {
    const L: &str = "abcçdefgğhıijklmnoöprsştuüvyz";
    s.to_lowercase().chars().map(|c| L.chars().position(|x| x == c).map_or(c as u32 + 100, |i| i as u32)).collect()
}
fn sure_yaz(t: f32) -> String {
    format!("{}:{:05.2}", (t / 60.0) as u32, t % 60.0)
}
fn sure_kisa(t: f32) -> String {
    if t < 60.0 { let s = format!("{t:.2}"); format!("{} sn", s.trim_end_matches('0').trim_end_matches('.')) } else { format!("{}:{:02}", (t / 60.0) as u32, (t % 60.0).round() as u32) }
}
fn parcaya(p: Pos2, a: Pos2, b: Pos2) -> f32 {
    let (v, w) = (b - a, p - a);
    let t = (w.dot(v) / v.length_sq().max(1e-6)).clamp(0.0, 1.0);
    p.distance(a + v * t)
}
/// Kameradan çıkan ışının, `o` noktasından geçen eksene (3: yatay düzleme) en yakın olduğu nokta
fn eksende(g: Vec3, v: Vec3, o: Vec3, e: usize) -> Vec3 {
    if e == 3 { let t = (o.y - g.y) / v.y; return if t > 0.0 { g + v * t } else { Vec3::NAN }; }
    let a = Vec3::AXES[e];
    let (w, b) = (o - g, a.dot(v));
    let k = 1.0 - b * b;
    if k < 1e-4 { return Vec3::NAN; }
    o + a * ((b * v.dot(w) - a.dot(w)) / k)
}

impl eframe::App for Duzenleyici {
    fn ui(&mut self, ui: &mut Ui, f: &mut eframe::Frame) {
        let c = ui.ctx().clone();
        if self.z.oynuyor {
            self.z.t += c.input(|i| i.stable_dt).min(0.1);
            if self.z.t >= self.z.c.sure { self.z.t = self.z.c.sure; self.z.oynuyor = false; }
            self.zamani_uygula();
            c.request_repaint();
        }
        if self.tara > 0 { self.tara -= 1; if self.tara == 0 { self.havada = Some(self.s.havada_hepsi().into_iter().filter(|h| !h.yakin).collect()); self.havada_sira = usize::MAX - 1; } c.request_repaint(); }
        self.tuslar(&c);
        let r = ui.max_rect();
        if r.width() < 60.0 || r.height() < 60.0 { return; } // simge durumuna küçültülmüş pencere
        self.dunya(ui);
        if let (None, Some(rs), Some(g)) = (self.doku, f.wgpu_render_state(), self.cizer.hedef()) { self.doku = Some(rs.renderer.write().register_native_texture(&self.dev, g, wgpu::FilterMode::Linear)); }
        if let Some(d) = self.doku { ui.painter().image(d, r, Rect::from_min_max(pos2(0.0, 0.0), pos2(1.0, 1.0)), Color32::WHITE); }
        self.isaretler(ui, r);
        if self.hayalet { self.hayalet_yazisi(&c); } else {
            let alt = if self.panel[2] { (r.height() * 0.32).clamp(150.0, 330.0) } else { 0.0 };
            let (sol, sag) = (if self.panel[0] { 262.0 } else { 0.0 }, if self.panel[1] { 312.0 } else { 0.0 });
            let ustu = KENAR + 30.0 + 10.0;
            self.koseler(&c, r);
            if self.panel[0] { self.agac(&c, Rect::from_min_size(r.min + vec2(KENAR, ustu), vec2(sol, r.height() - ustu - KENAR))); }
            if self.panel[1] { self.ayarlar(&c, Rect::from_min_size(pos2(r.max.x - KENAR - sag, r.min.y + ustu), vec2(sag, r.height() - ustu - KENAR))); }
            if self.panel[2] { let x = r.min.x + KENAR + if sol > 0.0 { sol + 8.0 } else { 0.0 }; let xs = r.max.x - KENAR - if sag > 0.0 { sag + 8.0 } else { 0.0 }; if xs - x > 420.0 { self.cizelge(&c, Rect::from_min_max(pos2(x, r.max.y - KENAR - alt), pos2(xs, r.max.y - KENAR))); } }
            if !self.panel[2] { self.cizelge_sekmesi(&c, r); }
            self.yardim_penceresi(&c);
            self.paket_penceresi(&c);
            self.kisi_penceresi(&c);
        }
        self.haber(&c, r);
        if self.kirli { c.request_repaint(); } // panelde yapılan değişiklik hemen çizilsin
        // kaydedilmemiş iş varken pencere sormadan kapanmaz
        if c.input(|i| i.viewport().close_requested()) && (self.duz.degisti || self.z.degisti) && !self.cikis { c.send_viewport_cmd(ViewportCommand::CancelClose); self.cikis = true; self.hayalet = false; }
        if self.cikis && (self.duz.degisti || self.z.degisti) {
            egui::Modal::new(Id::unique("cikis")).show(&c, |ui| {
                ui.set_width(330.0);
                ui.label("Kaydedilmemiş düzeltmeler var.");
                ui.add_space(10.0);
                ui.horizontal(|ui| {
                    if ui.button("Kaydet ve çık").clicked() { let c = ui.ctx().clone(); self.kaydet(&c); if !self.duz.degisti { c.send_viewport_cmd(ViewportCommand::Close); } else { self.cikis = false; } }
                    if ui.button("Kaydetmeden çık").clicked() { self.duz.degisti = false; self.z.degisti = false; ui.ctx().send_viewport_cmd(ViewportCommand::Close); }
                    if ui.button("Vazgeç").clicked() { self.cikis = false; }
                });
            });
        }
    }
}

const LOGO: &[u8] = include_bytes!("../../ikon/logo.png");

/// Dünya yüklenene kadar görünen pencere; hata olursa ne olduğunu yazar
pub struct Acilis {
    kok: Result<PathBuf, Hata>,
    kare: u32,
    logo: egui::TextureHandle,
    ic: Option<Result<Box<Duzenleyici>, Hata>>,
}
impl Acilis {
    pub fn yeni(cc: &eframe::CreationContext, kok: Result<PathBuf, Hata>) -> Self {
        tema::kur(&cc.egui_ctx);
        let r = image::load_from_memory(LOGO).map(|r| r.to_rgba8()).unwrap_or_else(|_| image::RgbaImage::new(1, 1));
        let logo = cc.egui_ctx.load_texture("logo", egui::ColorImage::from_rgba_unmultiplied([r.width() as usize, r.height() as usize], r.as_raw()), egui::TextureOptions::LINEAR.with_mipmap_mode(Some(egui::TextureFilter::Linear)));
        Self { kok, kare: 0, logo, ic: None }
    }
}
impl eframe::App for Acilis {
    fn ui(&mut self, ui: &mut Ui, f: &mut eframe::Frame) {
        match &mut self.ic {
            Some(Ok(d)) => return d.ui(ui, f),
            Some(Err(e)) => { let s = format!("Dünya açılamadı\n\n{e}"); ui.painter().text(ui.max_rect().center(), Align2::CENTER_CENTER, s, yazi(16.0), YAZI); return; }
            None => {}
        }
        let r = ui.max_rect();
        let b = (r.height() * 0.62).min(560.0);
        ui.painter().rect_filled(r, 0, Color32::BLACK);
        ui.painter().image(self.logo.id(), Rect::from_center_size(r.center() - vec2(0.0, 26.0), vec2(b, b)), Rect::from_min_max(pos2(0.0, 0.0), pos2(1.0, 1.0)), Color32::WHITE);
        ui.painter().text(pos2(r.center().x, r.center().y + b * 0.5), Align2::CENTER_CENTER, "Harita açılıyor", yazi(16.0), SOLUK);
        self.kare += 1;
        if self.kare > 2 {
            let r = self.kok.clone().and_then(|k| f.wgpu_render_state().ok_or_else(|| Hata::yeni("ekran kartı bulunamadı")).and_then(|r| Duzenleyici::yeni(r, &k, self.logo.clone())));
            self.ic = Some(r.map(Box::new));
        }
        ui.ctx().request_repaint();
    }
}

pub fn ac(kok: Result<PathBuf, Hata>) -> Result<(), Hata> {
    let ayar = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default().with_title("Bagaj Motoru").with_app_id("bagaj-motor").with_icon(eframe::icon_data::from_png_bytes(include_bytes!("../../ikon/motor.png")).unwrap_or_default()).with_inner_size([1500.0, 900.0]).with_min_inner_size([900.0, 560.0]),
        renderer: eframe::Renderer::Wgpu,
        ..Default::default()
    };
    eframe::run_native("bagaj-motor", ayar, Box::new(|cc| Ok(Box::new(Acilis::yeni(cc, kok))))).or_else(|e| baska_yol(&e.to_string()))
}
/// Ekran kartının bir yolu açılmazsa program öbür yollarla yeniden başlar: Vulkan, DirectX 12, OpenGL
fn baska_yol(neden: &str) -> Result<(), Hata> {
    const YOLLAR: [&str; 3] = ["vulkan", "dx12", "gl"];
    let n: usize = std::env::var("BAGAJ_YOL").ok().and_then(|s| s.parse().ok()).unwrap_or(0);
    let Some(y) = YOLLAR.get(n) else { return Err(Hata::yeni(format!("pencere açılamadı: {neden}"))) };
    let p = std::env::current_exe().map_err(|e| Hata::yeni(format!("pencere açılamadı: {e}")))?;
    let d = std::process::Command::new(p).args(std::env::args_os().skip(1)).env("WGPU_BACKEND", y).env("BAGAJ_YOL", (n + 1).to_string()).status().map_err(|e| Hata::yeni(format!("pencere açılamadı: {e}")))?;
    if d.success() { Ok(()) } else { Err(Hata::yeni(format!("pencere açılamadı: {neden}"))) }
}

#[cfg(test)]
mod sinama {
    use super::*;
    #[test]
    fn ok_cekilince_nesne_yalniz_o_eksende_gider() {
        let (g, o) = (Vec3::new(0.0, 2.0, 6.0), Vec3::new(0.0, 1.0, 0.0));
        for e in 0..3 {
            let hedef = o + Vec3::AXES[e] * 1.5;
            let p = eksende(g, (hedef - g).normalize(), o, e);
            assert!((p - hedef).length() < 1e-3, "{e}: {p}");
        }
        let p = eksende(g, (Vec3::new(2.0, 1.0, -1.0) - g).normalize(), o, 3);
        assert!((p - Vec3::new(2.0, 1.0, -1.0)).length() < 1e-3);
        assert!(!eksende(g, Vec3::Y, o, 3).is_finite()); // gökyüzüne bakarken yere değmez
    }
    #[test]
    fn adlar_ve_sureler() {
        assert_eq!(kok_ad("Mezar taşı 3"), "Mezar taşı");
        let mut l = vec!["Şişe", "Çuval", "Sandık", "Cam", "İskele", "Isıtıcı"];
        l.sort_by_cached_key(|s| siralama(s));
        assert_eq!(l, ["Cam", "Çuval", "Isıtıcı", "İskele", "Sandık", "Şişe"]);
        assert_eq!((sure_yaz(75.5), sure_kisa(0.25), sure_kisa(90.0)), ("1:15.50".into(), "0.25 sn".into(), "1:30".into()));
    }
}
