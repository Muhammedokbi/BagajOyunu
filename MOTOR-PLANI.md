# Motorun yol haritası

Karar: motor baştan sona **Rust ve C++**. Kod [`motor/`](motor/README.md) klasöründe.

## Neden ikisi birden

- **Rust** motorun gövdesi: harita, nesneler, çizim, pencere, dosyalar. Aynı koddan Windows, Linux ve Mac programı çıkıyor. Bellek hatalarını derlerken yakaladığı için yapay zekâ yardımcılarıyla yazmaya uygun: yanlış kod çoğu zaman hiç derlenmiyor.
- **C++** ağır hesap: milyonlarca üçgende ışın atma, çarpışma, tarama. Rust bunları doğrudan çağırıyor.

## Neredeyiz

| Adım | Durum |
| --- | --- |
| 1. Haritayı açıp içinde hayalet gibi gezmek | bitti |
| 2. Nesneleri adıyla listelemek, seçmek, taşımak, geri almak | bitti |
| 3. Havada duranları bulmak, yere oturtmak | bitti |
| 4. Düzeltmelerin oyuna geçmesi | bitti |
| 5. Zaman çizelgesi: kamera yolu, kare kare resim | bitti |
| 6. Paketleme: itch.io zip'i, Windows ve Linux programı | bitti |
| 7. Karakterler: gövde, yüz, saç, göz, iskelet, on bir poz, yürüme ve koşma | bitti |
| 8. Gece: yağmur, sis huzmesi, gölgeli el feneri, şimşek | bitti |
| 9. Sahneler ve film: kişi, fener ve hava zamana bağlanır, doğrudan mp4 çıkar | bitti |
| 10. Yürümek: yer çekimi, çarpışma, merdiven, eğilme | sırada |
| 11. Ses: yağmur, adımlar, konuşmalar, müzik; duvarın arkasından boğuk gelmesi | |
| 12. Bertuğ: görme, duyma, arama, kovalama | |
| 13. Görevler, bulmacalar, defter, menüler | |
| 14. Gece yolu ve araba | |
| 15. Ara sahneler: filmin Theatre.js kurgusunu okumak | |
| 16. Tarayıcı sürümü: aynı motor WebAssembly olarak | |

10 ile 15 arası bitene kadar oyun şimdiki hâliyle, tarayıcıda yaşıyor. İkisi aynı modelleri okuduğu için iş ikiye katlanmıyor: Blender'da değişen bir masa ikisinde de değişiyor.

## Çalışma kuralı

**Bu projede iş kendi motorumuzla yapılır.** Video çekimi, sayfa görseli, harita denetimi, paketleme önce motorla denenir. Motorda eksik bir şey çıkarsa etrafından dolaşılmaz, motora eklenir. Böylece hem iş biter hem motor büyür.

İşlerden motora geçenler:

| Nerede çıktı | Motora ne eklendi |
| --- | --- |
| Fragman tarayıcıdan kare kare, 2-3 saniyede bir kare çekiliyordu | `film` komutu: kişiler, yağmur, hareket bulanıklığı, doğrudan mp4 |
| `--goz=1,2,3` yazınca kamera yerinden oynamıyor, uyarı da vermiyordu | Ekler `=` ile de okunur; bilinmeyen ek hata verir ve doğrusunu söyler |
| `kule` hem yer hem sahne adı olunca motor verilen kamerayı sessizce yok sayıyordu | Sahne ancak `--zaman` yazılınca seçilir; sahne çekerken verilen kamera ve kişiler de işler |
| Kulenin çatısı motorda görünmüyordu | Döküm betiği sahneye ayrıca konan yapıları da bulur (kulenin çatısı, çadırlar, değirmenin arkası) |
| Şimşek çakınca haritanın kıyısındaki dik duvarlar ortaya çıkıyordu | Gece uzaktakiler arkalarındaki göğe karışır |
| K'ye bastıktan sonra kişi taşınınca başlangıç yeri de oynuyordu | Sabit değer ile zaman karesi birbirinden ayrı tutulur |
| Filmin yalnız son saniyesi yanlıştı, düzeltmek için on dakika baştan çekmek gerekiyordu | `film --aralik 6.5,7`: yalnız o parça çekilir, kareler eskilerinin yerine oturur |
| Bertuğ kameranın dibine gelince fener yüzünü bembeyaz yakıyordu | Fener çok yakındakini kısarak aydınlatır |
| Ağır çizimde ok fareyi kaçırıyor, çekişin son parçası kayboluyordu | Tutma farenin ilk basıldığı yere bakar; bırakıldığı karede son parça da uygulanır |
| Arabanın dörtlüleri videoda sonradan boyanarak söndürülüyordu, kara leke kalıyordu | Lambaların gücü zamana bağlanır: dörtlü yanıp söner, sahnenin ortasında elektrik kesilir |
| Banner için cami çekilirken önündeki ağaçlar minareyi kapatıyordu | `--seyrelt x,z,yarıçap`: o dairedeki ağaçlar çekimde görünmez; sahne dosyasına da yazılır |
| Geri alma yalnız nesneleri biliyordu | Kişi, poz, kare ve fener değişiklikleri de aynı sırada geri alınır |

## Dürüst hesap

- Oyunun kuralları 1,2 MB'lık çalışan JavaScript. Hepsini Rust'a çevirmek bu motorun yapıldığından çok daha büyük bir iş; bölüm bölüm yapılmalı, her bölüm oyunun şimdiki hâliyle yan yana denenmeli.
- Kazanç: ekran kartı daha iyi kullanılır, kare hızı artar, `Bagaj.exe` tarayıcıya ihtiyaç duymaz.
- Unity ya da Unreal'in yerini tutmaz. Hazır mağazası, telefon paketi, bin kişilik ekibi yok. Bu oyunun işini gören, içinin tamamı bilinen küçük bir motor.

## Yapay zekâyla çalışırken

- Her iş komutla yapılabilmeli. Yeni özellik önce `motor/masa/src/komut.rs` dosyasına, sonra düğmeye eklenir.
- Yardımcı gözüyle görebilmeli: `bagaj-motor kare` pencere açmadan resim çeker, ekran kartı olmayan bilgisayarda bile. `kare <sahne> --zaman 1.5` filmin tek bir anını gösterir; uzun çekimden önce birkaç ana bakılır.
- Nesne adları değişmez: `kulube/yatak-1`. Kayıtlar ve komutlar bu adla konuşur.
- Her değişiklikten sonra `cargo test --release`. Sınamalar gerçek haritayı açar; bozulan model hemen belli olur.
- Biçim değişirse iki yer birlikte değişir: `src/dunya/insan.js` ve `src/oyun/canavar.js` ile `motor/cekirdek/src/kisi.rs` (pozlar), `motor/cekirdek/src/duzeltme.rs` ile `src/oyun/duzeltme.js`, `araclar/blender/ortak.py` ile `motor/cekirdek/src/model.rs`.
