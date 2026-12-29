//! Dünyayı ekran kartıyla çizer (wgpu: Vulkan, DirectX 12, Metal). Pencere bilmez; düzenleyici de komut satırı da bunu kullanır.

use crate::{
    Hata,
    dunya::Malzeme,
    kamera::Kamera,
    kisi::{Iskelet, KisiAn, KisiModel, KisiParca},
    model::Kose,
    sahne::{Cizim, Kopya, Sahne, Tur, satir},
};
use bytemuck::{Pod, Zeroable};
use glam::{Mat4, Vec3, Vec4};
use std::{cell::Cell, collections::HashMap};
use wgpu::util::DeviceExt;

/// Çizilen resmin biçimi: değerler ekrana hazır (sRGB eğrisi uygulanmış)
pub const HEDEF: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;
const HDR: wgpu::TextureFormat = wgpu::TextureFormat::Rgba16Float;
const DERIN: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;
const ORNEK: u32 = 4;
const GOLGE: u32 = 3072;
const GOLGE_YARICAP: f32 = 40.0;
/// kameraya uzaklık: huzme geçişi bunu okur
const UZAK: wgpu::TextureFormat = wgpu::TextureFormat::R16Float;
const FENER: u32 = 1536;
const CATI: u32 = 1024;
const CATI_YARICAP: f32 = 24.0;
const DAMLA: f32 = 9000.0;
const SICRA: usize = 1400;
/// ayağının altı karartılan en çok kişi
const KISI: usize = 8;
const LAMBA: usize = 64;
const KADEME: usize = 5;

/// Görünüm ayarları
#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
#[serde(default)]
pub struct Ayar {
    /// 0 oyundaki gece, 1 çalışma aydınlığı
    pub aydinlik: f32,
    pub fener: bool,
    pub lambalar: bool,
    pub sis: f32,
    pub islak: f32,
    pub pozlama: f32,
    pub parlama: f32,
    pub gren: f32,
    /// metre; bundan uzağı çizilmez
    pub menzil: f32,
    pub golge: bool,
    /// 0 kuru, 1 sağanak
    pub yagmur: f32,
    /// fenerin ve lambaların siste görünen ışığı
    pub huzme: f32,
    /// 0 yok, 1 çaktığı an
    pub simsek: f32,
    /// lambaların ve ışıyan yüzeylerin gücü: 0 elektrik kesik, 1 yanıyor. Ateş buna bakmaz
    pub lamba: f32,
}
impl Default for Ayar {
    fn default() -> Self {
        Self { aydinlik: 1.0, fener: false, lambalar: true, sis: 1.0, islak: 0.6, pozlama: 1.0, parlama: 0.10, gren: 0.012, menzil: 170.0, golge: true, yagmur: 0.0, huzme: 1.0, simsek: 0.0, lamba: 1.0 }
    }
}
impl Ayar {
    pub fn gece() -> Self {
        Self { aydinlik: 0.0, fener: true, islak: 1.0, parlama: 0.14, gren: 0.03, menzil: 110.0, yagmur: 0.6, ..Self::default() }
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Gorunum {
    pub kamera: Kamera,
    pub ayar: Ayar,
    pub zaman: f32,
    pub secili: Option<u32>,
    pub uzerinde: Option<u32>,
    /// kameradan ayrı duran fener; yoksa kameranın elindedir
    pub fener: Option<Fener>,
    /// kameranın hızı (m/sn): yağmur çizgileri ona göre eğilir
    pub hiz: Vec3,
}
impl Gorunum {
    pub fn yeni(kamera: Kamera, ayar: Ayar, zaman: f32) -> Self { Self { kamera, ayar, zaman, secili: None, uzerinde: None, fener: None, hiz: Vec3::ZERO } }
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Fener {
    pub yer: Vec3,
    pub yon: Vec3,
    /// 1 oyundaki el feneri kadar
    pub guc: f32,
    /// kamerayı tutanın elinde mi; ayrı duran fener biraz daha güçlüdür
    pub elde: bool,
}
impl Fener {
    /// Kamerayı tutanın sağ elindeki fener
    pub fn elde(k: &Kamera) -> Self { Self { yer: k.konum + k.sag() * 0.16 - Vec3::Y * 0.14, yon: k.ileri(), guc: 1.0, elde: true } }
}

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct KareU {
    vp: [f32; 16],
    ters_vp: [f32; 16],
    golge_vp: [f32; 16],
    fener_vp: [f32; 16],
    cati_vp: [f32; 16],
    goz: [f32; 4],
    ay_yon: [f32; 4],
    ay_renk: [f32; 4],
    ust: [f32; 4],
    alt: [f32; 4],
    gok_ust: [f32; 4],
    gok_ufuk: [f32; 4],
    sis: [f32; 4],
    sis2: [f32; 4],
    fener_yer: [f32; 4],
    fener_yon: [f32; 4],
    fener_renk: [f32; 4],
    boy: [f32; 4],
    secim: [u32; 4],
    hava: [f32; 4],
    kam_hiz: [f32; 4],
    kisi: [[f32; 4]; KISI],
    lamba: [[f32; 8]; LAMBA],
}
/// Kameraya dönük küçük parıltı: yere vuran damla, parlayan göz
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct Parca {
    yer: [f32; 3],
    boy: f32,
    renk: [f32; 3],
    tur: f32,
    ek: [f32; 4],
}
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct MalzemeU {
    renk: [f32; 4],
    isima: [f32; 4],
    a: [f32; 4],
    olcek: [f32; 4],
    b: [f32; 4],
    tur: [u32; 4],
}
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct NesneU {
    m: [f32; 12],
    bayrak: [u32; 4],
}
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct SonU {
    a: [f32; 4],
    b: [f32; 4],
}

struct Hedefler {
    en: u32,
    boy: u32,
    renk: wgpu::TextureView,
    derin: wgpu::TextureView,
    cozulen: wgpu::TextureView,
    uzak: wgpu::TextureView,
    uzak_coz: wgpu::TextureView,
    /// yarım boy huzme: ham ve yumuşatılmış; geçişlerin bağları
    huzme: [wgpu::TextureView; 2],
    huzme_bag: [wgpu::BindGroup; 3],
    son_doku: wgpu::Texture,
    son: wgpu::TextureView,
    /// parlama kademeleri: görünüm, küçültme bağı, yayma bağı
    kademe: Vec<(wgpu::TextureView, wgpu::BindGroup, Option<wgpu::BindGroup>)>,
    son_bag: wgpu::BindGroup,
    son_ayar: wgpu::Buffer,
}

struct Boru {
    opak: wgpu::RenderPipeline,
    opak_cift: wgpu::RenderPipeline,
    yaprak: wgpu::RenderPipeline,
    saydam: wgpu::RenderPipeline,
    gok: wgpu::RenderPipeline,
    golge: wgpu::RenderPipeline,
    golge_kes: wgpu::RenderPipeline,
    kucult: wgpu::RenderPipeline,
    yay: wgpu::RenderPipeline,
    son: wgpu::RenderPipeline,
    yagmur: wgpu::RenderPipeline,
    parca: wgpu::RenderPipeline,
    huzme: wgpu::RenderPipeline,
    huzme_yay: wgpu::RenderPipeline,
    huzme_ekle: wgpu::RenderPipeline,
}

/// Bir ışığın gördüğü derinlik. Dünya `sabit`e bir kez çizilir; kişiler her karede onun kopyasına eklenir
struct Harita {
    sabit: wgpu::Texture,
    sabit_g: wgpu::TextureView,
    doku: wgpu::Texture,
    gorunum: wgpu::TextureView,
    kare: wgpu::Buffer,
    bag: wgpu::BindGroup,
    anahtar: Cell<Option<[i32; 8]>>,
    /// kopyada kişi çizili mi
    kisili: Cell<bool>,
}
impl Harita {
    fn yeni(dev: &wgpu::Device, ad: &str, boy: u32, duzen: &wgpu::BindGroupLayout, nesne: &wgpu::Buffer) -> Self {
        let d = |ek| gorunum(dev, ad, boy, boy, DERIN, 1, ek);
        let (sabit, doku) = (d(wgpu::TextureUsages::COPY_SRC), d(wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST));
        let kare = kare_tampon(dev);
        let bag = dev.create_bind_group(&wgpu::BindGroupDescriptor { label: Some(ad), layout: duzen, entries: &[wgpu::BindGroupEntry { binding: 0, resource: kare.as_entire_binding() }, wgpu::BindGroupEntry { binding: 1, resource: nesne.as_entire_binding() }] });
        Self { sabit_g: sabit.create_view(&Default::default()), gorunum: doku.create_view(&Default::default()), sabit, doku, kare, bag, anahtar: Cell::new(None), kisili: Cell::new(false) }
    }
}
fn kare_tampon(dev: &wgpu::Device) -> wgpu::Buffer {
    dev.create_buffer(&wgpu::BufferDescriptor { label: Some("kare"), size: size_of::<KareU>() as u64, usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false })
}

/// Aynı modeli paylaşan kişilerin değişmeyen verisi
struct KisiKalip {
    model: KisiModel,
    indis: wgpu::Buffer,
    malzeme: Vec<wgpu::BindGroup>,
}
struct KisiTampon {
    ad: String,
    kose: wgpu::Buffer,
    kopya: wgpu::Buffer,
    alt: Vec3,
    ust: Vec3,
    ayak: Vec3,
    goz: [Vec3; 2],
    parilti: f32,
}

pub struct Cizer {
    boru: Boru,
    kose: wgpu::Buffer,
    indis: wgpu::Buffer,
    kopya: wgpu::Buffer,
    nesne: wgpu::Buffer,
    kare: wgpu::Buffer,
    kare_bag: wgpu::BindGroup,
    ay: Harita,
    fener: Harita,
    cati: Harita,
    malzeme: Vec<wgpu::BindGroup>,
    cift: Vec<bool>,
    son_duzen: wgpu::BindGroupLayout,
    son_orn: wgpu::Sampler,
    malzeme_duzen: wgpu::BindGroupLayout,
    huzme_duzen: wgpu::BindGroupLayout,
    doku_orn: wgpu::Sampler,
    bos: [wgpu::TextureView; 2],
    kalip: HashMap<String, KisiKalip>,
    kisi_doku: HashMap<String, wgpu::TextureView>,
    kisi: Vec<KisiTampon>,
    parca: wgpu::Buffer,
    hedef: Option<Hedefler>,
    surum: i32,
    /// son karede çizilen parça ve üçgen sayısı
    pub sayac: (usize, usize),
}

fn doku_oku(yol: &std::path::Path) -> Result<image::RgbaImage, Hata> {
    let b = std::fs::read(yol).map_err(|e| Hata::yeni(format!("{} okunamadı: {e}", yol.display())))?;
    image::load_from_memory(&b).map(|r| r.to_rgba8()).map_err(|e| Hata::yeni(format!("{} açılamadı: {e}", yol.display())))
}

/// Resmi yarıya küçülte küçülte bütün kademelerini üretir. Renkler ışık değeriyle, alfa kesimi korunarak ortalanır
fn kademeler(r: image::RgbaImage, srgb: bool) -> Vec<(u32, u32, Vec<u8>)> {
    let dog: Vec<f32> = (0..256).map(|i| { let c = i as f32 / 255.0; if !srgb { c } else if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) } }).collect();
    let geri = |v: f32| -> u8 { let c = if !srgb { v } else if v <= 0.0031308 { v * 12.92 } else { 1.055 * v.powf(1.0 / 2.4) - 0.055 }; (c * 255.0 + 0.5) as u8 };
    let mut l = vec![(r.width(), r.height(), r.into_raw())];
    while l.last().unwrap().0 > 1 || l.last().unwrap().1 > 1 {
        let (w, h, a) = l.last().unwrap();
        let (w, h, y, z) = (*w as usize, *h as usize, (*w / 2).max(1) as usize, (*h / 2).max(1) as usize);
        let mut b = Vec::with_capacity(y * z * 4);
        for j in 0..z {
            for i in 0..y {
                let q = [(i * 2, j * 2), ((i * 2 + 1).min(w - 1), j * 2), (i * 2, (j * 2 + 1).min(h - 1)), ((i * 2 + 1).min(w - 1), (j * 2 + 1).min(h - 1))].map(|(x, y)| &a[(y * w + x) * 4..(y * w + x) * 4 + 4]);
                let al: f32 = q.iter().map(|p| p[3] as f32).sum();
                for e in 0..3 {
                    let v = if al > 0.0 { q.iter().map(|p| dog[p[e] as usize] * p[3] as f32).sum::<f32>() / al } else { q.iter().map(|p| dog[p[e] as usize]).sum::<f32>() / 4.0 };
                    b.push(geri(v));
                }
                b.push((al / 4.0 + 0.5) as u8);
            }
        }
        l.push((y as u32, z as u32, b));
    }
    l
}

fn yukle_doku(dev: &wgpu::Device, q: &wgpu::Queue, l: &[(u32, u32, Vec<u8>)], srgb: bool) -> wgpu::TextureView {
    let t = dev.create_texture(&wgpu::TextureDescriptor { label: None, size: wgpu::Extent3d { width: l[0].0, height: l[0].1, depth_or_array_layers: 1 }, mip_level_count: l.len() as u32, sample_count: 1, dimension: wgpu::TextureDimension::D2, format: if srgb { wgpu::TextureFormat::Rgba8UnormSrgb } else { wgpu::TextureFormat::Rgba8Unorm }, usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST, view_formats: &[] });
    for (i, (w, h, b)) in l.iter().enumerate() {
        q.write_texture(wgpu::TexelCopyTextureInfo { texture: &t, mip_level: i as u32, origin: wgpu::Origin3d::ZERO, aspect: wgpu::TextureAspect::All }, b, wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(w * 4), rows_per_image: Some(*h) }, wgpu::Extent3d { width: *w, height: *h, depth_or_array_layers: 1 });
    }
    t.create_view(&Default::default())
}

fn gorunum(dev: &wgpu::Device, ad: &str, en: u32, boy: u32, bicim: wgpu::TextureFormat, ornek: u32, ek: wgpu::TextureUsages) -> wgpu::Texture {
    dev.create_texture(&wgpu::TextureDescriptor { label: Some(ad), size: wgpu::Extent3d { width: en, height: boy, depth_or_array_layers: 1 }, mip_level_count: 1, sample_count: ornek, dimension: wgpu::TextureDimension::D2, format: bicim, usage: wgpu::TextureUsages::RENDER_ATTACHMENT | ek, view_formats: &[] })
}

fn malzeme_u(m: &Malzeme) -> MalzemeU {
    let tur = match m.tur.as_str() { "model" => 1, "zemin" => 2, "yol" => 3, "su" => 4, "govde" => 5, "yaprak" => 6, "ot" => 7, "duz" => 8, _ => 0 };
    let bayrak = (m.doku >= 0) as u32 | ((m.normal >= 0) as u32) << 1 | (m.isima_doku as u32) << 2 | (m.kose as u32) << 3;
    MalzemeU { renk: [m.renk[0], m.renk[1], m.renk[2], m.saydam], isima: [m.isima[0], m.isima[1], m.isima[2], m.ortam], a: [m.puruz, m.metal, m.kes, m.guc], olcek: [m.olcek[0], m.olcek[1], m.yosun, m.ton], b: [m.puruzk, 0.0, 0.0, 0.0], tur: [tur, bayrak, 0, 0] }
}

impl Cizer {
    /// Dünyayı ekran kartına yükler. Köşe verisi buradan sonra bellekte tutulmaz
    pub fn yeni(dev: &wgpu::Device, q: &wgpu::Queue, s: &mut Sahne) -> Result<Self, Hata> {
        use wgpu::{BindingType as B, ShaderStages as S};
        let tampon = |ad: &str, veri: &[u8], tur: wgpu::BufferUsages| dev.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some(ad), contents: veri, usage: tur });
        let kose = tampon("köşe", bytemuck::cast_slice(&std::mem::take(&mut s.kose)), wgpu::BufferUsages::VERTEX);
        let indis = tampon("indis", bytemuck::cast_slice(&std::mem::take(&mut s.indis)), wgpu::BufferUsages::INDEX);
        let kopya = tampon("kopya", bytemuck::cast_slice(&s.kopya), wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST);
        let l: Vec<NesneU> = s.nesne.iter().map(|n| NesneU { m: satir(n.matris()), bayrak: [n.don.gizli as u32, 0, 0, 0] }).collect();
        let nesne = tampon("nesne", bytemuck::cast_slice(&l), wgpu::BufferUsages::STORAGE | wgpu::BufferUsages::COPY_DST);
        let kare = kare_tampon(dev);
        let parca = dev.create_buffer(&wgpu::BufferDescriptor { label: Some("parçacık"), size: ((SICRA + KISI * 2) * size_of::<Parca>()) as u64, usage: wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false });

        // --- bağ düzenleri ---
        let gir = |b: u32, v: S, ty: B| wgpu::BindGroupLayoutEntry { binding: b, visibility: v, ty, count: None };
        let uni = B::Buffer { ty: wgpu::BufferBindingType::Uniform, has_dynamic_offset: false, min_binding_size: None };
        let depo = B::Buffer { ty: wgpu::BufferBindingType::Storage { read_only: true }, has_dynamic_offset: false, min_binding_size: None };
        let doku = B::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: true }, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false };
        let duzen = |ad: &str, l: &[wgpu::BindGroupLayoutEntry]| dev.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some(ad), entries: l });
        let derinlik_t = B::Texture { sample_type: wgpu::TextureSampleType::Depth, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false };
        let kare_duzen = duzen("kare", &[gir(0, S::VERTEX_FRAGMENT, uni), gir(1, S::VERTEX, depo), gir(2, S::VERTEX_FRAGMENT, derinlik_t), gir(3, S::VERTEX_FRAGMENT, B::Sampler(wgpu::SamplerBindingType::Comparison)), gir(4, S::VERTEX_FRAGMENT, derinlik_t), gir(5, S::VERTEX_FRAGMENT, derinlik_t)]);
        let huzme_duzen = duzen("huzme", &[gir(0, S::FRAGMENT, doku)]);
        let golge_duzen = duzen("gölge karesi", &[gir(0, S::VERTEX_FRAGMENT, uni), gir(1, S::VERTEX, depo)]);
        let malzeme_duzen = duzen("malzeme", &[gir(0, S::VERTEX_FRAGMENT, uni), gir(1, S::FRAGMENT, doku), gir(2, S::FRAGMENT, doku), gir(3, S::FRAGMENT, B::Sampler(wgpu::SamplerBindingType::Filtering))]);
        let son_duzen = duzen("son", &[gir(0, S::FRAGMENT, uni), gir(1, S::FRAGMENT, doku), gir(2, S::FRAGMENT, B::Sampler(wgpu::SamplerBindingType::Filtering)), gir(3, S::FRAGMENT, doku)]);

        // --- gölge haritası ---
        let [ay, fener, cati] = [("ay gölgesi", GOLGE), ("fener gölgesi", FENER), ("çatı", CATI)].map(|(ad, boy)| Harita::yeni(dev, ad, boy, &golge_duzen, &nesne));
        let golge_orn = dev.create_sampler(&wgpu::SamplerDescriptor { label: Some("gölge"), mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, compare: Some(wgpu::CompareFunction::LessEqual), ..Default::default() });
        let bag = |ad: &str, d: &wgpu::BindGroupLayout, l: &[wgpu::BindingResource]| dev.create_bind_group(&wgpu::BindGroupDescriptor { label: Some(ad), layout: d, entries: &l.iter().enumerate().map(|(i, r)| wgpu::BindGroupEntry { binding: i as u32, resource: r.clone() }).collect::<Vec<_>>() });
        let kare_bag = bag("kare", &kare_duzen, &[kare.as_entire_binding(), nesne.as_entire_binding(), wgpu::BindingResource::TextureView(&ay.gorunum), wgpu::BindingResource::Sampler(&golge_orn), wgpu::BindingResource::TextureView(&fener.gorunum), wgpu::BindingResource::TextureView(&cati.gorunum)]);

        // --- dokular: yan yana açılır ---
        let klasor = s.kok.join("motor/dunya/doku");
        let sira = std::sync::atomic::AtomicUsize::new(0);
        let acik: Vec<std::sync::Mutex<Option<Result<Vec<(u32, u32, Vec<u8>)>, Hata>>>> = s.doku.iter().map(|_| Default::default()).collect();
        std::thread::scope(|t| {
            for _ in 0..std::thread::available_parallelism().map_or(4, |n| n.get()).min(16) {
                t.spawn(|| loop {
                    let i = sira.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
                    let Some(d) = s.doku.get(i) else { break };
                    *acik[i].lock().unwrap() = Some(doku_oku(&klasor.join(&d.dosya)).map(|r| kademeler(r, d.tur == "renk")));
                });
            }
        });
        let mut dokular = vec![];
        for (a, d) in acik.into_iter().zip(&s.doku) {
            let l = a.into_inner().unwrap().unwrap()?;
            dokular.push(yukle_doku(dev, q, &l, d.tur == "renk"));
        }
        let bos = yukle_doku(dev, q, &[(1, 1, vec![255; 4])], true);
        let bos_n = yukle_doku(dev, q, &[(1, 1, vec![128, 128, 128, 255])], false);
        let orn = dev.create_sampler(&wgpu::SamplerDescriptor { label: Some("doku"), address_mode_u: wgpu::AddressMode::Repeat, address_mode_v: wgpu::AddressMode::Repeat, mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, mipmap_filter: wgpu::MipmapFilterMode::Linear, anisotropy_clamp: 8, ..Default::default() });
        let mut malzeme = vec![];
        for m in &s.malzeme {
            let [r, n] = match m.tur.as_str() { "zemin" => s.zemin_doku, "yol" => s.yol_doku, _ => [m.doku, m.normal] };
            let u = tampon("malzeme", bytemuck::bytes_of(&malzeme_u(m)), wgpu::BufferUsages::UNIFORM);
            let sec = |i: i32, yok| if i < 0 { yok } else { dokular.get(i as usize).unwrap_or(yok) };
            malzeme.push(bag(&m.ad, &malzeme_duzen, &[u.as_entire_binding(), wgpu::BindingResource::TextureView(sec(r, &bos)), wgpu::BindingResource::TextureView(sec(n, &bos_n)), wgpu::BindingResource::Sampler(&orn)]));
        }
        // aynalanmış parçaların yüzleri ters döner: iki yanı da çizilir
        let cift = s.cizim.iter().map(|c| s.malzeme[c.malzeme as usize].cift || { let m = &s.kopya[c.kopya.start as usize].m; Vec3::new(m[0], m[4], m[8]).cross(Vec3::new(m[1], m[5], m[9])).dot(Vec3::new(m[2], m[6], m[10])) < 0.0 }).collect();

        // --- borular ---
        let g = dev.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("dünya"), source: wgpu::ShaderSource::Wgsl(include_str!("golge.wgsl").into()) });
        let sn = dev.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("son"), source: wgpu::ShaderSource::Wgsl(include_str!("son.wgsl").into()) });
        let kose_duzen = wgpu::VertexBufferLayout { array_stride: size_of::<Kose>() as u64, step_mode: wgpu::VertexStepMode::Vertex, attributes: &wgpu::vertex_attr_array![0 => Float32x3, 1 => Snorm8x4, 2 => Float32x2, 3 => Unorm8x4, 4 => Uint32] };
        let kopya_duzen = wgpu::VertexBufferLayout { array_stride: size_of::<Kopya>() as u64, step_mode: wgpu::VertexStepMode::Instance, attributes: &wgpu::vertex_attr_array![5 => Float32x4, 6 => Float32x4, 7 => Float32x4, 8 => Float32x3, 9 => Uint32] };
        let ag_duzen = [Some(kose_duzen), Some(kopya_duzen)];
        let bd = |l: &[&wgpu::BindGroupLayout]| dev.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: &l.iter().map(|x| Some(*x)).collect::<Vec<_>>(), immediate_size: 0 });
        let (dunya_d, golge_d, gok_d, son_d, huzme_d) = (bd(&[&kare_duzen, &malzeme_duzen]), bd(&[&golge_duzen, &malzeme_duzen]), bd(&[&kare_duzen]), bd(&[&son_duzen]), bd(&[&kare_duzen, &huzme_duzen]));
        let parca_duzen = [Some(wgpu::VertexBufferLayout { array_stride: size_of::<Parca>() as u64, step_mode: wgpu::VertexStepMode::Instance, attributes: &wgpu::vertex_attr_array![0 => Float32x3, 1 => Float32, 2 => Float32x3, 3 => Float32, 4 => Float32x4] })];
        struct Ist<'a> { ad: &'a str, d: &'a wgpu::PipelineLayout, m: &'a wgpu::ShaderModule, vs: &'a str, fs: Option<&'a str>, ag: &'a [Option<wgpu::VertexBufferLayout<'a>>], yuz: Option<wgpu::Face>, renk: Option<wgpu::TextureFormat>, karis: Option<wgpu::BlendState>, derin: Option<(bool, wgpu::CompareFunction)>, ornek: u32, kapsa: bool, golge: bool }
        // dünya geçişi iki hedefe yazar: renk ve uzaklık. Saydamlar uzaklığa dokunmaz
        let boru = |i: Ist| { let hedefler = [i.renk.map(|r| wgpu::ColorTargetState { format: r, blend: i.karis, write_mask: wgpu::ColorWrites::ALL }), Some(wgpu::ColorTargetState { format: UZAK, blend: None, write_mask: if i.karis.is_some() { wgpu::ColorWrites::empty() } else { wgpu::ColorWrites::ALL } })]; let hedefler = &hedefler[..if i.ornek > 1 { 2 } else { 1 }]; dev.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
            label: Some(i.ad), layout: Some(i.d),
            vertex: wgpu::VertexState { module: i.m, entry_point: Some(i.vs), compilation_options: Default::default(), buffers: i.ag },
            primitive: wgpu::PrimitiveState { cull_mode: i.yuz, ..Default::default() },
            depth_stencil: i.derin.map(|(yaz, k)| wgpu::DepthStencilState { format: DERIN, depth_write_enabled: Some(yaz), depth_compare: Some(k), stencil: Default::default(), bias: if i.golge { wgpu::DepthBiasState { constant: 2, slope_scale: 2.0, clamp: 0.0 } } else { Default::default() } }),
            multisample: wgpu::MultisampleState { count: i.ornek, mask: !0, alpha_to_coverage_enabled: i.kapsa },
            fragment: i.fs.map(|f| wgpu::FragmentState { module: i.m, entry_point: Some(f), compilation_options: Default::default(), targets: if i.renk.is_some() { hedefler } else { &[] } }),
            multiview_mask: None, cache: None,
        }) };
        use wgpu::CompareFunction as Kar;
        let ana = |ad, yuz, karis, yaz, kapsa| boru(Ist { ad, d: &dunya_d, m: &g, vs: "vs", fs: Some("fs"), ag: &ag_duzen, yuz, renk: Some(HDR), karis, derin: Some((yaz, Kar::GreaterEqual)), ornek: ORNEK, kapsa, golge: false });
        let gl = |ad, fs| boru(Ist { ad, d: &golge_d, m: &g, vs: "vs_golge", fs, ag: &ag_duzen, yuz: None, renk: None, karis: None, derin: Some((true, Kar::Less)), ornek: 1, kapsa: false, golge: true });
        let sg = |ad, fs, renk, karis| boru(Ist { ad, d: &son_d, m: &sn, vs: "vs", fs: Some(fs), ag: &[], yuz: None, renk: Some(renk), karis, derin: None, ornek: 1, kapsa: false, golge: false });
        let ekle = wgpu::BlendState { color: wgpu::BlendComponent { src_factor: wgpu::BlendFactor::One, dst_factor: wgpu::BlendFactor::One, operation: wgpu::BlendOperation::Add }, alpha: wgpu::BlendComponent::REPLACE };
        let ustune = wgpu::BlendState { color: wgpu::BlendComponent { src_factor: wgpu::BlendFactor::One, dst_factor: wgpu::BlendFactor::OneMinusSrcAlpha, operation: wgpu::BlendOperation::Add }, alpha: wgpu::BlendComponent::OVER };
        let hava = |ad, vs, fs, ag| boru(Ist { ad, d: &gok_d, m: &g, vs, fs: Some(fs), ag, yuz: None, renk: Some(HDR), karis: Some(ustune), derin: Some((false, Kar::GreaterEqual)), ornek: ORNEK, kapsa: false, golge: false });
        let boru = Boru {
            yagmur: hava("yağmur", "vs_yagmur", "fs_yagmur", &[]),
            parca: hava("parçacık", "vs_parca", "fs_parca", &parca_duzen),
            huzme: boru(Ist { ad: "huzme", d: &huzme_d, m: &g, vs: "vs_tam", fs: Some("fs_huzme"), ag: &[], yuz: None, renk: Some(HDR), karis: None, derin: None, ornek: 1, kapsa: false, golge: false }),
            huzme_yay: sg("huzme yay", "fs_huzme_yay", HDR, None),
            huzme_ekle: sg("huzme ekle", "fs_huzme_ekle", HDR, Some(ekle)),
            opak: ana("opak", Some(wgpu::Face::Back), None, true, false),
            opak_cift: ana("opak çift", None, None, true, false),
            yaprak: ana("yaprak", None, None, true, true),
            saydam: ana("saydam", None, Some(wgpu::BlendState::ALPHA_BLENDING), false, false),
            gok: boru(Ist { ad: "gök", d: &gok_d, m: &g, vs: "vs_tam", fs: Some("fs_gok"), ag: &[], yuz: None, renk: Some(HDR), karis: None, derin: Some((false, Kar::GreaterEqual)), ornek: ORNEK, kapsa: false, golge: false }),
            golge: gl("gölge", None),
            golge_kes: gl("gölge yaprak", Some("fs_golge")),
            kucult: sg("küçült", "fs_kucult", HDR, None),
            yay: sg("yay", "fs_yay", HDR, Some(ekle)),
            son: sg("son", "fs_son", HEDEF, None),
        };
        let son_orn = dev.create_sampler(&wgpu::SamplerDescriptor { label: Some("son"), mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, ..Default::default() });
        Ok(Self { boru, kose, indis, kopya, nesne, kare, kare_bag, ay, fener, cati, malzeme, cift, son_duzen, son_orn, malzeme_duzen, huzme_duzen, doku_orn: orn, bos: [bos, bos_n], kalip: HashMap::new(), kisi_doku: HashMap::new(), kisi: vec![], parca, hedef: None, surum: 0, sayac: (0, 0) })
    }

    /// Resmin boyu değişince hedefleri yeniler. Yenilendiyse doğru döner
    pub fn boyutla(&mut self, dev: &wgpu::Device, q: &wgpu::Queue, en: u32, boy: u32) -> bool {
        let sinir = dev.limits().max_texture_dimension_2d;
        let (en, boy) = (en.clamp(16, sinir), boy.clamp(16, sinir));
        if self.hedef.as_ref().is_some_and(|h| (h.en, h.boy) == (en, boy)) {
            return false;
        }
        let bagla = wgpu::TextureUsages::TEXTURE_BINDING;
        let renk = gorunum(dev, "renk", en, boy, HDR, ORNEK, wgpu::TextureUsages::empty()).create_view(&Default::default());
        let derin = gorunum(dev, "derinlik", en, boy, DERIN, ORNEK, wgpu::TextureUsages::empty()).create_view(&Default::default());
        let cozulen = gorunum(dev, "çözülen", en, boy, HDR, 1, bagla).create_view(&Default::default());
        let uzak = gorunum(dev, "uzaklık", en, boy, UZAK, ORNEK, wgpu::TextureUsages::empty()).create_view(&Default::default());
        let uzak_coz = gorunum(dev, "uzaklık", en, boy, UZAK, 1, bagla).create_view(&Default::default());
        let huzme = [0, 1].map(|_| gorunum(dev, "huzme", en.div_ceil(2), boy.div_ceil(2), HDR, 1, bagla).create_view(&Default::default()));
        let son_doku = gorunum(dev, "resim", en, boy, HEDEF, 1, bagla | wgpu::TextureUsages::COPY_SRC);
        let son = son_doku.create_view(&Default::default());
        let ayar = |a: SonU| dev.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("son ayar"), contents: bytemuck::bytes_of(&a), usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST });
        let bag = |u: &wgpu::Buffer, a: &wgpu::TextureView, b: &wgpu::TextureView| dev.create_bind_group(&wgpu::BindGroupDescriptor { label: Some("son"), layout: &self.son_duzen, entries: &[wgpu::BindGroupEntry { binding: 0, resource: u.as_entire_binding() }, wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::TextureView(a) }, wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::Sampler(&self.son_orn) }, wgpu::BindGroupEntry { binding: 3, resource: wgpu::BindingResource::TextureView(b) }] });
        let boylar: Vec<(u32, u32)> = (1..=KADEME).map(|i| ((en >> i).max(1), (boy >> i).max(1))).collect();
        let l: Vec<wgpu::TextureView> = boylar.iter().map(|(w, h)| gorunum(dev, "parlama", *w, *h, HDR, 1, bagla).create_view(&Default::default())).collect();
        let kademe = (0..KADEME).map(|i| {
            let (kay, (kw, kh)) = if i == 0 { (&cozulen, (en, boy)) } else { (&l[i - 1], boylar[i - 1]) };
            let k = bag(&ayar(SonU { a: [1.0 / kw as f32, 1.0 / kh as f32, 0.0, 0.0], b: [0.0, 0.0, 0.0, (i == 0) as u32 as f32] }), kay, &son_yedek(&l, i));
            let y = (i + 1 < KADEME).then(|| bag(&ayar(SonU { a: [1.0 / boylar[i + 1].0 as f32, 1.0 / boylar[i + 1].1 as f32, 0.0, 0.0], b: [0.0; 4] }), &l[i + 1], &son_yedek(&l, i)));
            (l[i].clone(), k, y)
        }).collect();
        let son_ayar = ayar(SonU { a: [0.0; 4], b: [0.0; 4] });
        let son_bag = bag(&son_ayar, &cozulen, &l[0]);
        let bos = ayar(SonU { a: [0.0; 4], b: [0.0; 4] });
        let huzme_bag = [dev.create_bind_group(&wgpu::BindGroupDescriptor { label: Some("huzme"), layout: &self.huzme_duzen, entries: &[wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&uzak_coz) }] }), bag(&bos, &huzme[0], &uzak_coz), bag(&bos, &huzme[1], &uzak_coz)];
        let _ = q;
        self.hedef = Some(Hedefler { en, boy, renk, derin, cozulen, uzak, uzak_coz, huzme, huzme_bag, son_doku, son, kademe, son_bag, son_ayar });
        true
    }
    pub fn hedef(&self) -> Option<&wgpu::TextureView> {
        self.hedef.as_ref().map(|h| &h.son)
    }

    /// Oynatılan nesnenin yeni yerini ekran kartına yazar
    pub fn nesne_tazele(&mut self, q: &wgpu::Queue, s: &mut Sahne, i: u32) {
        let n = &s.nesne[i as usize];
        let u = NesneU { m: satir(n.matris()), bayrak: [n.don.gizli as u32, 0, 0, 0] };
        q.write_buffer(&self.nesne, i as u64 * size_of::<NesneU>() as u64, bytemuck::bytes_of(&u));
        let ((a, b), (na, nb)) = (n.kutu(), (n.alt, n.ust));
        // nesneyi içeren parçaların kutusu büyür; yoksa ekran dışı sanılıp çizilmez
        for c in s.cizim.iter_mut().filter(|c| c.nesne == Some(i) || (c.nesne.is_none() && c.tur != Tur::Yaprak && na.cmple(c.ust).all() && nb.cmpge(c.alt).all())) {
            (c.alt, c.ust) = (c.alt.min(a), c.ust.max(b));
        }
        self.surum += 1;
    }

    /// Dairelerin içindeki ağaçları çizimden çıkarır; boş liste hepsini geri getirir
    pub fn seyrelt(&mut self, q: &wgpu::Queue, s: &Sahne, daire: &[[f32; 3]]) {
        q.write_buffer(&self.kopya, s.cok.start as u64 * size_of::<Kopya>() as u64, bytemuck::cast_slice(&s.seyrek(daire)));
        self.surum += 1;
    }

    /// Bu karede görünecek kişiler. Yeni gelenin modeli bir kez okunur, duruşu her çağrıda yeniden hesaplanır
    pub fn kisiler(&mut self, dev: &wgpu::Device, q: &wgpu::Queue, s: &Sahne, l: &[KisiAn], goz: Vec3) -> Result<(), Hata> {
        for k in l { if !self.kalip.contains_key(&k.ad) { let y = self.kalip_kur(dev, q, &s.kok, &k.ad)?; self.kalip.insert(k.ad.clone(), y); } }
        self.kisi.truncate(l.len());
        let mut kose = vec![];
        for (i, k) in l.iter().enumerate() {
            let m = &self.kalip[&k.ad].model;
            if self.kisi.get(i).is_none_or(|t| t.ad != k.ad) {
                let t = |boy| dev.create_buffer(&wgpu::BufferDescriptor { label: Some(&k.ad), size: boy, usage: wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false });
                let y = KisiTampon { ad: k.ad.clone(), kose: t((m.kose.len() * size_of::<Kose>()) as u64), kopya: t(size_of::<Kopya>() as u64), alt: Vec3::ZERO, ust: Vec3::ZERO, ayak: Vec3::ZERO, goz: [Vec3::ZERO; 2], parilti: 0.0 };
                if i < self.kisi.len() { self.kisi[i] = y; } else { self.kisi.push(y); }
            }
            let (mut isk, mut yuz, yer) = (Iskelet::yeni(m.o), k.yuz, k.matris());
            isk.dur(&k.durus);
            if let Some((d, pay)) = &k.once { let mut o = Iskelet::yeni(m.o); o.dur(d); isk.karistir(&o, *pay); }
            let bas = yer * isk.matrisler()[4];
            if k.bakar { yuz.bak(bas, goz); }
            let (a, u) = m.deri(&isk, &yuz, &mut kose);
            let t = &mut self.kisi[i];
            q.write_buffer(&t.kose, 0, bytemuck::cast_slice(&kose));
            q.write_buffer(&t.kopya, 0, bytemuck::bytes_of(&Kopya { m: satir(yer), renk: [1.0; 3], nesne_ilk: 0 }));
            let kutu = (0..8).map(|n| yer.transform_point3(Vec3::new([a, u][n & 1].x, [a, u][n >> 1 & 1].y, [a, u][n >> 2].z)));
            (t.alt, t.ust) = kutu.fold((Vec3::INFINITY, Vec3::NEG_INFINITY), |(a, b), p| (a.min(p), b.max(p)));
            (t.ayak, t.parilti) = (k.yer, k.parilti);
            t.goz = [-0.03, 0.03].map(|x| bas.transform_point3(Vec3::new(x, 0.118, 0.1)));
        }
        Ok(())
    }
    /// Kişilerin dünyadaki kutuları: düzenleyicide tıklayıp seçmek için
    pub fn kisi_kutulari(&self) -> impl Iterator<Item = (Vec3, Vec3)> + '_ { self.kisi.iter().map(|k| (k.alt, k.ust)) }
    fn kalip_kur(&mut self, dev: &wgpu::Device, q: &wgpu::Queue, kok: &std::path::Path, ad: &str) -> Result<KisiKalip, Hata> {
        let model = KisiModel::oku(kok, ad)?;
        for d in model.parca.iter().filter_map(|p| p.doku.as_ref()) {
            if !self.kisi_doku.contains_key(d) { let r = doku_oku(&kok.join("gorsel/yuz").join(d))?; self.kisi_doku.insert(d.clone(), yukle_doku(dev, q, &kademeler(r, true), true)); }
        }
        let tampon = |ad, veri: &[u8], tur| dev.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some(ad), contents: veri, usage: tur });
        let malzeme = model.parca.iter().map(|p| {
            let u = tampon("kişi malzemesi", bytemuck::bytes_of(&malzeme_u(&kisi_malzeme(p))), wgpu::BufferUsages::UNIFORM);
            let r = p.doku.as_ref().map_or(&self.bos[0], |d| &self.kisi_doku[d]);
            dev.create_bind_group(&wgpu::BindGroupDescriptor { label: Some(p.ad), layout: &self.malzeme_duzen, entries: &[wgpu::BindGroupEntry { binding: 0, resource: u.as_entire_binding() }, wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::TextureView(r) }, wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::TextureView(&self.bos[1]) }, wgpu::BindGroupEntry { binding: 3, resource: wgpu::BindingResource::Sampler(&self.doku_orn) }] })
        }).collect();
        Ok(KisiKalip { indis: tampon("kişi indis", bytemuck::cast_slice(&model.indis), wgpu::BufferUsages::INDEX), malzeme, model })
    }

    fn kare_u(&self, s: &Sahne, g: &Gorunum, boy: (u32, u32), golge_vp: Mat4, cati_vp: Mat4) -> KareU {
        let (k, a) = (&g.kamera, &g.ayar);
        let l = a.aydinlik.clamp(0.0, 1.0);
        let yer_alti = k.konum.y < -20.0;
        let kar = |gece: [f32; 3], gun: [f32; 3]| Vec3::from(gece).lerp(Vec3::from(gun), l);
        let vp = k.vp(boy.0 as f32 / boy.1 as f32);
        let y4 = |v: Vec3, w: f32| v.extend(w).to_array();
        let (mut ust, mut alt, mut ay, mut sis_r, mut sis) = (kar([0.034, 0.048, 0.080], [0.86, 0.92, 1.0]), kar([0.011, 0.012, 0.014], [0.40, 0.37, 0.33]), kar([0.115, 0.165, 0.260], [1.55, 1.47, 1.32]), kar([0.0135, 0.0200, 0.0345], [0.60, 0.67, 0.75]), 0.026 + (0.0042 - 0.026) * l);
        let (mut gok_ust, mut gok_ufuk) = (kar([0.0065, 0.0110, 0.0225], [0.20, 0.38, 0.70]), kar([0.0155, 0.0240, 0.0420], [0.68, 0.76, 0.84]));
        let mut tavan = 9.0 + 26.0 * l;
        if yer_alti { (ust, alt, ay, sis_r, sis, tavan) = (kar([0.010, 0.011, 0.013], [0.62, 0.60, 0.56]), kar([0.007, 0.007, 0.007], [0.40, 0.38, 0.35]), Vec3::ZERO, kar([0.006, 0.0065, 0.0075], [0.20, 0.20, 0.20]), 0.05 + (0.006 - 0.05) * l, 60.0); }
        else if a.simsek > 0.0 { // gök bir an aydınlanır, her şeyin gölgesi düşer
            let c = a.simsek;
            ust += Vec3::new(0.20, 0.25, 0.38) * c; alt += Vec3::new(0.03, 0.04, 0.06) * c; ay += Vec3::new(1.25, 1.5, 2.2) * c;
            sis_r += Vec3::new(0.060, 0.076, 0.118) * c; gok_ust += Vec3::new(0.05, 0.07, 0.12) * c; gok_ufuk += Vec3::new(0.15, 0.19, 0.29) * c;
        }
        let f = self.fener_yeri(g);
        let fener_renk = Vec3::new(1.0, 0.92, 0.78) * (6.5 + 5.0 * l) * f.guc * if f.elde { 1.0 } else { 1.5 };
        let mut yakin: Vec<(f32, Vec3)> = self.kisi.iter().map(|t| (t.ayak.distance_squared(k.konum), t.ayak)).filter(|x| x.0 < 3600.0).collect();
        yakin.sort_by(|a, b| a.0.total_cmp(&b.0));
        yakin.truncate(KISI);
        let mut kisi = [[0.0; 4]; KISI];
        for (h, (_, p)) in kisi.iter_mut().zip(&yakin) { *h = y4(*p, 0.62); }
        let mut u = KareU {
            vp: vp.to_cols_array(), ters_vp: vp.inverse().to_cols_array(), golge_vp: golge_vp.to_cols_array(), fener_vp: fener_vp(&f).to_cols_array(), cati_vp: cati_vp.to_cols_array(),
            goz: y4(k.konum, g.zaman), ay_yon: y4(ay_yonu(l), 0.0), ay_renk: y4(ay, 0.0), ust: y4(ust, 0.0), alt: y4(alt, 0.0),
            gok_ust: y4(gok_ust, l), gok_ufuk: y4(gok_ufuk, 0.0),
            sis: y4(sis_r, sis * a.sis), sis2: [tavan, if yer_alti { k.konum.y - 1.6 } else { s.zemin.y(k.konum.x, k.konum.z) }, a.islak, yer_alti as u32 as f32],
            fener_yer: y4(f.yer, 0.0), fener_yon: y4(f.yon, a.lamba), fener_renk: y4(fener_renk, (f.guc > 0.003) as u32 as f32),
            boy: [boy.0 as f32, boy.1 as f32, 1.0 / boy.0 as f32, 1.0 / boy.1 as f32], secim: [g.secili.unwrap_or(0), g.uzerinde.unwrap_or(0), 0, yakin.len() as u32],
            hava: [if yer_alti { 0.0 } else { a.yagmur }, a.huzme, a.simsek, (a.golge && f.guc > 0.003) as u32 as f32], kam_hiz: y4(g.hiz, 1.0 / (k.aci.to_radians() / 2.0).tan()), kisi, lamba: [[0.0; 8]; LAMBA],
        };
        if a.lambalar {
            let mut l: Vec<(f32, [f32; 8])> = s.isik.iter().filter(|_| a.lamba > 0.003).map(|i| (i.yer, i.renk, i.guc * 6.0 * a.lamba, i.menzil)).chain(s.alev.iter().map(|a| (a.yer, [1.0, 0.42, 0.12], a.guc * (0.5 + a.boy * 3.0), 4.0 + a.boy * 12.0))).map(|(y, r, guc, m)| (Vec3::from(y).distance_squared(k.konum), [y[0], y[1], y[2], m, r[0] * guc, r[1] * guc, r[2] * guc, 0.0])).filter(|x| x.0 < 140.0f32.powi(2)).collect();
            l.sort_by(|a, b| a.0.total_cmp(&b.0));
            l.truncate(24);
            u.secim[2] = l.len() as u32;
            for (i, (_, v)) in l.into_iter().enumerate() { u.lamba[i] = v; }
        }
        u
    }
    /// Fenerin yeri: sahnede ayrı duruyorsa orası, yoksa kamerayı tutanın sağ eli
    fn fener_yeri(&self, g: &Gorunum) -> Fener {
        let f = g.fener.unwrap_or(Fener::elde(&g.kamera));
        Fener { guc: if g.ayar.fener { f.guc.max(0.0) } else { 0.0 }, ..f }
    }

    /// Bir ışığın derinlik haritasını hazırlar. `sec`: dünyanın hangi parçaları gölge düşürür
    fn harita(&self, kod: &mut wgpu::CommandEncoder, q: &wgpu::Queue, s: &Sahne, h: &Harita, u: &KareU, vp: Mat4, anahtar: [i32; 8], sec: impl Fn(&Cizim, &str) -> bool, kisili: bool) {
        let (yeni, kisili) = (h.anahtar.get() != Some(anahtar), kisili && !self.kisi.is_empty());
        if !yeni && !kisili && !h.kisili.get() { return; }
        q.write_buffer(&h.kare, 0, bytemuck::bytes_of(&KareU { golge_vp: vp.to_cols_array(), ..*u }));
        let ac = |g, ilk| wgpu::RenderPassDescriptor { label: Some("gölge"), color_attachments: &[], depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: g, depth_ops: Some(wgpu::Operations { load: ilk, store: wgpu::StoreOp::Store }), stencil_ops: None }), ..Default::default() };
        if yeni {
            h.anahtar.set(Some(anahtar));
            let mut p = kod.begin_render_pass(&ac(&h.sabit_g, wgpu::LoadOp::Clear(1.0)));
            p.set_bind_group(0, &h.bag, &[]);
            self.aglar(&mut p);
            let mut son: Option<bool> = None;
            for c in &s.cizim {
                let m = &s.malzeme[c.malzeme as usize];
                if c.tur == Tur::Saydam || c.aralik[0] > 0.0 || matches!(m.tur.as_str(), "zemin" | "yol" | "su" | "ot" | "duz") || !sec(c, &m.tur) || !gorunur(&vp, c.alt, c.ust) { continue; }
                let kes = m.kes > 0.0;
                if son != Some(kes) { p.set_pipeline(if kes { &self.boru.golge_kes } else { &self.boru.golge }); son = Some(kes); }
                self.bas(&mut p, c);
            }
        }
        kod.copy_texture_to_texture(h.sabit.as_image_copy(), h.doku.as_image_copy(), h.sabit.size());
        if kisili {
            let mut p = kod.begin_render_pass(&ac(&h.gorunum, wgpu::LoadOp::Load));
            p.set_bind_group(0, &h.bag, &[]);
            p.set_pipeline(&self.boru.golge);
            for t in self.kisi.iter().filter(|t| gorunur(&vp, t.alt, t.ust)) { self.kisi_bas(&mut p, t, |a| a.saydam >= 1.0, |_, _| {}); }
        }
        h.kisili.set(kisili);
    }
    fn kisi_bas(&self, p: &mut wgpu::RenderPass, t: &KisiTampon, sec: impl Fn(&KisiParca) -> bool, boru: impl Fn(&mut wgpu::RenderPass, &KisiParca)) {
        let k = &self.kalip[&t.ad];
        p.set_vertex_buffer(0, t.kose.slice(..));
        p.set_vertex_buffer(1, t.kopya.slice(..));
        p.set_index_buffer(k.indis.slice(..), wgpu::IndexFormat::Uint32);
        for (a, m) in k.model.parca.iter().zip(&k.malzeme).filter(|(a, _)| sec(a)) {
            boru(p, a);
            p.set_bind_group(1, m, &[]);
            p.draw_indexed(a.indis.clone(), 0, 0..1);
        }
    }
    /// Yere vuran damlalar ve parlayan gözler. Kaç tane yazıldığını döndürür
    fn parcaciklar(&self, q: &wgpu::Queue, s: &Sahne, g: &Gorunum) -> u32 {
        let (k, a) = (g.kamera.konum, &g.ayar);
        let mut l: Vec<Parca> = vec![];
        let f = self.fener_yeri(g);
        for t in self.kisi.iter() {
            for p in t.goz {
                let v = p - f.yer;
                let u = v.length().max(0.01);
                // ışık uzaktan yüzüne vurunca gözleri hayvan gözü gibi geri parlar
                let isik = if f.guc > 0.1 && t.ad == "bertug" { yumusat(0.86, 0.985, (v / u).dot(f.yon)) * yumusat(3.5, 9.0, u) * yumusat(46.0, 18.0, u) * 0.4 } else { 0.0 };
                let guc = isik.max(t.parilti * 0.35);
                if guc > 0.004 && l.len() < KISI * 2 { l.push(Parca { yer: p.to_array(), boy: 0.022, renk: [0.9 * guc, 0.95 * guc, guc], tur: 1.0, ek: [0.0; 4] }); }
            }
        }
        if a.yagmur > 0.01 && k.y > -20.0 {
            let r = |i: u32, n: u32| { let mut h = i.wrapping_mul(747796405).wrapping_add(n.wrapping_mul(2891336453)); h = (h ^ (h >> 15)).wrapping_mul(2246822519); h = (h ^ (h >> 13)).wrapping_mul(3266489917); ((h ^ (h >> 16)) >> 8) as f32 / 16777216.0 };
            const KARE: f32 = 17.0;
            for i in 0..(SICRA as f32 * a.yagmur.min(1.0)) as u32 {
                let (w, ilk) = (r(i, 11), r(i, 12) * 7.0);
                let e = g.zaman / (0.42 + 0.3 * w) + ilk;
                let n = e.floor() as u32;
                let yer = |b: f32, m: f32| m + (b * KARE - m + KARE / 2.0).rem_euclid(KARE) - KARE / 2.0;
                let (x, z) = (yer(r(i, n * 2 + 20), k.x), yer(r(i, n * 2 + 21), k.z));
                l.push(Parca { yer: [x, s.zemin.y(x, z) + 0.012, z], boy: 0.016 + 0.026 * w * w, renk: [0.36; 3], tur: 0.0, ek: [e.fract(), 0.0, 0.0, 0.0] });
            }
        }
        if !l.is_empty() { q.write_buffer(&self.parca, 0, bytemuck::cast_slice(&l)); }
        l.len() as u32
    }

    pub fn ciz(&mut self, dev: &wgpu::Device, q: &wgpu::Queue, s: &Sahne, g: &Gorunum) {
        let Some(h) = &self.hedef else { return };
        let (k, a) = (&g.kamera, &g.ayar);
        let en_boy = h.en as f32 / h.boy as f32;
        // ay gölgesi kameranın önünü örter; 2 m'lik adımlarla kayar, dünya değişmedikçe yeniden çizilmez
        let ay = ay_yonu(a.aydinlik);
        let orta = ((k.konum + k.ileri().with_y(0.0).normalize_or_zero() * GOLGE_YARICAP * 0.5) / 2.0).round() * 2.0;
        let gor = Mat4::look_at_rh(orta + ay * 90.0, orta, if ay.y > 0.99 { Vec3::Z } else { Vec3::Y });
        let golge_vp = Mat4::orthographic_rh(-GOLGE_YARICAP, GOLGE_YARICAP, -GOLGE_YARICAP, GOLGE_YARICAP, 1.0, 180.0) * gor;
        // çatı haritası: tepeden bakınca neyin üstü kapalı
        let tepe = Vec3::new((k.konum.x / 6.0).round() * 6.0, (k.konum.y / 8.0).round() * 8.0 + 44.0, (k.konum.z / 6.0).round() * 6.0);
        let cati_vp = Mat4::orthographic_rh(-CATI_YARICAP, CATI_YARICAP, -CATI_YARICAP, CATI_YARICAP, 0.0, 70.0) * Mat4::look_to_rh(tepe, Vec3::NEG_Y, Vec3::NEG_Z);
        let u = self.kare_u(s, g, (h.en, h.boy), golge_vp, cati_vp);
        q.write_buffer(&self.kare, 0, bytemuck::bytes_of(&u));
        q.write_buffer(&h.son_ayar, 0, bytemuck::bytes_of(&SonU { a: [0.0, 0.0, a.parlama, a.pozlama * (1.75 + (0.62 - 1.75) * a.aydinlik.clamp(0.0, 1.0))], b: [0.55 - 0.3 * a.aydinlik, a.gren, g.zaman, 0.0] }));
        let parca = self.parcaciklar(q, s, g);
        let mut kod = dev.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("kare") });
        let yer_alti = k.konum.y < -20.0;
        if a.golge && !yer_alti { self.harita(&mut kod, q, s, &self.ay, &u, golge_vp, [orta.x as i32, orta.y as i32, orta.z as i32, (a.aydinlik * 100.0) as i32, self.surum, 0, 0, 0], |_, _| true, true); }
        let f = self.fener_yeri(g);
        if u.hava[3] > 0.5 {
            let (y, n) = ((f.yer * 500.0).as_ivec3(), (f.yon * 3000.0).as_ivec3());
            self.harita(&mut kod, q, s, &self.fener, &u, fener_vp(&f), [y.x, y.y, y.z, n.x, n.y, n.z, self.surum, 1], |c, _| f.yer.clamp(c.alt, c.ust).distance(f.yer) < FENER_UZAK, true);
        }
        if a.yagmur > 0.01 && !yer_alti { self.harita(&mut kod, q, s, &self.cati, &u, cati_vp, [tepe.x as i32, tepe.y as i32, tepe.z as i32, self.surum, 2, 0, 0, 0], |_, t| !matches!(t, "govde" | "yaprak"), false); }
        let vp = k.vp(en_boy);
        let uzak = |c: &Cizim| (k.konum.clamp(c.alt, c.ust) - k.konum).length();
        let mut l: Vec<(usize, f32)> = s.cizim.iter().enumerate().filter_map(|(i, c)| { let u = uzak(c); (u < a.menzil && u < c.aralik[1] && !(c.aralik[0] > 0.0 && u < c.aralik[0]) && gorunur(&vp, c.alt, c.ust)).then_some((i, u)) }).collect();
        l.sort_by(|x, y| { let (p, r) = (&s.cizim[x.0], &s.cizim[y.0]); p.tur.cmp(&r.tur).then(if p.tur == Tur::Saydam { y.1.total_cmp(&x.1) } else { x.1.total_cmp(&y.1) }) });
        self.sayac = (l.len(), l.iter().map(|(i, _)| { let c = &s.cizim[*i]; c.indis.len() / 3 * c.kopya.len() }).sum());
        {
            let hedef = |g, c, r| Some(wgpu::RenderPassColorAttachment { view: g, depth_slice: None, resolve_target: Some(c), ops: wgpu::Operations { load: wgpu::LoadOp::Clear(r), store: wgpu::StoreOp::Discard } });
            let mut p = kod.begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("dünya"), color_attachments: &[hedef(&h.renk, &h.cozulen, wgpu::Color::BLACK), hedef(&h.uzak, &h.uzak_coz, wgpu::Color { r: 400.0, g: 0.0, b: 0.0, a: 0.0 })], depth_stencil_attachment: derinlik(&h.derin, 0.0, false), ..Default::default() });
            p.set_bind_group(0, &self.kare_bag, &[]);
            let gorunen: Vec<&KisiTampon> = self.kisi.iter().filter(|t| gorunur(&vp, t.alt, t.ust)).collect();
            for t in &gorunen { self.kisi_bas(&mut p, t, |a| a.saydam >= 1.0, |p, a| p.set_pipeline(if a.cift { &self.boru.opak_cift } else { &self.boru.opak })); }
            self.aglar(&mut p);
            let (mut son, mut gok) = (usize::MAX, false);
            for (i, _) in &l {
                let c = &s.cizim[*i];
                if c.tur == Tur::Saydam && !gok { p.set_pipeline(&self.boru.gok); p.draw(0..3, 0..1); (gok, son) = (true, usize::MAX); }
                let b = match c.tur { Tur::Opak if self.cift[*i] => 1, Tur::Opak => 0, Tur::Yaprak => 2, Tur::Saydam => 3 };
                if b != son { p.set_pipeline([&self.boru.opak, &self.boru.opak_cift, &self.boru.yaprak, &self.boru.saydam][b]); son = b; }
                self.bas(&mut p, c);
            }
            if !gok { p.set_pipeline(&self.boru.gok); p.draw(0..3, 0..1); }
            for t in &gorunen { self.kisi_bas(&mut p, t, |a| a.saydam < 1.0, |p, _| p.set_pipeline(&self.boru.saydam)); }
            if u.hava[0] > 0.01 { p.set_pipeline(&self.boru.yagmur); p.draw(0..6, 0..(DAMLA * u.hava[0].min(1.5)) as u32); }
            if parca > 0 { p.set_pipeline(&self.boru.parca); p.set_vertex_buffer(0, self.parca.slice(..)); p.draw(0..6, 0..parca); }
        }
        let gec = |kod: &mut wgpu::CommandEncoder, hedef: &wgpu::TextureView, boru: &wgpu::RenderPipeline, bag: &[&wgpu::BindGroup], ustune: bool| {
            let mut p = kod.begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("geçiş"), color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: hedef, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: if ustune { wgpu::LoadOp::Load } else { wgpu::LoadOp::Clear(wgpu::Color::BLACK) }, store: wgpu::StoreOp::Store } })], ..Default::default() });
            p.set_pipeline(boru);
            for (i, b) in bag.iter().enumerate() { p.set_bind_group(i as u32, *b, &[]); }
            p.draw(0..3, 0..1);
        };
        // aydınlıkta huzme seçilmez; boşuna hesaplanmaz
        if a.huzme > 0.0 && (a.aydinlik < 0.9 || u.fener_renk[3] > 0.5) {
            gec(&mut kod, &h.huzme[0], &self.boru.huzme, &[&self.kare_bag, &h.huzme_bag[0]], false);
            gec(&mut kod, &h.huzme[1], &self.boru.huzme_yay, &[&h.huzme_bag[1]], false);
            gec(&mut kod, &h.cozulen, &self.boru.huzme_ekle, &[&h.huzme_bag[2]], true);
        }
        for (g, b, _) in &h.kademe { gec(&mut kod, g, &self.boru.kucult, &[b], false); }
        for (g, _, b) in h.kademe.iter().rev() { if let Some(b) = b { gec(&mut kod, g, &self.boru.yay, &[b], true); } }
        gec(&mut kod, &h.son, &self.boru.son, &[&h.son_bag], false);
        q.submit([kod.finish()]);
    }
    fn aglar(&self, p: &mut wgpu::RenderPass) {
        p.set_vertex_buffer(0, self.kose.slice(..));
        p.set_vertex_buffer(1, self.kopya.slice(..));
        p.set_index_buffer(self.indis.slice(..), wgpu::IndexFormat::Uint32);
    }
    fn bas(&self, p: &mut wgpu::RenderPass, c: &Cizim) {
        p.set_bind_group(1, &self.malzeme[c.malzeme as usize], &[]);
        p.draw_indexed(c.indis.clone(), c.taban, c.kopya.clone());
    }

    /// Çizilen resmi belleğe alır (RGBA)
    pub fn resim(&self, dev: &wgpu::Device, q: &wgpu::Queue) -> Result<image::RgbaImage, Hata> {
        let h = self.hedef.as_ref().ok_or_else(|| Hata::yeni("daha hiçbir şey çizilmedi"))?;
        let satir = (h.en * 4).div_ceil(256) * 256;
        let t = dev.create_buffer(&wgpu::BufferDescriptor { label: Some("okuma"), size: (satir * h.boy) as u64, usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ, mapped_at_creation: false });
        let mut kod = dev.create_command_encoder(&Default::default());
        kod.copy_texture_to_buffer(h.son_doku.as_image_copy(), wgpu::TexelCopyBufferInfo { buffer: &t, layout: wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(satir), rows_per_image: Some(h.boy) } }, wgpu::Extent3d { width: h.en, height: h.boy, depth_or_array_layers: 1 });
        q.submit([kod.finish()]);
        let (g, a) = std::sync::mpsc::channel();
        t.map_async(wgpu::MapMode::Read, .., move |r| { let _ = g.send(r); });
        dev.poll(wgpu::PollType::wait_indefinitely()).map_err(|e| Hata::yeni(format!("ekran kartı yanıt vermedi: {e}")))?;
        a.recv().ok().and_then(Result::ok).ok_or_else(|| Hata::yeni("resim okunamadı"))?;
        let b = t.get_mapped_range(..).map_err(|e| Hata::yeni(format!("resim okunamadı: {e}")))?;
        let v: Vec<u8> = b.chunks(satir as usize).flat_map(|s| s[..h.en as usize * 4].iter().copied()).collect();
        image::RgbaImage::from_raw(h.en, h.boy, v).ok_or_else(|| Hata::yeni("resim boyu tutmadı"))
    }
}

fn derinlik(g: &wgpu::TextureView, ilk: f32, sakla: bool) -> Option<wgpu::RenderPassDepthStencilAttachment<'_>> {
    Some(wgpu::RenderPassDepthStencilAttachment { view: g, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(ilk), store: if sakla { wgpu::StoreOp::Store } else { wgpu::StoreOp::Discard } }), stencil_ops: None })
}

/// Bağ düzeni iki doku ister; ikinciyi kullanmayan geçişlere hedef olmayan bir kademe verilir
fn son_yedek(l: &[wgpu::TextureView], i: usize) -> wgpu::TextureView {
    l[if i == 0 { KADEME - 1 } else { 0 }].clone()
}

/// El feneri bundan uzağa gölge düşürmez
const FENER_UZAK: f32 = 26.0;
fn fener_vp(f: &Fener) -> Mat4 {
    Mat4::perspective_rh(94.0f32.to_radians(), 1.0, 0.12, FENER_UZAK + 4.0) * Mat4::look_to_rh(f.yer, f.yon, if f.yon.y.abs() > 0.97 { Vec3::X } else { Vec3::Y })
}
fn kisi_malzeme(p: &KisiParca) -> Malzeme {
    Malzeme { ad: p.ad.into(), renk: [p.renk; 3], puruz: p.puruz, metal: p.metal, ortam: p.ortam, doku: if p.doku.is_some() { 0 } else { -1 }, normal: -1, olcek: [1.0; 2], guc: 1.0, saydam: p.saydam, kose: p.kose_rengi, cift: p.cift, ..Default::default() }
}
fn yumusat(a: f32, b: f32, x: f32) -> f32 { let t = ((x - a) / (b - a)).clamp(0.0, 1.0); t * t * (3.0 - 2.0 * t) }

fn ay_yonu(aydinlik: f32) -> Vec3 {
    Vec3::new(0.38, 0.72, -0.46).lerp(Vec3::new(-0.48, 0.80, 0.38), aydinlik.clamp(0.0, 1.0)).normalize()
}

/// Kutu ekranda görünüyor mu (dört yan düzlem ve arkası)
pub fn gorunur(vp: &Mat4, alt: Vec3, ust: Vec3) -> bool {
    let (x, y, w) = (vp.row(0), vp.row(1), vp.row(3));
    [w + x, w - x, w + y, w - y].iter().all(|d: &Vec4| d.x * if d.x > 0.0 { ust.x } else { alt.x } + d.y * if d.y > 0.0 { ust.y } else { alt.y } + d.z * if d.z > 0.0 { ust.z } else { alt.z } + d.w >= 0.0)
}

/// Penceresiz çizim için ekran kartı: komut satırı ve sınamalar kullanır. Güçlü karttan başlar; açılmayan kartı geçip sıradakini dener
pub fn penceresiz() -> Result<(wgpu::Device, wgpu::Queue, String), Hata> {
    pollster::block_on(async {
        let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
        let mut l = i.enumerate_adapters(wgpu::Backends::all()).await;
        l.sort_by_key(|a| match a.get_info().device_type { wgpu::DeviceType::DiscreteGpu => 0, wgpu::DeviceType::IntegratedGpu => 1, wgpu::DeviceType::VirtualGpu => 2, wgpu::DeviceType::Other => 3, wgpu::DeviceType::Cpu => 4 });
        let mut son = "Vulkan ya da DirectX 12 bilen kart yok".to_string();
        for a in l {
            let b = a.get_info();
            match a.request_device(&wgpu::DeviceDescriptor { label: Some("bagaj motoru"), required_limits: sinirlar(&a), ..Default::default() }).await {
                Ok((d, q)) => return Ok((d, q, format!("{} ({:?})", b.name, b.backend))),
                Err(e) => son = format!("{}: {e}", b.name),
            }
        }
        Err(Hata::yeni(format!("ekran kartı açılamadı. {son}")))
    })
}
/// Dünyanın köşe verisi büyük: kartın izin verdiği tampon boyu istenir
pub fn sinirlar(a: &wgpu::Adapter) -> wgpu::Limits {
    let s = a.limits();
    wgpu::Limits { max_buffer_size: s.max_buffer_size, max_storage_buffer_binding_size: s.max_storage_buffer_binding_size, max_texture_dimension_2d: s.max_texture_dimension_2d, ..Default::default() }
}

#[cfg(test)]
mod sinama {
    use super::*;
    #[test]
    fn ekran_disi_kutu_elenir() {
        let k = Kamera { konum: Vec3::ZERO, yon: 0.0, egim: 0.0, aci: 60.0 };
        let vp = k.vp(1.0);
        assert!(gorunur(&vp, Vec3::new(-1.0, -1.0, -6.0), Vec3::new(1.0, 1.0, -5.0)));
        assert!(!gorunur(&vp, Vec3::new(-1.0, -1.0, 5.0), Vec3::new(1.0, 1.0, 6.0)));
        assert!(!gorunur(&vp, Vec3::new(30.0, -1.0, -6.0), Vec3::new(31.0, 1.0, -5.0)));
        assert!(gorunur(&vp, Vec3::splat(-50.0), Vec3::splat(50.0))); // kamera içinde
    }
    #[test]
    fn kademeler_bire_kadar_iner_alfasiz_yer_rengi_bozmaz() {
        let r = image::RgbaImage::from_fn(4, 2, |x, _| if x % 2 == 0 { image::Rgba([200, 100, 50, 255]) } else { image::Rgba([0, 0, 0, 0]) });
        let l = kademeler(r, true);
        assert_eq!(l.iter().map(|k| (k.0, k.1)).collect::<Vec<_>>(), [(4, 2), (2, 1), (1, 1)]);
        assert_eq!(&l[1].2[..4], &[200, 100, 50, 128]);
    }
    #[test]
    fn tampon_boylari_golgelendiriciyle_ayni() {
        assert_eq!(size_of::<KareU>(), 5 * 64 + 16 * 16 + KISI * 16 + LAMBA * 32);
        assert_eq!((size_of::<MalzemeU>(), size_of::<NesneU>(), size_of::<Kopya>(), size_of::<Kose>(), size_of::<Parca>()), (96, 64, 64, 32, 48));
    }
}
