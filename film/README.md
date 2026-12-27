# BAGAJ: kısa film

![BAGAJ](gorsel/kapak.jpg)

**[BAGAJ oyununu](../README.md) açan üç dakikalık korku filminin kaynağı.**

Film bir video değil, izlendiği anda tarayıcıda çiziliyor. Kurgunun tamamı **Theatre.js** zaman çizelgesinde duruyor, görüntüyü **Three.js** çiziyor. Hazır model ya da doku yok: araba, orman, oyuncular, yağmur ve efektler kodla, konuşmalar Piper ile üretildi. Müzik: Karaçam V3.

Yalnızca izlemek için hazır video: [`video/film.mp4`](../video/film.mp4)

| | |
| --- | --- |
| ![Yağmurda yolun ortasında duran araba](gorsel/yol.jpg) | ![Radyonun sesini açan eldivenli el](gorsel/radyo.jpg) |
| ![Bagajın içinden görünen sürücü ve feneri](gorsel/bagaj.jpg) | ![Ormanda kaçan adam, arkasında dört ayak üstünde koşan Bertuğ](gorsel/kacis.jpg) |

## Hikâye

3 Kasım 2024, saat 02.47. Yağmurlu bir orman yolunda eski bir otomobil ilerliyor. Radyo, üç gündür kayıp olan Bertuğ'u anlatırken bagajdan bir ses geliyor. Sürücü sesi duyuyor ve radyoyu açıyor.

<details><summary>Sonu (sürprizi bozar)</summary>

Bertuğ'u öldüren, sürücünün kendisi. Bagaj boş çıkınca çıplak ayak izlerini izliyor, arkasını dönünce Bertuğ'la yüz yüze geliyor. Kaçarken bir gece önce kendi kazdığı çukurun başına kapaklanıyor. Üç şimşek ve bir kürek. Üç gün sonra aynı saatte aynı araba aynı yolda; bagajdan yine sesler geliyor. Bu kez radyonun sesini, bileğinde çivi deliği olan çamurlu bir el açıyor. Bertuğ'un kim olduğunu oyun anlatıyor.
</details>

## Çalıştırma

```bash
cd film && npm start
```

Film `http://localhost:5173` adresinde açılır. Kurulum gerekmez, Node.js yeterli. Oyunun sunucusu zaten açıksa film `http://localhost:5173/film/` adresinde de izlenir.

Tuşlar: boşluk oynatır ve duraklatır, sol/sağ ok 5 saniye atlar, `M` ses, `C` altyazı, `F` tam ekran.

## Kurgu masası

![Filmin bütün kurgusu Theatre Studio'da](gorsel/kurgu-masasi.jpg)

`http://localhost:5173/studyo.html` filmi Theatre Studio içinde açar (internet bağlantısı ister). Soldan bir nesne seçilince altta zaman çizelgesi ve anahtar kareler görünür. Düzenleme bitince **Bagaj > Export** ile alınan JSON, `src/film/bagaj.theatre-project-state.json` dosyasının yerine konur.

Aynı kurgu kodla da değiştirilebilir. `src/film/cekimler.js` 24 çekimin listesidir; şu komut listeyi Theatre durumuna çevirir:

```bash
node araclar/durum-uret.mjs
```

Bu komut JSON dosyasının üzerine yazar. Stüdyoda yapılan değişiklikler korunacaksa önce yedek alınmalı.

## Dosyalar

| Yer | İçerik |
| --- | --- |
| `src/film/zaman.js` | Çekim süreleri ve sesle ortak olay anları |
| `src/film/cekimler.js` | Kamera, araba, oyuncu, hava ve renk hareketleri |
| `src/film/kurgu.js` | Çekim listesini Theatre.js proje durumuna çeviren derleyici |
| `src/film/sahne.js` | Theatre.js nesneleri ve ses eşlemesi |
| `src/dunya/` | Yol, orman, araba, oyuncular, çukur |
| `src/efekt/` | Hacimsel ışık, yağmur, ön cam, gökyüzü, film rengi |
| `araclar/ses/` | Ses tasarımı ve miksaj (Python) |
| `araclar/video-cek.mjs` | Filmi kare kare MP4'e aktarır (Playwright ve ffmpeg ister) |

## Lisanslar

- Three.js: MIT
- Theatre.js core: Apache 2.0. Theatre Studio: AGPL 3.0, yalnızca `studyo.html` sayfasında CDN'den yüklenir
- Barlow yazı ailesi: SIL OFL 1.1 (`yazi/OFL-Barlow.txt`)
- Konuşmalar: Piper `tr_TR-fahrettin` ve `tr_TR-fettah` sesleri, CC0 veri kümesi

Filmdeki kişiler ve yerler hayal ürünü. Plakadaki 82, Türkiye'de olmayan bir il kodu.
