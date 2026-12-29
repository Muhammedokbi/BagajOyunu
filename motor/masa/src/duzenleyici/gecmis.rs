//! Geri alma: nesne düzeltmeleri ile sahnedeki değişiklikler (kişi, poz, kare, fener) tek sırada durur.

use bagaj_cekirdek::zaman::Cizelge;

enum Adim { Nesne, Sahne(Box<(Cizelge, Cizelge)>) }
/// Geri alınınca ya da yinelenince yapılacak iş
#[derive(Debug, PartialEq)]
pub(super) enum Is { Nesne, Sahne(Cizelge) }

#[derive(Default)]
pub(super) struct Gecmis { l: Vec<Adim>, sira: usize, son: Cizelge, nesne: usize }

const EN_COK: usize = 300;
/// Görünüş ayarı kaydederken yazılır; geri alınacak bir iş sayılmaz
fn ayni(a: &Cizelge, b: &Cizelge) -> bool { a.sure == b.sure && a.kisi == b.kisi && a.taban == b.taban && a.iz == b.iz }

impl Gecmis {
    pub(super) fn yeni(c: &Cizelge) -> Self { Self { son: c.clone(), ..Default::default() } }
    fn yaz(&mut self, a: Adim) {
        self.l.truncate(self.sira);
        self.l.push(a);
        if self.l.len() > EN_COK { self.l.remove(0); }
        self.sira = self.l.len();
    }
    /// Fare bırakılmışken her karede bakılır: son bakıştan beri ne değiştiyse bir adım olur, sürükleme de tek adımdır.
    /// `nesne`: nesne düzeltmelerinin geçmişte bulunduğu yer
    pub(super) fn bak(&mut self, c: &Cizelge, nesne: usize) {
        for _ in self.nesne..nesne { self.yaz(Adim::Nesne); }
        self.nesne = nesne;
        if !ayni(&self.son, c) { let once = std::mem::replace(&mut self.son, c.clone()); self.yaz(Adim::Sahne(Box::new((once, c.clone())))); }
    }
    /// Başka sahnenin adımları bu sahneye uygulanmaz; nesnelerinki kalır
    pub(super) fn sahne_acildi(&mut self, c: &Cizelge) {
        self.sira = self.l[..self.sira].iter().filter(|a| matches!(a, Adim::Nesne)).count();
        self.l.retain(|a| matches!(a, Adim::Nesne));
        self.son = c.clone();
    }
    pub(super) fn geri(&mut self) -> Option<Is> {
        self.sira = self.sira.checked_sub(1)?;
        Some(match &self.l[self.sira] { Adim::Nesne => { self.nesne = self.nesne.saturating_sub(1); Is::Nesne } Adim::Sahne(q) => { self.son = q.0.clone(); Is::Sahne(q.0.clone()) } })
    }
    pub(super) fn yinele(&mut self) -> Option<Is> {
        let a = self.l.get(self.sira)?;
        self.sira += 1;
        Some(match a { Adim::Nesne => { self.nesne += 1; Is::Nesne } Adim::Sahne(q) => { self.son = q.1.clone(); Is::Sahne(q.1.clone()) } })
    }
}

#[cfg(test)]
mod sinama {
    use super::*;
    use bagaj_cekirdek::cizim::Ayar;

    fn c(x: f32) -> Cizelge {
        let mut c = Cizelge { ad: "deneme".into(), ..Default::default() };
        c.kisi_ekle("bertug");
        c.degistir("kisi/bertug", "x", 0.0, x);
        c
    }
    #[test]
    fn surukleme_tek_adimdir_geri_alinir_yinelenir() {
        let mut g = Gecmis::yeni(&c(0.0));
        g.bak(&c(0.0), 0);
        assert_eq!(g.geri(), None, "değişmeyen sahne adım değildir");
        g.bak(&c(3.0), 0); // sürükleme bitince bir kez bakılır
        assert_eq!(g.geri(), Some(Is::Sahne(c(0.0))));
        assert_eq!(g.geri(), None);
        assert_eq!(g.yinele(), Some(Is::Sahne(c(3.0))));
        assert_eq!(g.yinele(), None);
    }
    #[test]
    fn nesne_ve_sahne_yapildiklari_sirayla_geri_alinir() {
        let mut g = Gecmis::yeni(&c(0.0));
        g.bak(&c(1.0), 0);
        g.bak(&c(1.0), 1); // araya bir nesne taşındı
        g.bak(&c(2.0), 1);
        assert_eq!(g.geri(), Some(Is::Sahne(c(1.0))));
        assert_eq!(g.geri(), Some(Is::Nesne));
        g.bak(&c(1.0), 0); // nesne geri alındı: bu yeni bir adım değil
        assert_eq!(g.geri(), Some(Is::Sahne(c(0.0))));
        assert_eq!(g.geri(), None);
        assert_eq!(g.yinele(), Some(Is::Sahne(c(1.0))));
        assert_eq!(g.yinele(), Some(Is::Nesne));
    }
    #[test]
    fn geri_aldiktan_sonra_yapilan_is_yinelenecekleri_siler() {
        let mut g = Gecmis::yeni(&c(0.0));
        g.bak(&c(1.0), 0);
        g.geri();
        g.bak(&c(5.0), 0);
        assert_eq!(g.yinele(), None);
        assert_eq!(g.geri(), Some(Is::Sahne(c(0.0))));
    }
    /// Kaydederken sahneye görünüş ayarı yazılır; bu, geri alınacak bir iş değildir
    #[test]
    fn kaydetmek_adim_sayilmaz() {
        let mut g = Gecmis::yeni(&c(0.0));
        g.bak(&Cizelge { ayar: Some(Ayar::gece()), ..c(0.0) }, 0);
        assert_eq!(g.geri(), None);
    }
    #[test]
    fn baska_sahne_acilinca_eski_sahnenin_adimlari_duser_nesneninki_kalir() {
        let mut g = Gecmis::yeni(&c(0.0));
        g.bak(&c(1.0), 0);
        g.bak(&c(1.0), 1);
        let yeni = Cizelge { ad: "baska".into(), ..Default::default() };
        g.sahne_acildi(&yeni);
        g.bak(&yeni, 1);
        assert_eq!(g.geri(), Some(Is::Nesne));
        assert_eq!(g.geri(), None);
    }
}
