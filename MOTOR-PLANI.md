# BAGAJ motoru: gelecek planı

**Durum:** fikir aşamasında, yapımına başlanmadı. Yazıldığı tarih: 28 Aralık 2026.

## Kısa cevap

Yapılabilir. Oyunun altında çalışan sistem zaten BAGAJ Studio'ya ait: 63 dosya, yaklaşık 970 KB kod. Dışarıdan gelen iki parça var: üçgenleri ekrana çizen Three.js ve ara sahnelerin zaman çizelgesini tutan Theatre.js.

Eksik olan iki şey var. Motor bugün oyunun içine gömülü, ayrı duran bir parça değil. Bir de elle kullanılacak düzenleyicisi yok, her değişiklik kodla yapılıyor.

Hedef Unity'nin küçüğü değil, tek işi iyi yapan bir motor: **birinci şahıs, karanlık, hikâyeli, tarayıcıda açılan oyunlar.**

## Üç hedef

1. **Hayalet modu.** Yapay zekâ hakkı bittiğinde bile haritada serbestçe uçup her şeye bakabilmek.
2. **Elle düzeltme.** Havada duran bir kutuyu, eğri duran bir çiti fareyle tutup yerine koyabilmek.
3. **Yapay zekâya kolay motor.** Bir eşyanın yerini değiştirmek için binlerce satır kod okumak gerekmesin.

## Bugün elde olan

| Parça | Yeri | Yeni motorda |
|---|---|---|
| Çizim ve film efektleri (sis, yağmur, ıslak zemin, su yansıması, gren) | `src/efekt` | Olduğu gibi taşınır |
| Yürüme, eğilme, çarpma, yol bulma | `src/oyun/oyuncu.js`, `carpisma.js`, `yolbul.js` | Olduğu gibi taşınır |
| Araba sürüşü | `src/surus` | Olduğu gibi taşınır |
| İnsan bedeni, yüzler, konuşan ağız | `src/dunya/insan.js`, `src/oyun/kafa.js` | Taşınır, kişiler veriye dönüşür |
| Kovalayan düşman | `src/oyun/canavar.js` | Taşınır, BAGAJ'a özgü kısımlar ayrılır |
| Ses ve altyazı | `src/oyun/ses.js` | Olduğu gibi taşınır |
| Blender'dan model alma | `araclar/blender` | Olduğu gibi taşınır |
| Oyunu baştan sona oynayan sınama botu | `araclar/bot.js` | Taşınır, görevler veriden okunur |
| Eşyaların yeri | Kodun içinde, dağınık | **Yeniden yapılır:** tek bir dünya dosyası |
| Düzenleyici | Yok | **Yeni yapılır** |

## 1. Hayalet modu

Oyunun içinde gizli bir kip. Yapay zekâ gerektirmez, internet gerektirmez; oyun nasıl açılıyorsa öyle açılır.

| Tuş | İş |
|---|---|
| `F2` | Hayalet ol, bir daha basınca bedene dön |
| `W A S D`, `Boşluk`, `C` | Uç, yüksel, alçal |
| Fare tekerleği | Uçuş hızı |
| `1`–`9` | Kulübe, kamp, değirmen, kule, mezarlık, trafo, cami, türbe, zindan: oraya ışınlan |
| `T` | Zamanı durdur |
| `L` | Karanlığı aydınlat |
| `B` | Bertuğ'u gizle ya da göster |

Kurallar: duvarlardan geçilir, Bertuğ hayaleti görmez, kayıt bozulmaz, ölünmez.

Yayımlanan sürümde kapalı durur; adrese `?hayalet` yazınca açılır.

## 2. Elle düzeltme

Hayaletken bir eşyaya bakıp tıklamak onu seçer. Etrafında ince bir çerçeve çıkar, adı yazılır.

- Fareyle sürükle, tekerlekle döndür.
- **`G`: yere oturt.** Eşya altındaki ilk zemine kadar iner. Havada duran kutular için asıl tuş bu.
- `Ctrl+Z`: geri al.
- `Delete`: gizle.
- **"Havada duranlar" listesi:** motor haritayı tarar, altı boş kalan her eşyayı sıralar. Satıra tıklayınca oraya ışınlanılır.
- `Ctrl+S`: kaydet.

Kaydedilen dosya küçük ve okunur:

```json
{
  "kamp/kutu-3": { "y": -0.42 },
  "degirmen/korkuluk-1": { "x": 0.10, "don": 4 },
  "trafo/cit-7": { "gizle": true }
}
```

Oyun açılırken bu dosyayı okuyup düzeltmeleri uygular. Dosya bir sonraki yapay zekâ oturumuna verilirse düzeltmeler kalıcı olarak modele işlenir.

**Önce çözülmesi gereken:** bugün bir yapının bütün parçaları hız için tek modele kaynaklı. Tek tek seçilebilmeleri için her parçanın adı ve sınırları modelin yanına yazılmalı. Blender betikleri bu bilgiyi zaten biliyor, yazmaları yeterli.

## 3. Dünya dosyası

Eşyaların yeri koddan çıkar, düz yazı bir dosyaya geçer:

```json
{
  "yer": "kamp",
  "merkez": [112, -48],
  "esyalar": [
    { "ad": "cadir", "model": "kamp/cadir", "x": 3.2, "z": -1.5, "don": 20 },
    { "ad": "kutu-3", "model": "ortak/sandik", "x": 1.1, "z": 2.4, "ustunde": "masa" }
  ],
  "olaylar": [
    { "yakininda": 6, "soyle": "alp1", "sonra": "gorev:ates" }
  ]
}
```

`"ustunde": "masa"` yazınca yüksekliği motor hesaplar. Elle sayı yazılmadığı için eşyaların havada kalma sebebi baştan ortadan kalkar.

## 4. Yapay zekâ için komutlar

Yapay zekânın hakkını en çok tüketen iki iş, uzun kod okumak ve sonucu görmek için uğraşmak. Dört komut bunu kısaltır:

| Komut | Verdiği |
|---|---|
| `motor listele kamp` | O yerdeki eşyaların adı ve yeri, tek sayfada |
| `motor foto kamp --bak kutu-3` | Tek kare fotoğraf |
| `motor denetle` | Havada duran, duvara giren, ulaşılamayan her şeyin listesi |
| `motor oyna --zorluk kabus` | Bot oyunu bitirir; süre, ölüm sayısı ve takıldığı yer |

Yanına bir sayfalık `YAPAY-ZEKA.md` konur: hangi iş için hangi dosya, hangi komut. Hangi yapay zekâ gelirse gelsin oradan başlar.

## 5. Klasör düzeni

```
motor/       çizim, ses, hareket, düşman aklı, düzenleyici   (oyunu tanımaz)
oyunlar/
  bagaj/     dünya dosyaları, sözler, görevler, modeller     (motora dokunmaz)
  ikinci/    bir sonraki oyun
```

Ayrımın sınavı şu: `oyunlar/bagaj` silinse motor yine çalışmalı.

## Yapım sırası

Her adım tek başına işe yarar. Yarıda kalırsa BAGAJ bozulmaz.

| # | Adım | Boyu | Bitti sayılması için |
|---|---|---|---|
| 1 | Hayalet modu | Küçük | Dokuz yere uçulabiliyor, bedene dönünce oyun kaldığı yerden sürüyor |
| 2 | "Havada duranlar" listesi | Küçük | Bilerek havaya konan üç eşyanın üçünü de buluyor |
| 3 | Parça adları, seçme, yere oturtma, kaydetme | Orta | Elle düzeltilen kutu, sayfa yenilenince yerinde duruyor |
| 4 | Dört komut ve `YAPAY-ZEKA.md` | Orta | Yeni bir oturum hiç kod okumadan bir kutuyu taşıyabiliyor |
| 5 | Dünya dosyası: önce yalnız kamp, sonra öbür yerler | Büyük | Bot, BAGAJ'ı üç zorlukta da bitiriyor |
| 6 | Motoru ayrı klasöre almak | Büyük | Boş bir oyun, motorun üstünde tek başına açılıyor |
| 7 | İkinci oyun | Büyük | Aynı motorla başka bir hikâye |

**Önerilen başlangıç:** 1 ve 2. İkisi de küçük, haritayı hemen gezilebilir yapar ve havada duran her şeyi tek listede gösterir.

## Yapmayacakları

- Unity ya da Unreal'ın yerini tutmaz. Hazır eşya marketi, konsol çıkışı ve çok oyunculu düzeni olmaz.
- Fiziği basit kalır: yürüme, düşme, sürükleme, araba. Yumuşak cisim ve yıkılan bina olmaz.
- Üçgen çizen kısım sıfırdan yazılmaz. Three.js o işi iyi yapıyor; yerine yenisini yazmak çok emek ister, oyuna bir şey katmaz.

## Karar bekleyenler

- **Adı.** Öneri: *Karaçam*. İlk oyunun ormanından gelir.
- **Bilgisayara kurulan sürüm.** Şimdilik tarayıcı yetiyor. Steam düşünülürse aynı kod bir pencereye konur.
- **Kime açık olacağı.** Yalnız BAGAJ Studio için mi, yoksa GitHub'da herkese mi.
