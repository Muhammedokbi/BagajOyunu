# Bagaj Motoru

BAGAJ için sıfırdan yazılan oyun motoru ve düzenleyicisi. Rust ve C++. Unity, Unreal ya da Three.js kullanmaz.

![Düzenleyici: ortada yağmurda kameraya koşan Bertuğ, solda sahnedekiler ve harita, altta pozu ve kamera izleriyle zaman çizelgesi](../gorsel/readme/motor.jpg)

Şu an ne yapıyor:

- Oyunun bütün haritasını açıyor: orman, yol, dere, on yapı, dehliz. 3400'den fazla nesne adıyla listede.
- İçinde hayalet gibi uçuluyor; duvarlardan geçiliyor, dehlize iniliyor.
- Havada duran parçaları buluyor. Parça elle taşınıyor ya da tek tuşla yere oturuyor.
- Yapılan düzeltme oyuna geçiyor. Oyunun koduna dokunmak gerekmiyor.
- Sahneye kişi koyuyor: Bertuğ ve on bir arkadaşı, oyundaki iskeletleri, yüzleri ve pozlarıyla. Yürüyen kişi adımını yoluna göre kendi atıyor.
- Geceyi oyundaki gibi kuruyor: yağmur, sis, şimşek, gölge düşüren el feneri, karanlıkta parlayan gözler.
- Sahneyi videoya çekiyor: hareket bulanıklığıyla, yatay ya da dikey, doğrudan mp4.
- Oyunu paketliyor: itch.io zip'i, tek dosyalık `Bagaj.exe`, Linux programı.
- Aynı işlerin hepsi yazıyla da yapılıyor; yapay zekâ yardımcıları bu yolu kullanıyor.

Oyunun kendisi hâlâ tarayıcıda, Three.js ile çalışıyor. Motor onu değiştirmiyor, yalnız modellerini okuyor. Oyunun tamamının motora geçmesi için yol haritası: [`MOTOR-PLANI.md`](../MOTOR-PLANI.md).

## Açmak

Kurulum yok. Bu deponun tamamı indirilir (yeşil **Code** düğmesi, **Download ZIP**), klasör açılır:

| Sistem | Program |
| --- | --- |
| Windows 10, 11 | `motor/program/Bagaj Motoru.exe` |
| Linux | `motor/program/bagaj-motor` |

Program oyunun klasöründe durmalı; haritayı oradan okuyor. Windows ilk açılışta "bilinmeyen yayıncı" derse **Daha fazla bilgi**, sonra **Yine de çalıştır**. Program imzalı olmadığı için sorar.

Ekran kartı Vulkan ya da DirectX 12 bilmeli. Son on yılın bilgisayarları yeter.

## Tuşlar

| Tuş | Ne yapar |
| --- | --- |
| Sol tık | Nesne seçer |
| Çift tık, F | Seçilene yakından bakar |
| Sağ tık basılıyken fare | Çevreye bakar; W A S D ile uçar, Boşluk yükselir, C alçalır, Shift hızlanır |
| Orta tuş, tekerlek | Yana kaydırır, yaklaşır |
| F2 | Hayalet: paneller kapanır, fareyle bakılıp uçulur |
| Ok uçları | Seçili nesneyi o yönde taşır; Ctrl basılıyken 10 cm adımlarla |
| G | Nesneyi altındaki ilk şeye oturtur |
| N | Sıradaki havada duran parçaya gider |
| Delete | Nesneyi gizler, geri getirir; kişiyi sahneden alır |
| L, T | Gece ve aydınlık, el feneri |
| Z | Zaman çizelgesini açar, gizler |
| K, Boşluk | Bu ana kare koyar, oynatır |
| Ctrl+Z, Ctrl+Y, Ctrl+S | Geri alır, yineler, kaydeder |

## Film çekmek

1. Altta **Zaman çizelgesi** açılır (Z). Sahnenin adına basınca kayıtlı sahneler çıkar; **Yeni sahne** boş başlar. Hazır gelenler: `gezinti` (haritanın üstünde uçuş), `acilis` (fragmanın açılışı: yanıp sönen dörtlüler), `kosu` (Bertuğ yağmurda kameraya koşuyor), `kule` (kulenin dibinden sirene).
2. Solda **Kişi ekle**: seçilen kişi kameranın baktığı yere gelir. Okundan çekilip taşınır, pozu sağdan seçilir.
3. K'ye basılır, zaman ilerletilir, kişi gideceği yere çekilir. Yürüyeceği mi koşacağı mı hızından anlaşılır. Kamera için de aynısı: başka yere uçulur, K'ye basılır.
4. Yağmur, sis, şimşek, lambalar ve fener de zamana bağlanabilir: ayarın solundaki baklava işareti o ana kare koyar.
5. **Videoya çek**: yatay ya da dikey. Video `motor/cikti/` klasörüne yazılır.

Video için [ffmpeg](https://ffmpeg.org) gerekir: Windows'ta `ffmpeg.exe`, `Bagaj Motoru.exe`'nin yanına konur; Ubuntu'da `sudo apt install ffmpeg` yeter. Yoksa film PNG kareler olarak çıkar.

Sahneler `motor/dunya/sahneler/` içinde okunur bir JSON dosyasıdır.

## Düzeltme oyuna nasıl geçiyor

**Ctrl+S**, `model/duzeltmeler.json` dosyasını yazar. Oyun açılırken bu dosyayı okuyup aynı nesneleri aynı yere koyar ([`src/oyun/duzeltme.js`](../src/oyun/duzeltme.js)). Dosya boşsa oyun olduğu gibi kalır.

Bilinmesi gerekenler:

- Yalnız görüntü taşınır. Çarpışma kutuları ve görev noktaları oyunun kodundadır. Küçük eşyada fark etmez; duvar ya da kapı taşınırsa oyuncu eski yerine çarpar.
- Dehliz her oyunda yeniden kurulduğu için oradaki parçalar oynatılmaz. Arabalar da öyle.

## Paketlemek

Sağ üstteki kutu düğmesi. Çıkanlar `motor/cikti/` klasörüne yazılır.

| Paket | Ne işe yarar |
| --- | --- |
| `bagaj-itch.zip` | itch.io sayfasına yüklenir, tarayıcıda oynanır |
| `Bagaj.exe` | Tek dosya. Çift tıklanır, oyun kendi penceresinde açılır. Kurulum ve internet istemez |
| `Bagaj-linux.zip` | İçindeki `Bagaj` çalıştırılır |

`Bagaj.exe` oyunu Windows'ta hazır gelen Edge'in motoruyla, adres çubuğu olmayan bir pencerede açar. Linux'ta Chrome, Chromium, Edge ya da Brave arar. Kayıtlı oyunlar kullanıcının kendi klasöründe durur.

## Yazıyla kullanmak

Düzenleyici açılmadan, komutla:

```bash
motor/program/bagaj-motor nesneler kulube yatak
```

```bash
motor/program/bagaj-motor kare kulube/yatak-1 -o yatak.png --gece
```

```bash
motor/program/bagaj-motor oturt kulube/yatak-1
```

Haritanın istenen yerine kişi koyup resim çekmek (kişi:poz@x,z,yön):

```bash
motor/program/bagaj-motor kare kule --gece --kisi bertug:dort@-201.6,89.2,245 -o kule.png
```

Kadrajı kapatan ağaçları gizlemek (x, z, yarıçap; birden çok yazılabilir):

```bash
motor/program/bagaj-motor kare hizar --goz=-246,3,-80 --hedef=-259,12,-36 --seyrelt=-257,-52,17 --seyrelt=-257,-70,15 -o cami.png
```

Kayıtlı sahneyi dikey videoya çekmek:

```bash
motor/program/bagaj-motor film kosu --boy 1080x1920 --fps 24 --bulanik 8 -o kosu.mp4
```

Filmin yalnız bir parçasını yeniden çekmek (saniye olarak):

```bash
motor/program/bagaj-motor film kosu --aralik 1,1.5 -o kosu-kareler
```

`bagaj-motor yardim` hepsini yazar. Yanlış yazılan ek sessizce geçilmez, doğrusu söylenir. Her komuta `--json` eklenir; çıktı programların okuyacağı biçimde gelir.

## Kaynak koddan derlemek

Rust 1.85 ve bir C++ derleyicisi yeter.

```bash
cd motor && cargo run --release
```

```bash
cd motor && cargo test --release
```

`motor/araclar/derle.sh` iki sistemin programını birden üretir.

## Klasörler

| Yer | Dil | İçerik |
| --- | --- | --- |
| `agir/` | C++ | Ağır hesap: ışınla seçme, boşluk ölçme, havada duranları bulma |
| `cekirdek/` | Rust, WGSL | Harita, nesneler, kişiler, düzeltmeler, zaman çizelgesi, ekran kartıyla çizim. Kişilerin duruşu oyundan ölçülen örneklerle sınanır (`sinama/durus.json`, `node motor/araclar/durus.mjs` yeniler) |
| `masa/` | Rust | Düzenleyici penceresi, komut satırı, paketleme |
| `oynatici/` | Rust | `Bagaj.exe`'nin kendisi: içindeki oyunu açan küçük program |
| `dunya/` | veri | Oyundan dökülen harita: zemin, ağaçların yerleri, ışıklar, dokular. Harita değişince `node motor/araclar/dunya.mjs` yeniler. `sahneler/` içinde filmler |
| `program/` | | Hazır programlar |

Dışarıdan alınan parçalar: [wgpu](https://wgpu.rs) ekran kartıyla konuşur, [egui](https://github.com/emilk/egui) düğme ve yazıları çizer, [glam](https://github.com/bitshifter/glam-rs) matris hesabıdır. Hepsi açık kaynak (MIT ya da Apache 2.0). Motorun kendi kodu MIT.
