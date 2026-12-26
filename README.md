# BagajOyunu

![BAGAJ](gorsel/readme/banner.jpg)

**Üç dakikalık kısa filmle açılan, tarayıcıda oynanan birinci şahıs korku oyunu.**

### [▶ Oyna: alokbi.itch.io/bagaj](https://alokbi.itch.io/bagaj)

Ücretsiz. Kurulum yok, bilgisayarda ve telefonda çalışır.

<table>
<tr>
<td width="270"><img src="gorsel/readme/onizleme.gif" width="252" alt="Dehlizde sürünerek gelen Bertuğ ve ormanda tüfekle kaçırılması"></td>
<td>

## Hikâye

6 Kasım 2024. Orman muhafızı Yiğit, telsizden gelen ihbar üzerine gece yarısı eski orman yoluna çıkar. Vardığında araba boştur, dörtlüleri yanıyordur, bagajdan ses geliyordur.

Dört defineci yerin altındaki bir mahzeni açmış, bedeni taşa bağlayan dört demir çiviyi sökmüş. Aşağıya dört kişi inmiş, yukarı beş kişi çıkmış. Beşincisi Bertuğ.

Bağlanmadan yanmıyor, yanmadan durmuyor. Dört çivi bulunacak, beden bağlanacak, hızarın kazanına kadar sırtta taşınacak.

</td>
</tr>
</table>

## Görüntüler

| | |
| --- | --- |
| ![Bertuğ ormanda kovalıyor](gorsel/readme/bertug.jpg) | ![Dua okununca Bertuğ çöküyor](gorsel/readme/dua.jpg) |
| ![Dehlizde sürünerek geliyor](gorsel/readme/dehliz.jpg) | ![Beden kazana veriliyor](gorsel/readme/kazan.jpg) |

![Yağmurlu gece yolu, direksiyon başı](gorsel/readme/yol.jpg)

## Neler var

- Altı bölüm, yaklaşık bir saat, iki ayrı son.
- Gören, duyan, arayan ve kovalayan bir cin. Saklanınca nefes tutmak gerekiyor.
- Gece sürüşü, dört ayrı mekân, yer altında bir labirent ve bulmacalar.
- Bertuğ'u durdurmanın yolları: yüzüne tutulan fener, işaret fişeği, okunan dua ve son bölümlerdeki tüfek.
- Türkçe seslendirme ve altyazı, kendiliğinden kayıt, üç zorluk.
- Klavye ve fare, dokunmatik ekran, oyun kolu.

## Kim kim

![Oyundaki kişiler](gorsel/readme/kim-kim.jpg)

## Açılış filmi

[![Filmin bütün kurgusu Theatre.js zaman çizelgesinde](film/gorsel/kurgu-masasi.jpg)](film/README.md)

Oyunu açan üç dakikalık film [Theatre.js](https://www.theatrejs.com) ile kurgulandı. Oyunda hazır videosu oynuyor; aslı tarayıcıda gerçek zamanlı çiziliyor ve kurgu masasıyla birlikte [`film/`](film/README.md) klasöründe duruyor.

## Tuşlar

| Tuş | İş |
| --- | --- |
| W A S D, fare | Yürüme, bakma |
| Shift | Koşma |
| C | Eğilme |
| E | Kullanma, basılı tutma |
| F | Fener |
| R | Pil değiştirme |
| G | İşaret fişeği |
| Q | Taş atma |
| T | Dua okuma, basılı tutarak |
| Sol tık ya da V | Tüfek, son bölümlerde |
| Boşluk | Saklanırken nefes tutma, sahne geçme |
| M | Harita, kâğıtlar, eşyalar |
| Esc | Duraklatma |

Arabada W gaz, S fren, A ve D direksiyon, F uzun far. Telefonda sol taraf yürütür, sağ taraf baktırır.

## Bilgisayarda çalıştırma

[Node.js](https://nodejs.org) kurulu olması yeter, başka bir şey indirilmez.

```bash
git clone https://github.com/Muhammedokbi/BagajOyunu.git
```

```bash
cd BagajOyunu && npm start
```

Ardından tarayıcıda `http://localhost:5173` açılır.

## itch.io paketi

```bash
araclar/dagitim/itch.sh cikti
```

`cikti/bagaj-itch.zip` doğrudan itch.io'ya yüklenir.

## Klasörler

| Yer | İçerik |
| --- | --- |
| `index.html`, `css/`, `src/main.js` | Site, menüler ve oyunun akışı |
| `src/oyun/` | Oyunun kendisi: görevler, Bertuğ, dehliz, karakterler, arayüz |
| `src/surus/` | Gece yolu ve sürüş |
| `src/dunya/`, `src/efekt/` | Orman, hava, ışık ve film görüntüsü |
| `model/` | Sürülen arabanın modeli |
| `ses/` | Sesler ve konuşmalar |
| `film/` | Açılış filminin kaynağı: Theatre.js kurgusu, sahneler, kurgu masası |
| `video/film.mp4` | Açılış filminin hazır videosu |
| `araclar/` | Yerel sunucu, sınama botu, ses ve model betikleri |

## Kullanılanlar

[Three.js](https://threejs.org) (MIT), [Theatre.js](https://www.theatrejs.com) (Apache 2.0), Barlow yazı tipi (SIL OFL), [Piper](https://github.com/rhasspy/piper) Türkçe sesleri (CC0). Sürülen arabanın modeli: Apex SRT. Yazılım: Muhammed Okbi. Kod, görüntü, ses ve metinler yapay zekâ ile üretildi.

> **Uyarı:** Cinayet, ceset, kan, ani yüksek ses ve parlayan ışık içerir. 16 yaş ve üzeri için. Kişiler, yerler ve plaka hayal ürünüdür.

---

**English:** BAGAJ ("Trunk") is a first-person horror game that runs in the browser and opens with a three-minute short film. Six chapters, about an hour, two endings. Turkish voice and subtitles only. The film is a real-time Theatre.js and Three.js piece; its source is in [`film/`](film/README.md). [Play it on itch.io](https://alokbi.itch.io/bagaj).
