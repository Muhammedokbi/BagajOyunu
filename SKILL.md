---
name: tarayici-korku-oyunu
description: "Tarayıcıda çalışan birinci şahıs oyun ve gerçek zamanlı kısa film yapmak için yazılım ve tasarım rehberi (Three.js, Theatre.js, saf JavaScript). Şu durumlarda kullanılır: BagajOyunu deposunda bir şey değiştirilecekse; Three.js ile oyun, ara sahne ya da film kurgusu yapılacaksa; korku oyunu yapay zekâsı, zorluk, zıplatma ya da ölüm sahnesi tasarlanacaksa; oyun botla sınanacak, itch.io'ya paketlenecek ya da fragmanı çekilecekse. Use when building or changing a browser horror game, a Theatre.js cutscene or film, or an itch.io HTML5 build."
---

# Tarayıcı korku oyunu: yazılım ve tasarım

BAGAJ'ın yapımında işe yarayan yöntem. Önce mantık, sonra görüntü; her adım sınanır, göze güvenilmez.

## Proje haritası

| Yer | Ne var |
| --- | --- |
| `src/oyun/oyun.js` | Oyunun durumu, adımı (`adim`) ve görüntüsü (`gorunum`), kayıt, zorluk tablosu |
| `src/oyun/gorev.js` | Bölümler, görevler, etkileşimler, bulmaca bağlantıları |
| `src/oyun/canavar.js` | Bertuğ: algı, durum makinesi, sinir, dört ayak koşusu |
| `src/oyun/yonetmen.js` | Gerilim yönetmeni: ne zaman çıkar, ne zaman zıplatır, ne zaman dinlendirir |
| `src/oyun/olum.js` | Sekiz ölüm sahnesi, kan, çekim kamerası |
| `src/oyun/bulmaca.js` | Tohumdan türeyen bulmacalar |
| `src/oyun/kisiler.js`, `hizarcilar.js` | Öbür karakterler |
| `src/oyun/metinler.js` | Bütün sözler, kâğıtlar, seslendirme dosya adları |
| `film/src/film/` | Filmin saati (`zaman.js`), çekim listesi (`cekimler.js`), Theatre.js durumu |
| `araclar/bot.js` | Oyunu gerçek kurallarla, ekransız bitiren sınama botu |

Çalıştırma: `npm start`, sonra `http://localhost:5173`.

## Yazılım kuralları

1. **Derleme adımı yok.** Düz ES modülleri, yerel kitaplıklar (`lib/`). Bir dosya bozulunca hata satırı doğrudan görünür. Her değişiklikten sonra `node --check`.
2. **Mantık ile görüntü ayrı.** `adim(dt)` sabit 1/60 sn ile yürür ve hiçbir görüntü değerine bakmaz; `gorunum(dt)` yalnız çizer. Bu ayrım botun saniyede yüzlerce saniyelik oyun oynamasını sağlar.
3. **Rastgelelik tohumludur.** Her bulmacanın kendi tohumu kayıtta durur. Girişte yalnız başlanmamış olanların tohumu değişir; çözülen sabit kalır. Üretilen her bulmacanın tek çözümü olduğu kodla kanıtlanır.
4. **Kayıt sürümlüdür.** Yeni alan eklenince sürüm artar, `#tasi` eski kaydı yenisine çevirir. Eski kayıt asla çöpe gitmez.
5. **Durumlar açık yazılır.** Oyunun tek bir `durum` değeri vardır (oyun, sahne, not, harita, pano, duraklat). Yeni pencere eklenince Esc, fare kilidi, oyun kolu ve duraklatma listelerine de eklenir.
6. **Uzun ses akışla çalar.** Kısa sesler tek dosyada parça parça durur, bir çizelgeyle bulunur. MP3 çözücüsünün başa eklediği gecikme dosyadaki işaretle ölçülür.
7. **Tek satırlık uzun kodda satır içi `//` kullanılmaz**, satırın kalanını yutar. `/* */` yazılır.

## Theatre.js ile film ve ara sahne

- **Tek saat.** Çekim süreleri ve olay anları (`şimşek`, `fren`, `düşüş`) bir dosyada durur. Görüntü de ses de o dosyaya bakar; biri değişince öbürü kaymaz.
- **Çekim listesi koddur.** Her çekim: kamera çerçevesi, varsayılanlar, izler. Bir betik bunu Theatre.js proje durumuna çevirir. Elle ince ayar kurgu masasında (`studyo.html`) yapılır.
- **Korkunun mantığı olmalı.** Karakter korkunç bir şey görürse sonraki çekimde bunun izi görünür: koşar, düşer, arkasına bakar, eli titrer. Korkup hiçbir şey olmamış gibi yürüyen karakter sahneyi öldürür.
- **Video kare kare alınır.** Her kare için zaman elle verilir (`tekKare(t, dt)`), bilgisayarın hızı sonucu etkilemez. Yalnız değişen çekimler yeniden çizilir.
- **Kesmede hareket bulanıklığı sıfırlanır.** Yoksa kamera iki açı arasında savrulmuş gibi görünür.

## Three.js ile görüntü

- Gölge düşüren tek ışık el feneridir. Öbür ışıklar bir havuzdan gelir; en yakın olanlar yanar.
- Yarı saydamlık yerine `alphaTest`: tel örgü, yaprak, kan. Sıralama derdi olmaz, sise doğru girer.
- Kan birikintisi yükseklik haritasıdır: eşik düştükçe leke kendiliğinden büyür.
- Karakterler tek iskelet sınıfından çıkar (`Figur`): `don` ile eklem döner, `uzan` ile el bir noktaya gider. Poz bir işlevdir, hazır animasyon dosyası gerekmez.
- Hareketli bir parçaya bağlanan beden o parçanın çocuğu yapılır; uzaklık hesabı parçanın dünyadaki yerinden alınır.

## Modeller ve yüzler

- **Model betikle yapılır, elle değil.** `araclar/blender/` altındaki her betik bir yapıyı baştan kurar. Betik çalışınca hem oyunun okuduğu küçük dosya (`model/yer/*.bin.gz`) hem açılıp bakılacak `.blend` çıkar. Bir ölçü değişince ikisi birden değişir.
- **Yuvarlak şeyler uzaklık işleviyle yontulur** (`sdf.py`): yüz, el, gövde, ayakkabı. Önce kaba, sonra yalnız yüzeyin çevresi ince hesaplanır; sonuç sadeleştirilir.
- **Doku üç boyutlu boyanır.** Dikiş, cep, fermuar ve damar, pikselin gövdedeki gerçek yerine göre çizilir; açılımın ek yerleri belli olmaz.
- **Kemik payı modelde gelir.** Her köşe en çok iki kemiğe bağlıdır ve bu bilgi köşe renginde taşınır. Oyun açılışta hesap yapmaz.
- **Beden araçtan sonra konur.** Arabadaki kişiler, araba o karede ilerledikten sonra yerleştirilir. Yoksa bir kare geride, koltuğun içinde kalırlar.
- **Fotoğrafa bakılır, fotoğraf kullanılmaz.** Yüzler oyunun çizim tarzında modellenir; kaynak fotoğraf depoya girmez. Gerçek bir kişinin yüzü ancak onun izniyle yapılır.

## Kendi motoru

- **İş önce kendi motorumuzla denenir.** Video çekimi, sayfa görseli, harita denetimi, paketleme motorla yapılır. Motorda eksik bir şey çıkarsa etrafından dolaşılmaz, motora eklenir ve `MOTOR-PLANI.md` içindeki tabloya yazılır.
- Oyunun kendi motoru `motor/` klasöründe: gövdesi Rust, ağır hesabı C++. Unity ya da Three.js kullanmaz. Oyuna dokunmaz; `model/yer/*.bin.gz` modellerini okur; yazdıkları `model/duzeltmeler.json` ile `motor/dunya/sahneler/*.json`.
- Haritayı görmek, ölçmek, düzeltmek için düzenleyici açmak gerekmez. `motor/program/bagaj-motor` komutları yeter: `yerler`, `nesneler kulube`, `havada`, `kare kulube/yatak-1 -o a.png`, `tasi`, `oturt`, `gizle`, `paketle`. Hepsine `--json` eklenir. Ekran kartı olmayan makinede de resim çeker.
- Film: sahne `motor/dunya/sahneler/<ad>.json` dosyasıdır (kamera, kişiler, pozlar, fener, hava). Uzun çekimden önce birkaç ana bakılır: `kare kosu --zaman 1.5 -o a.png`. Sonra `film kosu --boy 1080x1920 --fps 24 --bulanik 8 -o a.mp4`. Tek resme kişi koymak: `--kisi bertug:dort@x,z,yön`.
- Pozlar oyunun kendi pozlarıdır. Oyunda bir poz değişirse `motor/cekirdek/src/kisi.rs` de değişir; `node motor/araclar/durus.mjs` ölçümü yeniler, sınama ikisini karşılaştırır.
- Nesne adları Blender betiklerinden gelir: `with k.yerde(...): # açıklama` satırındaki açıklama nesnenin adı olur. Açıklamasız parça, onu koyan işlevin adını alır.
- Harita değişince (yapı yeri, orman, ışık) `node motor/araclar/dunya.mjs` dökümü yeniler; yalnız model değiştiyse gerekmez.
- Biçimler iki dilde yaşar, birlikte değişir: model dosyası (`ortak.py`, `model.js`, `model.rs`), düzeltme dosyası (`duzeltme.rs`, `duzeltme.js`).
- Her değişiklikten sonra `cd motor && cargo test --release`; dağıtılacak programlar `motor/araclar/derle.sh`.

## Korku tasarımı

- **Yönetmen.** Canavar rastgele dolaşmaz. Sakin, yaklaşma, kovalama ve soluk payı sırayla gelir; süreler zorluğa göre daralır.
- **Sinir çubuğu.** Oyuncunun her silahı (ışık, dua, tüfek) onu biraz daha kızdırır. Dolunca çıldırır. Böylece hiçbir çözüm bedava olmaz.
- **Zıplatma cimridir.** Aralarında en az bir dakika vardır; yalnız oyuncu serbestken, kapı açınca, harita kapanınca, saklanma yerinden çıkınca gelir. Yüz mutlaka aydınlatılır, karanlıkta kalan yüz korkutmaz.
- **Ölüm mekâna aittir.** Herkes bulunduğu yerin aletiyle ölür: ateş, çark, toprak, trafo, testere, kule. Ölüm oyuncu oradayken başlar ve kısa bir çekimle gösterilir; uzakta olursa kimse görmez, emek boşa gider.
- **Adalet.** Ölüm sahnesinden sonra canavar önce durup bakar. Oyuncunun kaçacak payı yoksa zorluk değil haksızlıktır.
- **Zorluk tek tabloda.** Algı, hız, arama, pil, fişek, sinir; hepsi yan yana durur ve botla ölçülür.

## Yazı ve arayüz

- Sözler kısa ve canlıdır: "Kapıyı kırıyor! Dayanın!" Resmî "-ınız" kullanılmaz. Her görev ne yapılacağını tek bakışta söyler.
- Ekranda yalnız gereken durur: görev, gizlenme gözü, sinir, pil ve eşya. Ölüm çekiminde hepsi çekilir.
- Sözlerin süresi yazının boyundan hesaplanır, seslendirme sonradan rahat sığar. Uzun konuşmalar sıraya girer, birbirini kesmez.
- Her iş klavye, dokunmatik ekran ve oyun koluyla yapılabilir.

## Sınama

1. **Bot.** `window.botKur(oyun).kos(süre)` oyunu baştan sona oynar. En az on ayrı tohum, üç zorluk. Bitmeyen oyunda botun yeri ve hedefi yazdırılır; önce botun mu oyunun mu takıldığı ayrılır.
2. **Göz.** Aynı an oyuncunun gerçek bakış açısından kare kare çekilir. Kodda doğru görünen sahne ağacın arkasında kalmış olabilir.
3. **Gerçek tuş.** Esc, tam ekran ve fare kilidi yalnız gerçek pencerede ve itch benzeri çerçevede anlaşılır. Tam ekranda Esc'i tarayıcı alır.
4. **Eski kayıt.** Her eski sürümden bir kayıt yüklenir.

## Yayın

- itch.io: 1000 dosya, açılmış hâli 500 MB, tek dosya 200 MB. Paket: `araclar/dagitim/itch.sh`.
- GitHub: tek dosya 100 MB. Dört kat büyük film depoya konmaz.
- Şifre, sunucu bilgisi ve özel not hiçbir pakete girmez; yüklemeden önce aranır.

## Yanında işe yarayan skill'ler

| İş | Skill | Kaynak |
| --- | --- | --- |
| Kodlamadan önce tasarım | `brainstorming`, `writing-plans`, `executing-plans` | obra/superpowers |
| Hata bulma ve sınama | `systematic-debugging`, `test-driven-development`, `verification-before-completion` | obra/superpowers |
| Kod gözden geçirme | `requesting-code-review`, `receiving-code-review` | obra/superpowers |
| Tarayıcıda sınama | `webapp-testing` | anthropics/skills |
| Site ve arayüz | `frontend-design` | anthropics/skills |
| Şablon görünümden kaçınma | `design-taste-frontend`, `impeccable`, `hallmark`, `anti-ui-slop` | Leonxlnx, pbakaus, Nutlope, uizze |
| Renk, yazı, düzen kararı | `ui-ux-pro-max`, `awesome-design-md` | nextlevelbuilder, VoltAgent |
| Erişilebilirlik denetimi | `web-design-guidelines` | Vercel |
| Kapak ve afiş | `canvas-design`, `banner-design` | anthropics/skills, nextlevelbuilder |
| Fragman ve kısa video | `video-use`, `brag` | browser-use, latent-spaces |
| Yayın öncesi güvenlik | `security-audit` | cloudflare/security-audit-skill |
| Sayfa metni ve bulunurluk | `copywriting`, `seo-audit` | coreyhaines31/marketingskills |

Sıra: tasarım, plan, küçük değişiklik, `node --check`, bot, göz denetimi, gerçek tuş, paket.
