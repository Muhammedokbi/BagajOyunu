//! Düzenleyicinin görünüşü: koyu, yarı saydam paneller, turkuaz vurgu. Bütün ölçü ve renkler burada.

use eframe::egui::{self, Align2, Color32, CornerRadius, FontData, FontDefinitions, FontFamily, FontId, Pos2, Rect, Response, Sense, Shape, Stroke, StrokeKind, Ui, Vec2, epaint, pos2, vec2};

pub const PANEL: Color32 = Color32::from_rgba_premultiplied(35, 38, 44, 242);
pub const PANEL_BAS: Color32 = Color32::from_rgba_premultiplied(28, 30, 35, 245);
pub const IZ_ZEMIN: Color32 = Color32::from_rgba_premultiplied(24, 26, 30, 245);
pub const SATIR: Color32 = Color32::from_rgba_premultiplied(24, 26, 30, 226);
pub const SATIR_USTU: Color32 = Color32::from_rgba_premultiplied(44, 48, 55, 240);
pub const SATIR_YOL: Color32 = Color32::from_rgba_premultiplied(18, 40, 45, 236);
pub const SECILI: Color32 = Color32::from_rgb(31, 88, 100);
pub const VURGU: Color32 = Color32::from_rgb(65, 173, 165);
pub const VURGU_KOYU: Color32 = Color32::from_rgb(42, 104, 101);
pub const OYNAT: Color32 = Color32::from_rgb(38, 200, 224);
pub const YAZI: Color32 = Color32::from_rgb(226, 229, 233);
pub const SOLUK: Color32 = Color32::from_rgb(150, 156, 165);
pub const KISIK: Color32 = Color32::from_rgb(108, 114, 124);
pub const SARI: Color32 = Color32::from_rgb(196, 172, 62);
pub const UYARI: Color32 = Color32::from_rgb(240, 150, 84);
pub const CIZGI: Color32 = Color32::from_rgb(52, 56, 64);
pub const EKSEN: [Color32; 3] = [Color32::from_rgb(232, 86, 78), Color32::from_rgb(120, 196, 88), Color32::from_rgb(82, 142, 240)];

pub const SATIR_BOY: f32 = 24.0;
pub const OZ_BOY: f32 = 27.0;
pub const KENAR: f32 = 12.0;
pub const KOSE: CornerRadius = CornerRadius::same(3);

pub fn yazi(b: f32) -> FontId {
    FontId::new(b, FontFamily::Proportional)
}

pub fn kur(c: &egui::Context) {
    let mut f = FontDefinitions::default();
    f.font_data.insert("barlow".into(), FontData::from_static(include_bytes!("../yazi/barlow-500.ttf")).into());
    f.font_data.insert("barlow-ek".into(), FontData::from_static(include_bytes!("../yazi/barlow-500-ext.ttf")).into());
    let l = f.families.entry(FontFamily::Proportional).or_default();
    l.insert(0, "barlow".into());
    l.insert(1, "barlow-ek".into());
    c.set_fonts(f);
    c.set_theme(egui::Theme::Dark);
    c.all_styles_mut(|s| {
        s.spacing.item_spacing = vec2(6.0, 3.0);
        s.spacing.button_padding = vec2(9.0, 4.0);
        s.spacing.interact_size = vec2(20.0, 22.0);
        s.spacing.scroll = egui::style::ScrollStyle { bar_width: 6.0, floating_width: 3.0, dormant_background_opacity: 0.0, active_background_opacity: 0.0, interact_background_opacity: 0.0, dormant_handle_opacity: 0.0, active_handle_opacity: 0.45, interact_handle_opacity: 0.8, ..egui::style::ScrollStyle::floating() };
        for (_, f) in s.text_styles.iter_mut() { f.size = 14.0; }
        s.interaction.selectable_labels = false;
        let v = &mut s.visuals;
        v.override_text_color = Some(YAZI);
        v.panel_fill = Color32::BLACK;
        v.window_fill = PANEL;
        v.window_stroke = Stroke::new(1.0, CIZGI);
        v.menu_corner_radius = KOSE;
        v.extreme_bg_color = Color32::from_rgb(20, 22, 26);
        v.selection.bg_fill = SECILI;
        v.selection.stroke = Stroke::new(1.0, YAZI);
        for (w, z) in [(&mut v.widgets.inactive, Color32::from_rgb(48, 52, 60)), (&mut v.widgets.hovered, Color32::from_rgb(60, 66, 76)), (&mut v.widgets.active, SECILI), (&mut v.widgets.open, Color32::from_rgb(60, 66, 76))] {
            (w.bg_fill, w.weak_bg_fill, w.bg_stroke, w.corner_radius, w.expansion) = (z, z, Stroke::NONE, KOSE, 0.0);
        }
        v.widgets.hovered.bg_stroke = Stroke::new(1.0, Color32::from_rgb(84, 92, 104));
    });
}

/// Çizgiyle çizilen işaretler: hiçbir yazı tipine bağlı değil
#[derive(Clone, Copy, PartialEq)]
pub enum Isaret { Agac, Ayar, Zaman, Kaydet, Paket, Yardim, Hayalet, Kutu, Kamera, Hava, Goz, GozKapali, Oynat, Dur, Basa, Ay, Gunes, Uyari, Ara, Kisi, Fener, Arti }

pub fn isaret(p: &egui::Painter, r: Rect, i: Isaret, renk: Color32) {
    let (o, b) = (r.center(), r.width().min(r.height()) / 2.0);
    let k = Stroke::new(1.35, renk);
    let n = |x: f32, y: f32| pos2(o.x + x * b, o.y + y * b);
    let ciz = |l: &[(f32, f32)]| { p.add(Shape::line(l.iter().map(|(x, y)| n(*x, *y)).collect(), k)); };
    let kapali = |l: &[(f32, f32)]| { p.add(Shape::closed_line(l.iter().map(|(x, y)| n(*x, *y)).collect(), k)); };
    match i {
        Isaret::Agac => { for (x, y) in [(-0.8, -0.65), (-0.2, 0.0), (-0.2, 0.65)] { ciz(&[(x + 0.25, y), (0.85, y)]); } ciz(&[(-0.8, -0.65), (-0.62, -0.65)]); ciz(&[(-0.7, -0.4), (-0.7, 0.65), (-0.25, 0.65)]); ciz(&[(-0.7, 0.0), (-0.25, 0.0)]); }
        Isaret::Ayar => { for (y, x) in [(-0.6, 0.35), (0.0, -0.35), (0.6, 0.15)] { ciz(&[(-0.85, y), (0.85, y)]); p.circle(n(x, y), b * 0.2, YAZI_KOYU, k); } }
        Isaret::Zaman => { ciz(&[(-0.85, 0.35), (0.85, 0.35)]); for x in [-0.6, 0.0, 0.55] { elmas(p, n(x, 0.35), b * 0.24, renk, true); } ciz(&[(0.0, -0.8), (0.0, 0.05)]); ciz(&[(-0.25, -0.8), (0.25, -0.8)]); }
        Isaret::Kaydet => { kapali(&[(-0.7, -0.7), (0.45, -0.7), (0.7, -0.45), (0.7, 0.7), (-0.7, 0.7)]); ciz(&[(-0.35, -0.7), (-0.35, -0.25), (0.3, -0.25), (0.3, -0.7)]); ciz(&[(-0.4, 0.7), (-0.4, 0.15), (0.4, 0.15), (0.4, 0.7)]); }
        Isaret::Paket => { kapali(&[(-0.75, -0.3), (0.0, -0.65), (0.75, -0.3), (0.75, 0.5), (0.0, 0.85), (-0.75, 0.5)]); ciz(&[(-0.75, -0.3), (0.0, 0.05), (0.75, -0.3)]); ciz(&[(0.0, 0.05), (0.0, 0.85)]); ciz(&[(-0.38, -0.48), (0.37, -0.12), (0.37, 0.2)]); }
        Isaret::Yardim => { p.text(o, Align2::CENTER_CENTER, "?", yazi(b * 1.9), renk); }
        Isaret::Hayalet => { let mut l = vec![(-0.6, 0.75), (-0.6, -0.1)]; l.extend((0..=8).map(|a| { let a = std::f32::consts::PI * (1.0 + a as f32 / 8.0); (a.cos() * 0.6, -0.1 + a.sin() * 0.62) })); l.extend([(0.6, 0.75), (0.3, 0.5), (0.0, 0.75), (-0.3, 0.5)]); kapali(&l); for x in [-0.22, 0.22] { p.circle_filled(n(x, -0.12), b * 0.1, renk); } }
        Isaret::Kutu => { kapali(&[(0.0, -0.75), (0.72, -0.38), (0.72, 0.38), (0.0, 0.75), (-0.72, 0.38), (-0.72, -0.38)]); ciz(&[(-0.72, -0.38), (0.0, 0.0), (0.72, -0.38)]); ciz(&[(0.0, 0.0), (0.0, 0.75)]); }
        Isaret::Kamera => { kapali(&[(-0.8, -0.45), (0.3, -0.45), (0.3, 0.45), (-0.8, 0.45)]); ciz(&[(0.3, -0.1), (0.82, -0.42), (0.82, 0.42), (0.3, 0.1)]); }
        Isaret::Hava => { ciz(&[(-0.75, 0.15), (-0.5, -0.2), (-0.15, -0.2), (0.05, -0.55), (0.45, -0.4), (0.55, -0.1), (0.8, 0.15), (-0.75, 0.15)]); for x in [-0.4, 0.05, 0.5] { ciz(&[(x, 0.4), (x - 0.12, 0.75)]); } }
        Isaret::Goz | Isaret::GozKapali => { let y = |s: f32| (0..=10).map(move |a| { let x = -0.85 + a as f32 * 0.17; (x, s * 0.5 * (1.0 - (x / 0.85) * (x / 0.85))) }); ciz(&y(-1.0).collect::<Vec<_>>()); ciz(&y(1.0).collect::<Vec<_>>()); if i == Isaret::Goz { p.circle_filled(o, b * 0.22, renk); } else { ciz(&[(-0.6, 0.65), (0.6, -0.65)]); } }
        Isaret::Oynat => { p.add(Shape::convex_polygon(vec![n(-0.5, -0.7), n(0.75, 0.0), n(-0.5, 0.7)], renk, Stroke::NONE)); }
        Isaret::Dur => { for x in [-0.38, 0.38] { p.rect_filled(Rect::from_center_size(n(x, 0.0), vec2(b * 0.42, b * 1.4)), 0, renk); } }
        Isaret::Basa => { p.add(Shape::convex_polygon(vec![n(0.65, -0.7), n(-0.45, 0.0), n(0.65, 0.7)], renk, Stroke::NONE)); p.rect_filled(Rect::from_center_size(n(-0.62, 0.0), vec2(b * 0.24, b * 1.4)), 0, renk); }
        Isaret::Ay => { let y = |r: f32, ox: f32, a0: f32, a1: f32| (0..=12).map(move |i| { let a = a0 + (a1 - a0) * i as f32 / 12.0; (ox + a.cos() * r, a.sin() * r) }); let mut l: Vec<_> = y(0.78, 0.0, -1.0, -5.28).collect(); l.extend(y(0.68, 0.36, -4.56, -1.72)); kapali(&l); }
        Isaret::Gunes => { p.circle_stroke(o, b * 0.38, k); for a in 0..8 { let a = a as f32 * std::f32::consts::FRAC_PI_4; ciz(&[(a.cos() * 0.6, a.sin() * 0.6), (a.cos() * 0.88, a.sin() * 0.88)]); } }
        Isaret::Uyari => { kapali(&[(0.0, -0.75), (0.8, 0.65), (-0.8, 0.65)]); ciz(&[(0.0, -0.25), (0.0, 0.2)]); p.circle_filled(n(0.0, 0.43), b * 0.09, renk); }
        Isaret::Kisi => { p.circle_stroke(n(0.0, -0.45), b * 0.34, k); ciz(&[(-0.62, 0.8), (-0.55, 0.3), (-0.3, 0.08), (0.3, 0.08), (0.55, 0.3), (0.62, 0.8)]); }
        Isaret::Fener => { kapali(&[(-0.85, -0.2), (-0.1, -0.2), (0.15, -0.42), (0.15, 0.42), (-0.1, 0.2), (-0.85, 0.2)]); for (y, z) in [(-0.3, -0.62), (0.0, 0.0), (0.3, 0.62)] { ciz(&[(0.4, y), (0.88, z)]); } }
        Isaret::Arti => { ciz(&[(-0.7, 0.0), (0.7, 0.0)]); ciz(&[(0.0, -0.7), (0.0, 0.7)]); }
        Isaret::Ara => { p.circle_stroke(n(-0.15, -0.15), b * 0.5, k); ciz(&[(0.22, 0.22), (0.75, 0.75)]); }
    }
}
const YAZI_KOYU: Color32 = Color32::from_rgb(28, 30, 35);

pub fn elmas(p: &egui::Painter, o: Pos2, b: f32, renk: Color32, dolu: bool) {
    let l = vec![o - vec2(b, 0.0), o - vec2(0.0, b), o + vec2(b, 0.0), o + vec2(0.0, b)];
    if dolu { p.add(Shape::convex_polygon(l, renk, Stroke::NONE)); } else { p.add(Shape::closed_line(l, Stroke::new(1.2, renk))); }
}
pub fn ok(p: &egui::Painter, o: Pos2, acik: bool, renk: Color32) {
    let l = if acik { vec![o + vec2(-3.6, -1.8), o + vec2(0.0, 1.9), o + vec2(3.6, -1.8)] } else { vec![o + vec2(-1.8, -3.6), o + vec2(1.9, 0.0), o + vec2(-1.8, 3.6)] };
    p.add(Shape::line(l, Stroke::new(1.5, renk)));
}

/// Köşedeki kare düğmeler
pub fn dugme(ui: &mut Ui, i: Isaret, acik: bool, ipucu: &str) -> Response {
    let (r, c) = ui.allocate_exact_size(Vec2::splat(30.0), Sense::click());
    c.widget_info(|| egui::WidgetInfo::selected(egui::Role::Button, true, acik, ipucu));
    let z = if acik { SECILI } else if c.hovered() { SATIR_USTU } else { PANEL_BAS };
    ui.painter().rect_filled(r, KOSE, z);
    if c.has_focus() { ui.painter().rect_stroke(r, KOSE, Stroke::new(1.0, OYNAT), StrokeKind::Inside); }
    isaret(ui.painter(), r.shrink(8.0), i, if acik || c.hovered() { YAZI } else { SOLUK });
    c.on_hover_text(ipucu)
}

/// Yazıyı genişliğe sığdırır; sığmazsa sonuna … koyar
pub fn kisa_yazi(p: &egui::Painter, o: Pos2, hiza: Align2, s: &str, b: f32, renk: Color32, en: f32) -> Rect {
    let mut is = epaint::text::LayoutJob::simple_singleline(s.into(), yazi(b), renk);
    is.wrap = epaint::text::TextWrapping::truncate_at_width(en.max(8.0));
    let g = p.layout_job(is);
    let r = hiza.anchor_size(o, g.size());
    p.galley(r.min, g, renk);
    r
}
