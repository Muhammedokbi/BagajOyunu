#include "agir.hpp"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <limits>
#include <unordered_map>
#include <vector>

namespace {

constexpr float KARE = 0.035f; // iki nesne bundan yakınsa birbirine değiyor sayılır
constexpr uint32_t YOK = std::numeric_limits<uint32_t>::max();
constexpr float SONSUZ = std::numeric_limits<float>::infinity();

struct V3 {
    float x = 0, y = 0, z = 0;
    float operator[](int i) const { return i == 0 ? x : i == 1 ? y : z; }
};
V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
V3 operator*(V3 a, float k) { return {a.x * k, a.y * k, a.z * k}; }
float nokta(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
V3 capraz(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
float boy(V3 a) { return std::sqrt(nokta(a, a)); }
V3 enaz(V3 a, V3 b) { return {std::min(a.x, b.x), std::min(a.y, b.y), std::min(a.z, b.z)}; }
V3 encok(V3 a, V3 b) { return {std::max(a.x, b.x), std::max(a.y, b.y), std::max(a.z, b.z)}; }

struct Kutu {
    V3 a{SONSUZ, SONSUZ, SONSUZ}, b{-SONSUZ, -SONSUZ, -SONSUZ};
    void ekle(V3 p) { a = enaz(a, p); b = encok(b, p); }
    void ekle(const Kutu &k) { a = enaz(a, k.a); b = encok(b, k.b); }
};

struct Dugum { // sag == 0: yaprak
    Kutu k;
    uint32_t ilk = 0, sayi = 0, sag = 0;
};

/// Seyrek ızgara: her karede ilk gelen parça durur. Açık adresli tablo: std::unordered_map'ten kat kat hızlı
class Izgara {
public:
    explicit Izgara(size_t beklenen) { size_t b = 1 << 12; while (b < beklenen * 2) b *= 2; a.assign(b, BOS); d.resize(b); }
    static uint64_t anahtar(int x, int y, int z) { return (uint64_t(uint32_t(x + (1 << 20)) & 0x1fffff) << 42) | (uint64_t(uint32_t(y + (1 << 20)) & 0x1fffff) << 21) | uint64_t(uint32_t(z + (1 << 20)) & 0x1fffff); }
    /// Kare boşsa n yazılır; dolu ya da yeni yazılan değer döner
    uint32_t koy(uint64_t k, uint32_t n) {
        if (sayi * 10 > a.size() * 6) buyut();
        const size_t i = bul(k);
        if (a[i] == BOS) { a[i] = k; d[i] = n; sayi++; }
        return d[i];
    }
    uint32_t koy(int x, int y, int z, uint32_t n) { return koy(anahtar(x, y, z), n); }
    uint32_t bak(int x, int y, int z) const { const size_t i = bul(anahtar(x, y, z)); return a[i] == BOS ? YOK : d[i]; }

private:
    static constexpr uint64_t BOS = ~uint64_t(0);
    std::vector<uint64_t> a;
    std::vector<uint32_t> d;
    size_t sayi = 0;
    size_t bul(uint64_t k) const {
        const size_t m = a.size() - 1;
        uint64_t h = k * 0x9E3779B97F4A7C15ull;
        size_t i = size_t(h ^ (h >> 32)) & m;
        while (a[i] != BOS && a[i] != k) i = (i + 1) & m;
        return i;
    }
    void buyut() {
        std::vector<uint64_t> ea(a.size() * 2, BOS);
        std::vector<uint32_t> ed(ea.size());
        ea.swap(a);
        ed.swap(d);
        for (size_t i = 0; i < ea.size(); i++) if (ea[i] != BOS) { const size_t y = bul(ea[i]); a[y] = ea[i]; d[y] = ed[i]; }
    }
};

} // namespace

struct Agir {
    std::vector<V3> p, asil;    // köşeler: şimdiki ve ilk yerleri
    std::vector<uint32_t> ix;   // üçgen köşeleri
    std::vector<uint32_t> no;   // üçgenin nesnesi
    std::vector<uint32_t> sira; // ağacın yaprak sırası
    std::vector<Dugum> d;
    std::vector<Kutu> kutu;                // nesne kutuları
    std::vector<std::vector<uint32_t>> uc; // nesnenin üçgenleri
    std::vector<uint32_t> ada;             // üçgenin adası: nesnenin birbirine bağlı parçası
    std::vector<std::vector<uint32_t>> adaUc; // adanın üçgenleri
    std::vector<uint32_t> adaNo;           // adanın nesnesi
    std::vector<float> zem;
    int nx = 0, nz = 0;
    float x0 = 0, z0 = 0, adim = 1;

    V3 kose(uint32_t t, int k) const { return p[ix[t * 3 + k]]; }
    Kutu ucgenKutu(uint32_t t) const { Kutu k; for (int i = 0; i < 3; i++) k.ekle(kose(t, i)); return k; }

    void kutular() {
        std::fill(kutu.begin(), kutu.end(), Kutu{});
        for (uint32_t t = 0; t < no.size(); t++) kutu[no[t]].ekle(ucgenKutu(t));
    }

    /// Ortadan ikiye bölerek ağaç kurar; yaprakta en çok 4 üçgen
    void agac() {
        const uint32_t n = uint32_t(no.size());
        sira.resize(n);
        std::vector<V3> orta(n);
        std::vector<Kutu> uk(n);
        for (uint32_t i = 0; i < n; i++) { sira[i] = i; uk[i] = ucgenKutu(i); orta[i] = (uk[i].a + uk[i].b) * 0.5f; }
        d.clear();
        d.reserve(n);
        if (n) bol(0, n, orta, uk);
    }
    uint32_t bol(uint32_t a, uint32_t b, const std::vector<V3> &orta, const std::vector<Kutu> &uk) {
        const uint32_t ben = uint32_t(d.size());
        d.emplace_back();
        Kutu k, m;
        for (uint32_t i = a; i < b; i++) { k.ekle(uk[sira[i]]); m.ekle(orta[sira[i]]); }
        const V3 e = m.b - m.a;
        const int ek = e.x > e.y && e.x > e.z ? 0 : e.y > e.z ? 1 : 2;
        d[ben].k = k;
        d[ben].ilk = a;
        d[ben].sayi = b - a;
        if (b - a <= 4 || e[ek] <= 0) return ben;
        const uint32_t o = (a + b) / 2;
        std::nth_element(sira.begin() + a, sira.begin() + o, sira.begin() + b, [&](uint32_t i, uint32_t j) { return orta[i][ek] < orta[j][ek]; });
        bol(a, o, orta, uk);
        const uint32_t s = bol(o, b, orta, uk);
        d[ben].sag = s;
        return ben;
    }

    /// Üçgenler oynayınca ağacın kutularını yapraktan köke tazeler (ağaç baştan kurulmaz)
    void tazele() {
        for (size_t i = d.size(); i-- > 0;) {
            Dugum &q = d[i];
            q.k = Kutu{};
            if (q.sag) { q.k.ekle(d[i + 1].k); q.k.ekle(d[q.sag].k); }
            else for (uint32_t s = q.ilk; s < q.ilk + q.sayi; s++) q.k.ekle(ucgenKutu(sira[s]));
        }
    }

    /// Her nesneyi birbirine bağlı parçalara ayırır: aynı yerdeki köşeler bağlı sayılır
    void adalar() {
        std::vector<uint32_t> bag(p.size());
        for (uint32_t i = 0; i < bag.size(); i++) bag[i] = i;
        auto kok = [&](uint32_t i) { while (bag[i] != i) i = bag[i] = bag[bag[i]]; return i; };
        std::unordered_map<uint64_t, uint32_t> yer;
        yer.reserve(p.size() / 2);
        for (uint32_t n = 0; n < uc.size(); n++) {
            yer.clear();
            for (uint32_t t : uc[n]) for (int k = 0; k < 3; k++) {
                const uint32_t v = ix[t * 3 + k];
                const V3 q = asil[v];
                const uint32_t e = yer.try_emplace(Izgara::anahtar(int(std::lround(q.x * 2000)), int(std::lround(q.y * 2000)), int(std::lround(q.z * 2000))), v).first->second;
                bag[kok(v)] = kok(e);
                bag[kok(ix[t * 3])] = kok(v);
            }
        }
        ada.assign(no.size(), 0);
        std::unordered_map<uint32_t, uint32_t> sayi;
        for (uint32_t t = 0; t < no.size(); t++) {
            const auto [i, yeni] = sayi.try_emplace(kok(ix[t * 3]), uint32_t(adaUc.size()));
            if (yeni) { adaUc.emplace_back(); adaNo.push_back(no[t]); }
            ada[t] = i->second;
            adaUc[i->second].push_back(t);
        }
    }

    static bool kutuya(const Kutu &k, V3 o, V3 ters, float en) {
        float t0 = 0, t1 = en;
        for (int i = 0; i < 3; i++) {
            float a = (k.a[i] - o[i]) * ters[i], b = (k.b[i] - o[i]) * ters[i];
            if (a > b) std::swap(a, b);
            t0 = std::max(t0, a);
            t1 = std::min(t1, b);
            if (t0 > t1) return false;
        }
        return true;
    }

    /// atla(üçgen): doğruysa o üçgen yok sayılır
    template <class F> Vurus isin(V3 o, V3 y, float en, F atla) const {
        Vurus v{-1, YOK, YOK, {0, 0, 0}};
        if (d.empty()) return v;
        const V3 ters{1 / (std::fabs(y.x) < 1e-12f ? 1e-12f : y.x), 1 / (std::fabs(y.y) < 1e-12f ? 1e-12f : y.y), 1 / (std::fabs(y.z) < 1e-12f ? 1e-12f : y.z)};
        uint32_t yig[64];
        int u = 0;
        yig[u++] = 0;
        while (u) {
            const uint32_t i = yig[--u];
            const Dugum &q = d[i];
            if (!kutuya(q.k, o, ters, en)) continue;
            if (q.sag) { yig[u++] = q.sag; yig[u++] = i + 1; continue; }
            for (uint32_t s = q.ilk; s < q.ilk + q.sayi; s++) {
                const uint32_t t = sira[s];
                if (atla(t)) continue;
                const V3 a = kose(t, 0), e1 = kose(t, 1) - a, e2 = kose(t, 2) - a, h = capraz(y, e2);
                const float det = nokta(e1, h);
                if (std::fabs(det) < 1e-12f) continue;
                const float f = 1 / det;
                const V3 r = o - a;
                const float bu = f * nokta(r, h);
                if (bu < 0 || bu > 1) continue;
                const V3 w = capraz(r, e1);
                const float bv = f * nokta(y, w);
                if (bv < 0 || bu + bv > 1) continue;
                const float z = f * nokta(e2, w);
                if (z <= 1e-5f || z >= en) continue;
                en = z;
                V3 n = capraz(e1, e2);
                const float L = boy(n);
                if (L > 0) n = n * (1 / L);
                if (nokta(n, y) > 0) n = n * -1.f;
                v = {z, t, no[t], {n.x, n.y, n.z}};
            }
        }
        return v;
    }

    float zemin(float x, float z) const {
        if (zem.empty()) return -SONSUZ;
        const float u = std::clamp((x - x0) / adim, 0.f, float(nx - 1) - 1e-3f), v = std::clamp((z - z0) / adim, 0.f, float(nz - 1) - 1e-3f);
        const int i = int(u), j = int(v);
        const float s = u - i, r = v - j;
        const float *q = &zem[size_t(j) * nx + i];
        return (q[0] * (1 - s) + q[1] * s) * (1 - r) + (q[nx] * (1 - s) + q[nx + 1] * s) * r;
    }

    /// ul: ölçülen üçgenler; atla: kendisi sayılan üçgenler
    template <class F> float bosluk(const std::vector<uint32_t> &ul, F atla) const {
        Kutu k;
        for (uint32_t t : ul) k.ekle(ucgenKutu(t));
        const float sinir = k.a.y + 0.05f + (k.b.y - k.a.y) * 0.15f;
        std::unordered_map<uint64_t, V3> alt; // 6 cm'lik her karede en alttaki köşe
        for (uint32_t t : ul)
            for (int i = 0; i < 3; i++) {
                const V3 q = kose(t, i);
                if (q.y > sinir) continue;
                auto [yer, yeni] = alt.try_emplace(Izgara::anahtar(int(std::lround(q.x / 0.06f)), 0, int(std::lround(q.z / 0.06f))), q);
                if (!yeni && q.y < yer->second.y) yer->second = q;
            }
        float en = 6;
        for (const auto &[_, q] : alt) {
            en = std::min(en, std::max(0.f, q.y - zemin(q.x, q.z)));
            const Vurus v = isin({q.x, q.y + 0.004f, q.z}, {0, -1, 0}, en + 0.01f, atla);
            if (v.uzaklik >= 0) en = std::min(en, std::max(0.f, v.uzaklik - 0.004f));
        }
        return en;
    }

    /// Her üçgenin yüzeyini noktalar; `f(kare x, y, z, ada, nokta)` çağrılır. En uzun kenara paralel sıralarla gidilir: ince uzun üçgenler boşuna yavaşlatmaz
    template <class F> void noktala(float kay, F f) const {
        const float A = KARE * 0.9f, K = 1 / KARE;
        for (uint32_t t = 0; t < no.size(); t++) {
            V3 a = kose(t, 0), b = kose(t, 1), c = kose(t, 2);
            const float ab = boy(b - a), bc = boy(c - b), ca = boy(a - c);
            if (bc > ab && bc >= ca) { const V3 y = a; a = b; b = c; c = y; }
            else if (ca > ab && ca > bc) { const V3 y = a; a = c; c = b; b = y; }
            const float uzun = boy(b - a), yuk = uzun > 0 ? boy(capraz(b - a, c - a)) / uzun : 0;
            const int sira = std::max(1, int(std::ceil(yuk / A)));
            int ex = INT32_MIN, ey = 0, ez = 0;
            for (int i = 0; i <= sira; i++) {
                const float s = float(i) / sira;
                const V3 p0 = a + (c - a) * s, p1 = b + (c - b) * s;
                const int n = std::max(1, int(std::ceil(uzun * (1 - s) / A)));
                for (int j = 0; j <= (i == sira ? 0 : n); j++) {
                    const V3 q = p0 + (p1 - p0) * (float(j) / n);
                    const int x = int(std::floor(q.x * K + kay)), y = int(std::floor(q.y * K + kay)), z = int(std::floor(q.z * K + kay));
                    if (x == ex && y == ey && z == ez) continue;
                    ex = x; ey = y; ez = z;
                    f(x, y, z, ada[t], q);
                }
            }
        }
    }
};

extern "C" {

Agir *agir_kur(const float *kose, size_t nk, const uint32_t *indis, size_t nu, const uint32_t *nesne, uint32_t nn) {
    auto *a = new Agir;
    a->p.resize(nk);
    for (size_t i = 0; i < nk; i++) a->p[i] = {kose[i * 3], kose[i * 3 + 1], kose[i * 3 + 2]};
    a->ix.assign(indis, indis + nu * 3);
    a->no.assign(nesne, nesne + nu);
    a->kutu.resize(nn);
    a->uc.resize(nn);
    for (uint32_t t = 0; t < nu; t++) a->uc[nesne[t]].push_back(t);
    a->asil = a->p;
    a->kutular();
    a->agac();
    a->adalar();
    return a;
}
void agir_birak(Agir *a) { delete a; }

void agir_yerlestir(Agir *a, uint32_t n, const float m[12]) {
    a->kutu[n] = Kutu{};
    for (uint32_t t : a->uc[n]) {
        for (int i = 0; i < 3; i++) {
            const uint32_t v = a->ix[t * 3 + i];
            const V3 q = a->asil[v];
            a->p[v] = {m[0] * q.x + m[1] * q.y + m[2] * q.z + m[3], m[4] * q.x + m[5] * q.y + m[6] * q.z + m[7], m[8] * q.x + m[9] * q.y + m[10] * q.z + m[11]};
        }
        a->kutu[n].ekle(a->ucgenKutu(t));
    }
    a->tazele();
}

Vurus agir_isin(const Agir *a, const float o[3], const float y[3], float en, uint32_t haric) { return a->isin({o[0], o[1], o[2]}, {y[0], y[1], y[2]}, en, [&](uint32_t t) { return a->no[t] == haric; }); }

void agir_zemin(Agir *a, const float *y, int nx, int nz, float x0, float z0, float adim) {
    a->zem.assign(y, y + size_t(nx) * nz);
    a->nx = nx;
    a->nz = nz;
    a->x0 = x0;
    a->z0 = z0;
    a->adim = adim;
}
float agir_zemin_y(const Agir *a, float x, float z) { return a->zemin(x, z); }
float agir_bosluk(const Agir *a, uint32_t n) { return n < a->kutu.size() && !a->uc[n].empty() ? a->bosluk(a->uc[n], [&](uint32_t t) { return a->no[t] == n; }) : 0; }
void agir_kutu(const Agir *a, uint32_t n, float alt[3], float ust[3]) { for (int i = 0; i < 3; i++) { alt[i] = a->kutu[n].a[i]; ust[i] = a->kutu[n].b[i]; } }

size_t agir_havada(const Agir *a, Havada *cikti, size_t kap) {
    const size_t n = a->adaUc.size();
    std::vector<std::vector<uint32_t>> kom(n);
    std::vector<uint8_t> bagli(n, 0);
    std::vector<uint32_t> sira;
    Izgara cift(1 << 14);
    size_t kac = 0;
    uint32_t sonM = YOK, sonE = YOK;
    double alan = 0; // tablonun boyu baştan yetsin diye yüzey alanı
    for (uint32_t t = 0; t < a->no.size(); t++) alan += boy(capraz(a->kose(t, 1) - a->kose(t, 0), a->kose(t, 2) - a->kose(t, 0))) * 0.5;
    const size_t kare = std::min(size_t(alan / (KARE * KARE) * 1.3) + a->no.size() / 2, size_t(1) << 25);
    Izgara g0(kare), g1(kare); // yarım kare kaydırılmış iki ızgara: sınıra denk gelen de yakalanır
    auto isle = [&](Izgara &g) {
        return [&](int x, int y, int z, uint32_t m, V3 q) {
            if (!bagli[m] && q.y < a->zemin(q.x, q.z) + 0.05f) { bagli[m] = 1; sira.push_back(m); }
            const uint32_t e = g.koy(x, y, z, m);
            if (e != m && !(m == sonM && e == sonE)) { sonM = m; sonE = e; if (cift.koy((uint64_t(std::min(m, e)) << 32) | std::max(m, e), 1u + uint32_t(kac)) == 1u + uint32_t(kac)) { kac++; kom[m].push_back(e); kom[e].push_back(m); } }
        };
    };
    a->noktala(0.f, isle(g0));
    a->noktala(0.5f, isle(g1));
    while (!sira.empty()) {
        const uint32_t i = sira.back();
        sira.pop_back();
        for (uint32_t k : kom[i]) if (!bagli[k]) { bagli[k] = 1; sira.push_back(k); }
    }
    std::vector<Havada> l;
    std::vector<uint32_t> havadaki;
    std::vector<uint8_t> yakinlar;
    for (uint32_t i = 0; i < n; i++) {
        if (bagli[i]) continue;
        uint8_t yakin = 0;
        for (uint32_t t : a->adaUc[i]) {
            for (int k = 0; k < 3 && !yakin; k++) {
                const V3 q = a->kose(t, k);
                const int X = int(std::floor(q.x / KARE)), Y = int(std::floor(q.y / KARE)), Z = int(std::floor(q.z / KARE));
                for (int x = -2; x < 3 && !yakin; x++) for (int y = -2; y < 3 && !yakin; y++) for (int z = -2; z < 3; z++) {
                    const uint32_t e = g0.bak(X + x, Y + y, Z + z);
                    if (e != YOK && e != i) { yakin = 1; break; }
                }
            }
            if (yakin) break;
        }
        yakinlar.push_back(yakin);
        havadaki.push_back(i);
    }
    // birbirine değen adalar tek parça sayılır; aynı nesnenin havadaki parçaları birlikte yazılır
    std::vector<int32_t> kume(n, -1);
    for (uint32_t b : havadaki) kume[b] = -2;
    for (size_t h = 0; h < havadaki.size(); h++) {
        if (kume[havadaki[h]] != -2) continue;
        const int32_t no = int32_t(l.size());
        std::vector<uint32_t> yig{havadaki[h]}, ucler;
        std::unordered_map<uint32_t, size_t> nesneler; // kümedeki nesneler ve üçgen sayıları
        uint8_t yakin = 0;
        kume[havadaki[h]] = no;
        Kutu k;
        while (!yig.empty()) {
            const uint32_t i = yig.back();
            yig.pop_back();
            yakin |= yakinlar[size_t(std::lower_bound(havadaki.begin(), havadaki.end(), i) - havadaki.begin())];
            nesneler[a->adaNo[i]] += a->adaUc[i].size();
            for (uint32_t t : a->adaUc[i]) { ucler.push_back(t); k.ekle(a->ucgenKutu(t)); }
            for (uint32_t e : kom[i]) if (kume[e] == -2) { kume[e] = no; yig.push_back(e); }
        }
        uint32_t nesne = 0;
        size_t cok = 0;
        for (const auto &[ad, sayi] : nesneler) if (sayi > cok) { cok = sayi; nesne = ad; }
        const V3 o = (k.a + k.b) * 0.5f, b = k.b - k.a;
        l.push_back({nesne, a->bosluk(ucler, [&](uint32_t t) { return kume[a->ada[t]] == no; }), {o.x, o.y, o.z}, {b.x, b.y, b.z}, yakin, uint8_t(cok < a->uc[nesne].size())});
    }
    std::sort(l.begin(), l.end(), [&](const Havada &p, const Havada &q) { return p.yakin != q.yakin ? p.yakin < q.yakin : p.bosluk > q.bosluk; });
    for (size_t i = 0; i < std::min(kap, l.size()); i++) cikti[i] = l[i];
    return l.size();
}
}
