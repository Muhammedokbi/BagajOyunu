// Bagaj Motoru'nun ağır hesap katmanı.
// Üçgen yığınını alır; ışın atar, seçer, havada duran nesneleri bulur.
// Dışarıya yalnız C arayüzü açılır: Rust (ya da başka bir dil) doğrudan çağırabilir.
#pragma once
#include <cstddef>
#include <cstdint>

extern "C" {

struct Agir; // içi gizli

struct Vurus {
    float uzaklik;  // ışın başından itibaren metre; değmediyse eksi
    uint32_t ucgen; // değilen üçgenin sırası
    uint32_t nesne; // üçgenin ait olduğu nesne
    float normal[3];
};

struct Havada {
    uint32_t nesne;
    float bosluk; // altındaki ilk şeye kadar, metre
    float orta[3], boy[3];
    uint8_t yakin; // 1: 7 cm çevresinde başka bir şey var (küçük aralık), 0: gerçekten havada
    uint8_t parca; // 1: nesnenin bütünü değil, bir parçası havada
};

/// kose: xyz xyz ...; indis: üçgen başına üç köşe; nesne: üçgen başına nesne numarası
Agir *agir_kur(const float *kose, size_t kose_sayisi, const uint32_t *indis, size_t ucgen_sayisi, const uint32_t *nesne, uint32_t nesne_sayisi);
void agir_birak(Agir *);

/// Nesneyi asıl yerine göre taşır. m: satır satır 3x4 dönüşüm; öncekinin üstüne eklenmez, yerine geçer
void agir_yerlestir(Agir *, uint32_t nesne, const float m[12]);

/// haric: yok sayılacak nesne (UINT32_MAX: yok)
Vurus agir_isin(const Agir *, const float bas[3], const float yon[3], float en_uzak, uint32_t haric);

/// Zemin yükseklik haritası: nx * nz değer, (x0, z0) köşesinden adim aralıkla
void agir_zemin(Agir *, const float *yukseklik, int nx, int nz, float x0, float z0, float adim);
float agir_zemin_y(const Agir *, float x, float z);

/// Nesnenin altındaki boşluk
float agir_bosluk(const Agir *, uint32_t nesne);
/// Yere kadar inen bir zincire değmeyen nesneler ve nesne parçaları. Dönen: bulunan sayı (en çok kap kadarı yazılır)
size_t agir_havada(const Agir *, Havada *cikti, size_t kap);
/// Nesnenin kutusu: alt köşe, üst köşe
void agir_kutu(const Agir *, uint32_t nesne, float alt[3], float ust[3]);
}
