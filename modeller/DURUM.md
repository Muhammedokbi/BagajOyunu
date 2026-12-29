# Modeller: hangisi bitti, hangisi eksik

Son güncelleme: 29 Aralık 2026

Bu klasörde oyunun Blender dosyaları var. Bir `.blend` dosyasını Blender'da açıp F12'ye basınca resmi çıkar; güneş, kamera ve dokular içinde hazır.

- `*.blend`: modeller
- `dokular/`: ahşap, taş, tuğla, pas, halı gibi dokular
- `onizleme/`: her modelin fotoğrafı

Oyun bu dosyaların küçültülmüş hâlini okur (`model/yer/*.bin.gz`). `.blend` dosyasında yapılan değişiklik oyuna kendiliğinden geçmez.

![Hepsi](onizleme/hepsi.jpg)

## Biten modeller

| Model | Dosya | İçinde ne var | Üçgen |
|---|---|---|---|
| Muhafız kulübesi | `kulube.blend` | kütük duvar, hartama çatı, veranda, soba, yatak, masa, çalışan kapı ve kepenkler, jeneratör kulübesi | 100 bin |
| Kamp | `kamp.blend` | iki çadır, tente, ateş, masa, sandıklar, dedektör sehpası, kazılmış çukurlar | 46 bin |
| Köprüler | `kopru.blend` | iki ahşap köprü, taş ayaklar, korkuluk | 20 bin |
| Değirmen | `degirmen.blend` | taş bina, kiremit çatı, dönen çark, su oluğu, taş kule, değirmen taşı | 144 bin |
| Yangın kulesi | `kule.blend` | çelik gergili altı katlı kule, kepenkli kabin, saç çatı ve paratoner; içinde adam boyu siren, telsiz masası, yatak, yön masası, kilitli dolap, yangın aletleri | 192 bin |
| Mezarlık | `mezarlik.blend` | taş duvar, kubbeli türbe, mezar taşları, demir kapı | 88 bin |
| Atölye | `atolye.blend` | testere, tuğla ocak, körük, kütükler, sürgülü kapılar | 177 bin |
| Cami | `cami.blend` | kubbe, minare, mihrap, minber, halı, avize, son cemaat yeri, merdiven | 214 bin |
| Trafo | `trafo.blend` | tuğla bina, trafo kazanı, pano, tel örgü, direkler | 62 bin |
| Zindan | `zindan.blend` | kemerler, sütunlar, lahit, kemik rafları, kafatası, parmaklık, taş kapı, su çarkı, iniş kuyusu, çıkış basamakları | 88 bin |
| Taş ağız ve çukur kapağı | `cikis.blend` | parmaklıklı çıkış, taş kapak, devrik çam | 17 bin |
| Eller ve defter | `eller.blend` | kalem tutan el, defter tutan el, fener tutan el | 41 bin |
| Aletler | `aletler.blend` | kürek, çifte, işaret tabancası, çivi, dedektör, odun | 9 bin |
| Tabela ve çuvallar | `esya.blend` | yön tabelası, üç çeşit çuval | 5 bin |
| Karakterler | `karakterler.blend` | on bir kişi ve Bertuğ: yüz, saç, göz, gözlük, kıyafet, eller, ayakkabılar | kişi başına 45-110 bin |
| Küçük eşyalar | `kucuk.blend` | pil, fişek, bidon, anahtar, muska, kundura, levye | 14 bin |
| Sürülen araba | gönderilen Apex SRT dosyası | olduğu gibi kullanılıyor | |

## Eksik modeller

| Model | Şu an nasıl | Sıra |
|---|---|---|
| Kaza yapan eski araba | kodla yontulmuş, yakından düzgün duruyor | 1 |
| Kefen ve bağlı beden | kodla yontulmuş | 2 |
| Ağaçlar, eğrelti ve çalılar | kodla üretiliyor, binlercesi var | 3 |
| Yol, bariyer ve arazi | kodla üretiliyor; yürünen yer burası olduğu için kodda kalacak | yok |

## Karakterler

Yüzler oyunun çizim tarzında, fotoğrafa bakılarak elle modellendi. Fotoğrafların kendisi oyunda, GitHub'da ya da zip dosyasında yok.

| Kişi | Oyunda | Yüz ve saç | Kıyafet |
|---|---|---|---|
| Kadir | arabada, yolda | bitti | muhafız montu |
| Devrim | kulübede | bitti | muhafız montu, kemer |
| Alperen | kampta | bitti | kamuflaj mont, kapüşon |
| Ömer | bagajda, değirmende | bitti, yaralı hâli de var | siyah kapüşonlu, kot, spor ayakkabı |
| Ozan | kulede | bitti | lacivert şişme mont |
| Berk | mezarlıkta | bitti | uzun yün palto, kırmızı atkı |
| Ahmet | trafoda | bitti | mavi iş tulumu, sarı şerit, turuncu eldiven |
| Okbi | atölyede | bitti | ekose gömlek, deri önlük |
| Mehdi | atölyede | bitti | gri kazak, kot |
| Bertuğ | kovalayan kişi | bitti | çıplak göğüs, yırtık pantolon |
| Yiğit | oyuncunun kendisi; arabanın aynasında görünüyor | bitti | muhafız montu |
| Erdem | yalnız telsizde sesi var; defterde çizimi var | bitti | yok |

## Büyük listenin durumu

| İstek | Durum |
|---|---|
| Kulübenin kapısı, demir kapı, trafodaki boşluk, köprüler, kule kapağı | bitti |
| Bulmaca açıkken oyunun durması | bitti |
| Üçüncü hatıra ve üç ayrı son | bitti |
| Mehdi'nin "Tüfeği al!" diye bağırması | bitti |
| Hikâye modunun kolaylaşması, ışık ve duayla kaçırma, saklanınca kurtulma | bitti, ölçüldü |
| Yağmur ve konuşma için ayrı ses ayarı, sakin değirmen, Berk'in tek sesi, hüzünlü şarkı | bitti |
| Defter: not ve karakalem çizim, sonradan okunması | bitti |
| Kanla yazılan duvar yazısı, gerçekçi su, tavandan damla | bitti |
| Alperen'in ateşe düşmesi, Ömer'in çarkta görünmesi | bitti |
| Bedeni zincirle bağlama sahnesi | bitti |
| Yapıların Blender'da yeniden modellenmesi | bitti |
| Cami ve altındaki atölye, camide güvenli bölge | bitti |
| Kalemin doğru tutulması | bitti |
| Karakterlerin yüzleri ve kıyafetleri | bitti |
| Aynada Yiğit, arkada kırmızı ışıkta Bertuğ | bitti; oyunda da filmde de var |
| Sürerken gözün direksiyona yakın durması | bitti |
| V3 fragmanı, dikey videolar, sayfa görselleri | bitti |
| Toplu selfie: Bertuğ çekiyor, ekip TEKNOFEST pozunda | bitti ([`selfi.py`](../araclar/blender/selfi.py)) |
| Kendi motorumuz (Rust ve C++), Windows ve Linux | bitti ([`motor/`](../motor/README.md)) |
