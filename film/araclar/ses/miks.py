"""BAGAJ film sesi. Her şey burada sentezlenir; hazır ses kaydı yok (konuşmalar konusma.py'den).
Kullanım: python miks.py <konuşma-klasörü> <çıktı.wav> [stem-klasörü] [yalnız bu kanallar] [müzik.wav]
Müzik dosyası verilirse buradaki sentez müziğin yerine o kullanılır."""
import sys, json, pathlib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly, lfilter
from math import gcd

BURA = pathlib.Path(__file__).parent; Z = json.loads((BURA / 'zaman.json').read_text()); C, I, SURE = Z['CEKIM'], Z['ISARET'], Z['SURE']
SR = 44100; N = int(SURE * SR); KON = pathlib.Path(sys.argv[1]); rs = np.random.default_rng(1994); T = np.arange(N) / SR
B = lambda ad: C[ad]['bas']; S = lambda ad: C[ad]['son']

# ---------- araçlar ----------
def f_bant(x, lo, hi, d=2, axis=-1): return sosfilt(butter(d, [lo / (SR / 2), min(hi, 21500) / (SR / 2)], 'band', output='sos'), x, axis=axis).astype(np.float32)
def f_alcak(x, f, d=2, axis=-1): return sosfilt(butter(d, f / (SR / 2), 'low', output='sos'), x, axis=axis).astype(np.float32)
def f_yuksek(x, f, d=2, axis=-1): return sosfilt(butter(d, f / (SR / 2), 'high', output='sos'), x, axis=axis).astype(np.float32)
def beyaz(n, kanal=None): return rs.standard_normal(n if kanal is None else (kanal, n)).astype(np.float32)
def zarf(*nokta, n=N, t0=0.0): p = np.array(nokta, dtype=float); return np.interp(np.arange(n) / SR + t0, p[:, 0], p[:, 1]).astype(np.float32)
def cekim_kazanc(d, gecis=0.05):
    p = []
    for ad, v in d.items():
        a, b = (v, v) if np.isscalar(v) else v; p += [(B(ad) + gecis * 0.5, a), (S(ad) - gecis * 0.5, b)]
    return zarf(*sorted(p))
def sn(t): return int(round(t * SR))
def tt(sure): return np.arange(sn(sure)) / SR
def sonum(sure, tau, atak=0.002): t = tt(sure); return (np.exp(-t / tau) * np.minimum(1, t / atak)).astype(np.float32)
def pan(x, p): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)]).astype(np.float32) * 1.2
def koy(bus, x, t, g=1.0, p=0.0):
    x = pan(x, p) if x.ndim == 1 else x; i = sn(t); a, b = max(i, 0), min(i + x.shape[1], N)
    if b > a: bus[:, a:b] += g * x[:, a - i:b - i]
def ir(sure, tau, alcak=5000, yuksek=120, on=0.004): x = beyaz(sn(sure), 2) * np.exp(-tt(sure) / tau).astype(np.float32); x = f_yuksek(f_alcak(x, alcak, 1), yuksek, 1); x[:, :sn(on)] *= 0.1; return x / np.sqrt((x ** 2).sum(1).mean())
IR_ORMAN, IR_ARABA, IR_CUKUR, IR_BUYUK = ir(2.2, 0.42, 3200, 160), ir(0.16, 0.03, 2600, 180, 0.0005), ir(0.7, 0.13, 3800, 140, 0.002), ir(5.5, 1.5, 4200, 90, 0.02)
def yanki(x, h, islak=0.3): x = x if x.ndim == 2 else np.stack([x, x]); y = np.stack([fftconvolve(x[k], h[k])[:x.shape[1]] for k in (0, 1)]).astype(np.float32); return x * (1 - islak * 0.4) + y * islak
def yanki_kuyruk(x, h, islak, ek): return yanki(np.pad(x if x.ndim == 2 else np.stack([x, x]), ((0, 0), (0, sn(ek)))), h, islak)
def darbeler(oran, cekirdek, n=N, dag=(0.2, 1.0)): # seyrek darbe dizisi * çekirdek
    x = np.zeros(n, np.float32); k = rs.poisson(oran * n / SR); i = rs.integers(0, n, k); np.add.at(x, i, (rs.uniform(*dag, k) ** 2 * rs.choice([-1, 1], k)).astype(np.float32)); return fftconvolve(x, cekirdek)[:n].astype(np.float32)
class Ses(np.ndarray): # farklı boydaki sesler toplanınca kısa olan sessizlikle uzar
    def __add__(self, o):
        a, b = np.asarray(self), np.asarray(o)
        if b.ndim == 1 and len(a) != len(b): n = max(len(a), len(b)); a, b = np.pad(a, (0, n - len(a))), np.pad(b, (0, n - len(b)))
        return (a + b).view(Ses)
    __radd__ = __add__
def tin(f, tau, sure=None): sure = sure or tau * 6; t = tt(sure); return (np.sin(2 * np.pi * f * t) * np.exp(-t / tau)).astype(np.float32).view(Ses)
def osilator(f): return np.cumsum(2 * np.pi * np.asarray(f, dtype=np.float64) / SR)
def yavas(hiz, n=N, tohum=None): k = max(4, int(n / SR * hiz) + 3); p = rs.uniform(-1, 1, k); return np.interp(np.arange(n) / SR * hiz, np.arange(k), p).astype(np.float32)
bus = {k: np.zeros((2, N), np.float32) for k in ('yagmur', 'motor', 'efekt', 'radyo', 'muzik', 'ses')}

# ---------- yağmur ve rüzgâr ----------
def yagmur():
    w = beyaz(N, 2); taban = f_bant(w, 700, 3200, 1) * 0.42 + f_bant(beyaz(N, 2), 2800, 9500, 1) * 0.42 + f_bant(beyaz(N, 2), 90, 320, 1) * 0.16; taban *= 1 + 0.16 * yavas(0.35)
    tik = np.stack([darbeler(170, f_bant(np.pad(sonum(0.012, 0.0022, 0.0003), (0, 200)), 2600, 7800, 1) * 9) for _ in (0, 1)])
    yaprak = np.stack([darbeler(26, f_bant(beyaz(sn(0.03)), 700, 2600, 1) * sonum(0.03, 0.006, 0.0004) * 2.2) for _ in (0, 1)]) + np.stack([darbeler(5, tin(620, 0.012) * 0.8 + tin(1130, 0.008) * 0.5) for _ in (0, 1)])
    cek = sum(tin(f, d) * a for f, d, a in ((178, .016, 1), (262, .014, .8), (405, .010, .7), (640, .007, .6), (980, .004, .4)))
    cati = np.stack([darbeler(240, cek * 0.55) for _ in (0, 1)]) + f_alcak(taban, 900, 2) * 0.55
    kapali = f_alcak(np.stack([darbeler(330, cek * 0.8) for _ in (0, 1)]), 700, 2) + f_alcak(taban, 380, 2) * 0.8
    damla = np.zeros((2, N), np.float32)
    for t in np.arange(B('cukurPov'), S('cukurPov') + 1, 0.37): s = 0.05 + rs.uniform(0, .03); f0 = rs.uniform(500, 1000); x = np.sin(osilator(np.linspace(f0, f0 * 2.1, sn(s)))) * np.hanning(sn(s)); koy(damla, x.astype(np.float32), t + rs.uniform(0, .3), rs.uniform(.05, .2), rs.uniform(-.8, .8))
    k = lambda **d: cekim_kazanc({a: d.get(a, 0) for a in C})
    y = taban * k(kus=.40, arka=.52, teker=.55, gecis=.55, kapak=.52, savrulma=(.55, .40), inis=.46, bagajIci=.42, izler=.32, yanal=.24, fenerPov=.20, kacis=.30, kacisPov=.26, cukurGenel=.24, cukurPov=.22, kus2=.40, son=(.52, .40))
    y += tik * k(kus=.22, arka=.5, teker=.5, gecis=.5, kapak=.5, savrulma=.5, inis=.55, bagajIci=.5, izler=.3, yanal=.12, fenerPov=.1, kacis=.16, kacisPov=.12, cukurGenel=.12, cukurPov=.3, kus2=.22, son=.5) * 0.5
    y += yaprak * k(izler=.6, yanal=.8, fenerPov=.8, kacis=.8, kacisPov=.8, cukurGenel=.8, cukurPov=.55) * 0.5
    y += cati * k(pov=.50, pov2=.50, radyo=.42, yolda=.50, radyo2=.42)
    ac = zarf((I['kapakAc'][0], 0), (I['kapakAc'][1], 1)); bp = k(bagajPov=1); y += kapali * bp * (1 - ac) * .62 + (taban * .45 + tik * .2 + cati * .16) * bp * ac
    kp = k(kapanis=1); kv = zarf((I['kapakVur'], 0), (I['kapakVur'] + .02, 1)); y += (taban * .45 + tik * .2 + cati * .16) * kp * (1 - kv) + kapali * kp * kv * .6
    y += yanki(damla, IR_CUKUR, .5)
    # sonunda dış ses söner; darbe sonrası kulak çınlamasında yağmur boğulur
    y *= zarf((0, 0), (2.2, 1), (I['yuzyuze'] - 1.1, 1), (I['yuzyuze'] - .5, .35), (I['yuzyuze'] + .9, .5), (I['yuzyuze'] + 2, 1), (SURE - 4.6, 1), (SURE - 2.6, .22), (SURE - .2, .0))
    bog = zarf((I['darbe'], 0), (I['darbe'] + .03, 1), (I['darbe'] + 1.6, 1), (S('cukurPov'), .0)); y = y * (1 - bog) + f_alcak(y, 420, 2) * bog * 1.1
    r = f_bant(beyaz(N, 2), 160, 620, 1) * (0.5 + 0.5 * yavas(0.22)) + f_bant(beyaz(N, 2), 500, 1100, 2) * np.clip(yavas(0.3), 0, 1) * .6
    y += r * k(kus=.42, arka=.2, teker=.25, gecis=.25, kapak=.2, savrulma=.2, inis=.3, bagajIci=.2, izler=.35, yanal=.42, fenerPov=.36, kacis=.42, kacisPov=.42, cukurGenel=.42, cukurPov=.22, kus2=.42, son=.25) * .5
    return y * 0.17

# ---------- motor, lastik, silecek ----------
def motor():
    d, so = I['durdu'], I['sondu']; rpm = zarf((0, 2300), (12.5, 2380), (23.5, 2450), (28.5, 2420), (34, 2330), (41, 2450), (54, 2420), (I['fren'], 2480), (I['fren'] + .4, 1900), (d - .6, 1250), (d, 820), (so - .5, 700), (so, 240), (so + .3, 40), (B('kus2') - .1, 40), (B('kus2'), 2150), (S('radyo2'), 2250), (S('son') - 6, 2500), (S('son'), 2900))
    rpm = rpm * (1 + 0.012 * yavas(1.3) + 0.02 * yavas(9) * zarf((d - .5, 0), (d, 1), (so, 6))); f = rpm / 30; ph = osilator(f); x = np.zeros(N, np.float32)
    for k, a in ((.5, .34), (1, 1), (1.5, .30), (2, .72), (2.5, .16), (3, .42), (4, .30), (5, .20), (6, .15), (7, .10), (8, .08)): x += (a * np.sin(k * ph + rs.uniform(0, 6.28))).astype(np.float32)
    vur = np.clip(np.sin(ph), 0, 1) ** 3; x = np.tanh(x * .8) + f_bant(beyaz(N), 180, 1400, 1) * vur.astype(np.float32) * .8
    k = lambda **q: cekim_kazanc({a: q.get(a, 0) for a in C}); ya = zarf((0, 0), (2.5, 1), (so, 1), (so + .25, 0), (B('kus2') - .1, 0), (B('kus2') + 2, 1), (SURE, 1))
    dis = f_alcak(x, 1500, 1) * k(arka=(.30, .20), teker=.26, kapak=.30, savrulma=.26, son=(.30, .0)); uzak = f_alcak(x, 520, 2) * k(kus=(.10, .20), kus2=(.10, .20))
    ic = f_alcak(x, 260, 2) * 1.0 * k(pov=.30, pov2=.30, radyo=.26, yolda=.32, radyo2=.26) + f_bant(x, 300, 800, 1) * .05 * k(pov=1, pov2=1, radyo=1, yolda=1, radyo2=1)
    m = (dis + uzak + ic) * ya; m = np.stack([m, np.roll(m, 23)])
    hiz = zarf((0, 1), (I['fren'], 1), (I['durdu'], 0), (B('kus2') - .1, 0), (B('kus2'), .85), (SURE, 1.1)); l = f_bant(beyaz(N, 2), 380, 2600, 1) * (1 + .3 * yavas(3)) + f_bant(beyaz(N, 2), 2400, 7000, 1) * .55
    m += l * hiz * (k(kus=.10, arka=(.38, .30), teker=.62, kapak=.40, savrulma=.45, kus2=.10, son=(.40, .0)) + 0) * .36 + f_alcak(l, 520, 2) * hiz * k(pov=.62, pov2=.62, radyo=.5, yolda=.62, radyo2=.5) * .55
    # silecek
    sil = np.zeros((2, N), np.float32); P = 1.35; n = sn(P / 2)
    for i in range(int(SURE / (P / 2))):
        t = i * P / 2; ad = next((a for a in C if C[a]['bas'] <= t < C[a]['son']), None); g = {'pov': 1, 'pov2': 1, 'yolda': 1, 'radyo': .5, 'radyo2': .5}.get(ad, 0)
        if not g or (I['sondu'] < t < B('kus2')): continue
        e = np.sin(np.linspace(0, np.pi, n)) ** 1.4; w = f_bant(beyaz(n), 620 + 240 * (i % 2), 2200, 1) * e; gic = np.sin(osilator(330 + 90 * np.sin(np.linspace(0, 3.1, n)) + 24 * np.sin(np.linspace(0, 160, n)))) * e ** 6 * .10
        koy(sil, (w * .5 + gic).astype(np.float32), t, .34 * g, -.35 + .5 * (i % 2)); koy(sil, tin(118, .022) * .8 + tin(310, .012) * .4, t + P / 2 - .02, .30 * g, -.3 if i % 2 else .3)
    return m * .42 + yanki(sil, IR_ARABA, .5) * .5

# ---------- radyo: spiker, cızırtı, eski tango ----------
def oku(ad):
    x, r = sf.read(KON / f'{ad}.wav', dtype='float32'); g = gcd(SR, r); return resample_poly(x, SR // g, r // g).astype(np.float32)
def sikistir(x, esik=.18, oran=4, tau=.012): e = np.sqrt(f_alcak(x ** 2, 1 / (2 * np.pi * tau), 1).clip(1e-9)); g = np.where(e > esik, (e / esik) ** (1 / oran - 1), 1); return (x * g).astype(np.float32)
NOTA = lambda m: 440 * 2 ** ((m - 69) / 12)
EZGI = [(69, 1.5), (70, .5), (69, 1), (65, 1), (64, .5), (65, .5), (62, 3), (70, 1.5), (72, .5), (70, 1), (67, 1), (69, .5), (70, .5), (67, 3), (73, 1.5), (74, .5), (73, 1), (69, 1), (70, .5), (69, .5), (67, 1), (64, 2), (65, 1), (64, .5), (62, .5), (61, 1), (64, 1), (62, 4),
        (74, 1.5), (75, .5), (74, 1), (72, 1), (70, 1), (74, 3), (70, 1.5), (69, .5), (67, 1), (70, 1), (69, 4), (67, 1), (69, .5), (70, .5), (73, 2), (76, 1), (74, .5), (73, .5), (70, 1), (69, 1), (65, 1), (67, .5), (65, .5), (64, 1), (61, 1), (62, 4)]
AKOR = [(38, 62, 65, 69), (38, 62, 65, 69), (43, 62, 67, 70), (43, 62, 67, 70), (45, 61, 64, 67), (45, 61, 64, 67), (38, 62, 65, 69), (38, 62, 65, 69), (38, 60, 66, 69), (43, 62, 67, 70), (43, 62, 67, 70), (38, 62, 65, 69), (45, 61, 64, 67), (45, 61, 64, 67), (45, 61, 64, 67), (38, 62, 65, 69)]
def dil(f, sure, tit=5.2, der=.006): # akordeon dili
    t = tt(sure); y = np.zeros(len(t))
    for det, g in ((1.0, 1), (1.0062, .8), (.5, .35)): ph = osilator(f * det * (1 + der * np.sin(2 * np.pi * tit * t) * np.clip(t * 2.5 - .3, 0, 1))); y += g * sum(np.sin(k * ph) * a for k, a in ((1, 1), (2, .62), (3, .5), (4, .3), (5, .24), (6, .14), (7, .1), (9, .05)))
    e = np.minimum(1, t / .045) * np.minimum(1, (sure - t) / .07).clip(0); return (y * e * .22).astype(np.float32)
def keman(f, sure): t = tt(sure); ph = osilator(f * (1 + .009 * np.sin(2 * np.pi * 5.7 * t) * np.clip(t * 3 - .2, 0, 1))); y = sum(np.sin(k * ph) / k ** 1.15 for k in range(1, 12)); return (y * np.minimum(1, t / .11) * np.minimum(1, (sure - t) / .12).clip(0) * .20).astype(np.float32)
def tango(vurus=.652, tur=1, oktav=0):
    boy = sum(b for _, b in EZGI) * vurus; n = sn(boy + 1); y = np.zeros(n, np.float32); t = 0
    def e(x, at, g): i = sn(at); y[i:i + len(x)] += g * x[:max(0, n - i)]
    for k, (m, b) in enumerate(EZGI): s = b * vurus; e(dil(NOTA(m + oktav), s * .97), t, .85); (k >= 28) and e(keman(NOTA(m + 12 + oktav), s * .98), t, .42); t += s
    for o, (bas, *us) in enumerate(AKOR):
        for v in range(4): a = (o * 4 + v) * vurus; q = tt(.5); e((np.sin(osilator(NOTA(bas + 12 * (0 if v % 2 == 0 else 0)) * np.ones(len(q)))) * np.exp(-q / .16) + .4 * np.sin(2 * osilator(NOTA(bas) * np.ones(len(q)))) * np.exp(-q / .08)).astype(np.float32), a, .9 if v in (0, 2) else .5); [e(dil(NOTA(u), .16 if v != 3 else .1), a, .26) for u in us]
        [e(dil(NOTA(u), .12), (o * 4 + 3.5) * vurus, .2) for u in us]
    return y
def radyo():
    y = np.zeros(N, np.float32)
    for ad, t in (('haber1', 23.95), ('haber2', 28.75), ('haber3', 34.05), ('haber4', B('kus2') + 3.1), ('haber5', B('kus2') + 7.95)):
        x = sikistir(oku(ad)); i = sn(t); y[i:i + len(x)] += x * .9; print(f'   {ad}: {t:.2f} - {t + len(x) / SR:.2f}')
    tg = tango(); tur = lambda bas, son, g: (sn(bas), sn(son), g); sarki = np.zeros(N, np.float32)
    # ilk çalış: radyoda başlar, motorla birlikte bant gibi yavaşlayıp ölür
    a, k = sn(41.9), sn(I['sondu'] + .9); hiz = zarf((0, 1), (I['sondu'] - .35, 1), (I['sondu'] + .8, .12), (SURE, .12))[a:k]; ph = np.cumsum(hiz * (1 + .0016 * np.sin(np.arange(k - a) / SR * 2 * np.pi * .8))); sarki[a:k] = np.interp(ph + sn(vb(8)), np.arange(len(tg)), tg)
    b, c = sn(B('radyo2') + 4.9), sn(S('son') - 6.4); w = np.arange(c - b); sarki[b:c] = np.interp(w * (1 + .0015 * np.sin(w / SR * 5)) + sn(vb(8)), np.arange(len(tg)), tg)
    d1, d2 = I['dugme1'], I['dugme2']; sarki *= zarf((41.9, 0), (43, .34), (d1[0], .34), (d1[1], 1.05), (I['sondu'], 1.0), (I['sondu'] + .9, 0), (B('radyo2') + 4.9, 0), (B('radyo2') + 5.8, .34), (d2[0], .34), (d2[1], 1.05), (B('son') + 3, 1), (S('son') - 6.4, .0))
    plak = darbeler(16, sonum(.004, .0008, .0001) * 6) * .10 + f_bant(beyaz(N), 900, 3800, 1) * .025; y += (sarki * .55 + plak * (np.abs(f_alcak(np.abs(sarki), 4, 1)) > .004))
    # cızırtı
    cz = f_bant(beyaz(N), 500, 4600, 1); par = darbeler(38, sonum(.006, .0012, .0001) * 8) * .3; gz = zarf((23.4, 0), (23.7, .30), (24.0, .05), (27.6, .05), (28.2, .20), (28.7, .05), (32.8, .05), (33.4, .24), (33.9, .05), (38.8, .06), (39.35, .95), (40.9, .85), (41.8, .55), (42.3, .07), (I['sondu'], .06), (I['sondu'] + .3, 0), (B('kus2') + 1.6, 0), (B('kus2') + 2.3, .28), (B('kus2') + 3, .05), (B('kus2') + 7.6, .06), (B('radyo2') + 2.9, .06), (B('radyo2') + 3.4, .95), (B('radyo2') + 4.4, .7), (B('radyo2') + 5.4, .07), (S('son') - 7, .05), (S('son') - 6, 0))
    y = y * (1 - np.clip(gz - .3, 0, 1) * 1.2).clip(0, 1); isl = np.sin(osilator(1500 + 900 * yavas(1.7) + 500 * yavas(6))) * np.clip(gz - .35, 0, 1) * .10; y += (cz * .5 + par) * gz + isl.astype(np.float32)
    y *= (1 + .10 * yavas(2.2)); y = np.tanh(f_bant(y, 300, 3500, 2) * 1.7) * .62; y += f_bant(y, 1500, 3000, 1) * .5
    k = lambda **q: cekim_kazanc({a: q.get(a, 0) for a in C}); ic = k(pov=.8, pov2=.8, radyo=1, yolda=.95, radyo2=1) ; dis = k(teker=.95, gecis=.9, kapak=.42, savrulma=.5, kus2=1.0, son=(.5, .2), arka=.8)
    return yanki(np.stack([y * 1.0, y * .92]) * ic, IR_ARABA, .55) * .62 + yanki(f_alcak(y, 2900, 1), IR_ORMAN, .10) * dis * .66
def vb(olcu): return olcu * 4 * .652

# ---------- olay sesleri ----------
def tak(g=1.0, parlak=1.0):
    t = tt(.7); x = np.sin(osilator(52 + 60 * np.exp(-t / .028))) * np.exp(-t / .13) * 1.25; x = x.astype(np.float32)
    for f, a, d in ((141, .5, .10), (208, .45, .09), (292, .36, .11), (396, .30, .07), (538, .24, .06), (701, .2, .05), (934, .15 * parlak, .04), (1290, .1 * parlak, .03), (2130, .06 * parlak, .02)): x += (a * np.sin(2 * np.pi * f * rs.uniform(.985, 1.015) * t + rs.uniform(0, 6)) * np.exp(-t / d)).astype(np.float32)
    x += f_bant(beyaz(len(t)), 200, 2600, 1) * np.exp(-t / .009).astype(np.float32) * .8
    for j in range(4): i = sn(.045 + j * .032 + rs.uniform(0, .012)); s = f_bant(beyaz(sn(.03)), 700, 3600, 1) * sonum(.03, .006); x[i:i + len(s)] += s * .30 * parlak * .7 ** j # kapağın tıkırtısı
    return np.tanh(x * 1.1 * g).astype(np.float32)
def gok(guc=1.0, yakin=.5, sure=6.0):
    n = sn(sure); t = np.arange(n) / SR; g = np.zeros((2, n), np.float32)
    for k in (0, 1):
        r = f_alcak(np.cumsum(beyaz(n)) * .02, 170, 2); r = f_yuksek(r, 24, 2); r /= np.abs(r).max() + 1e-9; e = np.exp(-t / 1.7) * (.55 + .45 * np.abs(yavas(3.2, n))) * np.minimum(1, t / (.02 + .3 * (1 - yakin))); g[k] = r * e * 1.3
        for j in range(7): i = sn(rs.uniform(0, .32) * (j > 0)); s = f_bant(beyaz(sn(.5)), 160, 5200, 1) * sonum(.5, rs.uniform(.03, .12), .001); g[k, i:i + len(s)] += s * yakin * (.95 if j == 0 else rs.uniform(.15, .55))
    return np.tanh(g * guc * 1.2).astype(np.float32)
def adim(tur='orman'):
    if tur == 'asfalt': x = f_bant(beyaz(sn(.16)), 260, 2200, 1) * sonum(.16, .018, .001) + np.pad(tin(88, .02) * .8, (0, sn(.16)))[:sn(.16)] + f_bant(beyaz(sn(.16)), 2600, 8000, 1) * sonum(.16, .045, .012) * .35
    elif tur == 'ciplak': x = f_bant(beyaz(sn(.13)), 480, 3000, 1) * sonum(.13, .014, .001) * .8 + f_bant(beyaz(sn(.13)), 1800, 6500, 1) * sonum(.13, .03, .02) * .3
    else:
        n = sn(.34); t = tt(.34); v = f_bant(beyaz(n), 130, 900, 1) * (np.exp(-t / .05) + .7 * np.exp(-((t - .16) / .035) ** 2)); h = f_bant(beyaz(n), 1700, 7000, 1) * (np.exp(-((t - .03) / .03) ** 2) * .5 + np.exp(-((t - .17) / .05) ** 2) * .4); x = (v * 1.2 + h * .7 + np.pad(tin(70, .03) * .7, (0, n))[:n]).astype(np.float32)
    return x.astype(np.float32)
def gicirti(sure, f0=310, f1=520, hiz=46): # menteşe: yapış kay
    n = sn(sure); t = np.arange(n) / SR; o = hiz * (1 + .5 * yavas(5, n)); p = (np.sin(osilator(o)) > .2).astype(np.float32); f = np.interp(t, [0, sure], [f0, f1]) * (1 + .05 * yavas(8, n)); y = sum(np.sin(osilator(f * k) + k) * a for k, a in ((1, 1), (2.02, .7), (3.05, .5), (4.6, .35), (6.3, .2))); return (y * f_alcak(p, 900, 1) * np.sin(np.linspace(0, np.pi, n)) ** .6 * .25).astype(np.float32)
def kume(sure, lo, hi, n=16, kay=0.0, tit=1.0): # yaylı salkımı
    t = tt(sure); y = np.zeros((2, len(t)), np.float32)
    for j in range(n):
        f = lo * (hi / lo) ** (j / max(1, n - 1)) * rs.uniform(.985, 1.015); q = f * 2 ** (kay * t / sure * rs.uniform(.6, 1.3)) * (1 + .007 * tit * np.sin(2 * np.pi * rs.uniform(4.5, 7.5) * t + rs.uniform(0, 6))); ph = osilator(q); s = sum(np.sin(k * ph) / k for k in range(1, 7)); y += pan((s * (.8 + .2 * np.sin(2 * np.pi * rs.uniform(9, 13) * t))).astype(np.float32), rs.uniform(-.9, .9))
    return f_yuksek(y / n ** .5 * .5, 180, 1)
def fren():
    s = I['durdu'] - I['fren']; n = sn(s + .25); t = np.arange(n) / SR; e = np.interp(t, [0, .05, .4, s - .5, s, s + .2], [0, .8, 1, .8, .25, 0]); y = np.zeros(n)
    for f, a in ((742, 1), (1108, .8), (1523, .45), (2240, .2)): y += a * np.sin(osilator(f * (1 + .035 * yavas(11, n) - .16 * t / s))) * (.55 + .45 * np.abs(yavas(17, n)))
    y = np.tanh(y * .9) * .34 + f_bant(beyaz(n), 500, 6500, 1) * .75 + f_bant(beyaz(n), 90, 340, 1) * .9; return (y * e).astype(np.float32)
def kalp(): return np.concatenate([(np.sin(osilator(46 + 34 * np.exp(-tt(.2) / .03))) * np.exp(-tt(.2) / .06)).astype(np.float32), (np.sin(osilator(42 + 26 * np.exp(-tt(.3) / .03))) * np.exp(-tt(.3) / .05) * .7).astype(np.float32)])
def nefes(al=True, sure=.9): n = sn(sure); w = beyaz(n); e = np.sin(np.linspace(0, np.pi, n)) ** 1.5; a = (f_bant(w, 900, 2100, 1) + f_bant(w, 2600, 4200, 1) * .6) if al else (f_bant(w, 420, 1300, 1) + f_bant(w, 1700, 2900, 1) * .35); return (a * e).astype(np.float32)
def fisilda(x, sr_or=1.16, uzat=1.5, sira=26): # LPC: sesi alıp yerine nefes koyar
    x = resample_poly(x, 160, 441).astype(np.float64); L, H = 480, 120; w = np.hanning(L); y = np.zeros(int(len(x) * uzat) + L * 2); say = max(1, (len(x) - L) // H)
    for i in range(int(say * uzat)):
        a0 = int(i / uzat) * H; f = x[a0:a0 + L] * w
        if len(f) < L: break
        r = np.correlate(f, f, 'full')[L - 1:L + sira]; r[0] = r[0] * 1.001 + 1e-9; a = np.zeros(sira + 1); a[0] = 1; e = r[0]
        for k in range(1, sira + 1): q = -(r[k] + a[1:k] @ r[k - 1:0:-1]) / e; b = a.copy(); b[1:k] += q * a[k - 1:0:-1]; b[k] = q; a = b; e *= 1 - q * q
        y[i * H:i * H + L] += lfilter([np.sqrt(max(e, 0) / L)], a, rs.standard_normal(L)) * w
    y = np.append(y[0], y[1:] - .55 * y[:-1]); p = int(16000 * sr_or); g = gcd(SR, p); y = resample_poly(y, SR // g, p // g); return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)

def efekt():
    y = bus['efekt']; E = lambda x, t, g=1, p=0, h=None, w=.25, ek=1.6: koy(y, yanki_kuyruk(pan(x, p) if x.ndim == 1 else x, h, w, ek) if h is not None else x, t, g, p if h is None else 0)
    for t, g in zip(I['tak1'] + I['tak2'], (.8, .85, .95, .8, .85, .95)): E(f_alcak(tak(g, .5), 1500, 1), t, .62, 0, IR_ARABA, .5, .3)
    for t, g in zip(I['takKapak'], (.7, .8, .9, 1.05, 1.25)): E(tak(g, 1.2), t, .60, .05, IR_ORMAN, .22)
    E(fren(), I['fren'], .40, 0, IR_ORMAN, .22); E(tin(64, .16) * 1.0 + f_alcak(beyaz(sn(.96)), 300, 1) * sonum(.96, .09) * .6, I['durdu'], .8, -.1, IR_ORMAN, .3)
    for i, d in enumerate((.9, 1.7, 2.9, 4.0, 5.9, 8.6)): E(tin(2350 + 310 * (i % 3), .035) * .5 + tin(3910 + 90 * i, .02) * .3, I['sondu'] + d, .13, .15, IR_ORMAN, .3) # soğuyan motor
    for i in range(3): E(f_alcak(beyaz(sn(.14)), 380, 1) * sonum(.14, .03) + tin(95, .035)[:sn(.14)], I['sondu'] - .42 + i * .16, .5 - .1 * i, 0, IR_ORMAN, .2) # tekleyen motor
    E(tin(340, .02) * .7 + tin(1240, .012) * .6 + np.pad(f_bant(beyaz(sn(.05)), 900, 5000, 1) * sonum(.05, .006), (0, sn(.07))), I['kapiAc'] - .06, .5, -.15, IR_ORMAN, .2); E(gicirti(.95, 260, 430, 38), I['kapiAc'], .30, -.15, IR_ORMAN, .25)
    E(np.tanh(tak(1.3, .7) * 1.3), I['kapiKapa'], .62, -.12, IR_ORMAN, .3)
    # levhanın önünden geçiş: doppler
    g = I['gecti']; n = sn(3.4); q = np.arange(n) / SR - 1.9; r_ = np.sqrt((q * 16.7) ** 2 + 5.4 ** 2); v = -16.7 * (q * 16.7) / r_; ak = 5.4 / r_; f = 81 * 343 / (343 - v); mo = np.tanh(sum(np.sin(m * osilator(f)) * a for m, a in ((.5, .4), (1, 1), (2, .7), (3, .4), (4, .25)))) * .5
    su_ = f_bant(beyaz(n), 420, 5200, 1) * 1.1 + f_bant(beyaz(n), 90, 420, 1) * .8; x = ((mo * .55 + su_) * ak ** 1.35).astype(np.float32); pa = np.clip(q * 16.7 / r_, -1, 1) * -.75; a_ = (pa + 1) * np.pi / 4; koy(y, np.stack([x * np.cos(a_), x * np.sin(a_)]).astype(np.float32), g - 1.9, .85)
    # adımlar: karakterin ayak fazıyla aynı an
    def adimlar(t0, t1, m0, m1, k): ms = (np.pi / 2 + np.pi * np.arange(0, 60)) / k; return [t0 + (m - m0) / (m1 - m0) * (t1 - t0) for m in ms if m0 <= m <= m1]
    for t in adimlar(B('inis') + 3.0, B('inis') + 7.6, .86, 4.2, 4.4): E(adim('asfalt'), t, .42, np.interp(t, [B('inis') + 3, B('inis') + 10], [-.3, .35]), IR_ORMAN, .16, .8)
    for t in adimlar(B('yanal'), S('yanal'), 7.4, 19.4, 4.4): E(adim(), t, .40, .05, IR_ORMAN, .2, .8)
    s0 = I['simsekYanal'][0]
    for t in adimlar(s0 + .5, S('yanal'), 7.0, 16.3, 4.9): E(adim('ciplak'), t, np.interp(t, [s0, S('yanal')], [.10, .34]), np.interp(t, [s0, S('yanal')], [-.8, -.3]), IR_ORMAN, .3, .8)
    for i in range(10): E(adim(), B('fenerPov') + .35 + i * .88, .34, .08 * (-1) ** i, IR_ORMAN, .12, .6)
    if len(sys.argv) > 5: # müzik dışarıdan geliyorsa yüz yüze anının çığlığı burada
        x = kume(.86, 380, 3400, 26, .9, 2.4); x = np.tanh(x * 2.6) * np.interp(np.linspace(0, 1, x.shape[1]), [0, .01, .7, 1], [0, 1, .85, 1]).astype(np.float32); koy(y, x, I['yuzyuze'] - .02, .62); koy(y, np.tanh(tin(47, .4, 1.4) * 2.2), I['yuzyuze'] - .02, 1.0); n = sn(.84); c = np.zeros(n)
        for f in (720, 1240, 2550, 3300): c += f_bant(beyaz(n), f * .86, f * 1.16, 2) * (1 + .6 * np.sin(np.arange(n) / SR * 2 * np.pi * 31))
        koy(y, np.tanh(c * 1.2).astype(np.float32) * np.interp(np.arange(n) / n, [0, .03, .8, 1], [0, 1, .8, 1]).astype(np.float32), I['yuzyuze'] - .02, .34)
    # kaçış: koşan adımlar, soluk soluğa; arkada dört ayak üstünde gelen
    for t in adimlar(B('kacis') + .2, S('kacis'), 9.1, 21.6, 2.5): E(adim(), t, .62, -.1, IR_ORMAN, .18, .8); E(f_alcak(beyaz(sn(.12)), 420, 1) * sonum(.12, .03), t, .5, -.1, IR_ORMAN, .15, .5)
    t = B('kacisPov') + .08
    while t < I['takildi']: E(adim(), t, .7, .05, IR_ORMAN, .12, .6); E(f_alcak(beyaz(sn(.12)), 380, 1) * sonum(.12, .03), t, .6, 0, IR_ORMAN, .12, .5); t += .265
    t = B('kacis') + .6; i = 0
    while t < I['takildi'] + .3: u = np.interp(t, [B('kacis'), I['donup'], I['takildi'] + .3], [.12, .62, .8]); E(adim('ciplak'), t, u, np.interp(t, [B('kacis'), I['donup']], [.45, .1]), IR_ORMAN, .3, .8); E(tin(74, .05)[:sn(.2)], t, u * .5, .2, IR_ORMAN, .2, .5); t += (.075, .13)[i % 2]; i += 1
    def hirla(s, g=1): n = sn(s); a = .5 + .5 * np.sin(osilator(27 + 6 * yavas(5, n))); return ((f_bant(beyaz(n), 110, 620, 2) * 1.6 + f_bant(beyaz(n), 900, 2400, 1) * .35) * a * np.sin(np.linspace(0, np.pi, n)) ** .7 * g).astype(np.float32)
    E(hirla(.8), I['donup'] - .1, 1.0, .15, IR_ORMAN, .25); E(hirla(1.1), B('kacis') + 1.0, .5, .5, IR_ORMAN, .4)
    k = I['kapaklan']; E(f_alcak(beyaz(sn(.6)), 300, 1) * sonum(.6, .08, .003) * 2 + np.pad(tin(50, .13) * 1.3, (0, sn(.6)))[:sn(.6)], k, .95, -.2, IR_ORMAN, .3, .8); E(adim(), k + .05, .9, -.2, IR_ORMAN, .3, .6); n = sn(.5); E((f_bant(beyaz(n), 260, 1700, 1) * np.linspace(1, 0, n) ** 1.4).astype(np.float32), k + .04, .55, -.15, IR_ORMAN, .25, .6)
    E(f_alcak(beyaz(sn(.4)), 340, 1) * sonum(.4, .05, .003) * 1.6, I['takildi'] + .28, .8, 0, IR_ORMAN, .2, .6); E(nefes(True, .42) * 1.5, I['kacisBas'], .5, 0, IR_ORMAN, .15, .3)
    t = B('kacis') + .75; i = 0
    while t < B('cukurPov') + .2: s = float(np.interp(t, [B('kacis'), I['kapaklan'], B('cukurPov')], [.27, .34, .62])); E(nefes(i % 2 == 0, s) * 1.25, t, float(np.interp(t, [B('kacis'), B('kacisPov'), B('cukurPov')], [.2, .36, .3])), 0, IR_ARABA, .12, .1); t += s * 1.08; i += 1
    t = I['kapaklan'] + .5
    while t < B('cukurPov') + 1.5: E(kalp(), t, .62); t += .47
    # bagaj
    E(tin(520, .018) * .8 + tin(1730, .01) * .6 + tin(180, .03), I['mandal'], .62, 0, IR_ARABA, .5, .3); E(tin(610, .02) * .6 + tin(95, .05), I['mandal'] + .14, .5, 0, IR_ARABA, .5, .3); a = I['kapakAc']; E(gicirti(a[1] - a[0], 180, 390, 30), a[0], .42, 0, IR_ARABA, .5, .4)
    v = I['kapakVur']; E(gicirti(.6, 380, 200, 60), v - .62, .4, 0, IR_ARABA, .4, .3); E(np.tanh(tak(1.8, 1.4) * 1.8), v, 1.0, 0, IR_ARABA, .6, .5); E(tin(47, .32) * 1.0, v, .9)
    # el feneri düğmesi ve ölen ampul
    for t in (B('inis') + 6.62,): E(tin(2900, .004) + tin(1400, .006) * .7, t, .22, .1, IR_ORMAN, .1, .3)
    fo = I['fenerOlur']; n = sn(1.15); E((f_bant(beyaz(n), 2400, 9000, 1) * (np.abs(yavas(26, n)) > .55) * .5 + np.sin(osilator(100 * np.ones(n))) * (np.abs(yavas(20, n)) > .5) * .2).astype(np.float32), fo - .9, .22, .1, IR_CUKUR, .2, .4)
    # gök gürültüsü
    for t, g, yk, gec in ((I['simsekKus'], .42, .1, .9), (I['simsekCukur'], .72, .5, .28), (B('arka') + 8.2, .34, .1, 0), (B('inis') + 11.4, .30, .1, 0), (I['simsekYanal'][0], .72, .55, .22), (I['simsekYanal'][1], .85, .7, .14), (I['simsek'][0], .74, .5, .30), (I['simsek'][1], .9, .75, .12), (I['simsek'][2], .95, .8, .08), (B('kapanis') + 2.9, .5, .3, .5), (B('kus2') + 1.5, .3, .05, 0), (I['simsekSon'], .9, .75, .1), (B('son') + 7.4, .34, .08, 0)): E(gok(g, yk), t + gec, .80, 0)
    # fırça darbesi sayılan an: ses bir an kesilir, sonra kürek
    d = I['darbe']; t = tt(1.7); cin = sum(a * np.sin(2 * np.pi * f * t + f) * np.exp(-t / q) for f, a, q in ((612, .8, .5), (1147, .7, .42), (1893, .55, .3), (2710, .4, .22), (3980, .3, .14), (5320, .2, .08))).astype(np.float32); et = f_alcak(beyaz(sn(.4)), 900, 1) * sonum(.4, .035) * 1.6
    E(cin, d, .30, .1, IR_CUKUR, .4, 1.2); E(et + np.pad(tin(58, .09) * 1.6, (0, sn(.4)))[:sn(.4)], d, 1.15, .05, IR_CUKUR, .25, .5); [E(f_bant(beyaz(sn(.02)), 900, 5200, 1) * sonum(.02, .0035), d + .012 + j * .017, .55, .1) for j in range(5)]
    E(f_alcak(beyaz(sn(.7)), 260, 1) * sonum(.7, .09, .004) * 2 + np.pad(tin(44, .16) * 1.4, (0, sn(.7)))[:sn(.7)], d + .74, .9, 0, IR_CUKUR, .4, .8); E(adim(), d + .82, .8, .1, IR_CUKUR, .4, .6) # beden çukura düşer
    n = sn(3.2); E((np.sin(osilator(3120 * np.ones(n))) * np.exp(-np.arange(n) / SR / 1.0) * np.minimum(1, np.arange(n) / SR / .08)).astype(np.float32), d + .05, .055)
    a, b = I['surukle']; k = 0
    while a + k * .8 < b: n = sn(.62); s = f_bant(beyaz(n), 220, 1500, 1) * (.5 + .5 * np.abs(yavas(60, n))) + f_bant(beyaz(n), 1800, 5200, 1) * .25 + (np.sin(osilator(880 + 60 * yavas(30, n))) * (np.abs(yavas(40, n)) > .7) * .10).astype(np.float32); E((s * np.sin(np.linspace(0, np.pi, n)) ** .7).astype(np.float32), a + k * .8, .42, .5 - k * .35, IR_CUKUR, .3, .6); k += 1
    # nefes ve kalp
    t = B('yanal') + 2; i = 0
    while t < I['yuzyuze'] - .9: s = np.interp(t, [B('yanal'), I['yuzyuze']], [1.15, .62]); E(nefes(i % 2 == 0, s), t, np.interp(t, [B('yanal'), I['don'], I['yuzyuze']], [.05, .20, .26]), .06, IR_ARABA, .15, .1); t += s * 1.12; i += 1
    t = B('cukurPov') + .5
    while t < I['darbe'] - .7: s = np.interp(t, [B('cukurPov'), I['darbe']], [1.1, .7]); E(nefes(i % 2 == 0, s), t, .15, .1, IR_CUKUR, .4, .4); t += s * 1.15; i += 1
    t = B('fenerPov') + 2
    while t < I['darbe'] - .3:
        q = (I['yuzyuze'] - .2 < t < B('cukurPov') + 1.5); (not q) and E(kalp(), t, np.interp(t, [B('fenerPov'), I['yuzyuze'], B('cukurPov'), I['darbe']], [.25, .8, .4, 1.0]) * .8); t += np.interp(t, [B('fenerPov'), I['yuzyuze'], B('cukurPov'), I['darbe']], [1.0, .55, .95, .5])
    E(tak(1.1, .6), I['sonTak'], .95, 0, IR_BUYUK, .55, 1.4)
    return yanki(y, IR_ARABA, .0)

# ---------- gerilim müziği ----------
def muzik():
    y = bus['muzik']; M = lambda x, t, g=1, p=0: koy(y, x, t, g, p)
    n = N; dr = np.zeros((2, N), np.float32)
    for f, a in ((36.7, .55), (55, .62), (73.4, .5), (110.0, .34), (116.5, .24), (164.8, .15), (233.1, .06)): # üst sesler telefon hoparlöründe de duyulsun
        for k in (0, 1): dr[k] += (a * np.sin(osilator(f * (1 + .0035 * yavas(.11 + .02 * k)))) * (.7 + .3 * yavas(.17))).astype(np.float32)
    dr += f_bant(beyaz(N, 2), 60, 190, 2) * .55; dr *= zarf((0, 0), (4, .9), (12, .8), (23, .5), (41, .32), (50, .5), (I['gorundu'], .7), (I['fren'], .1), (I['sondu'], 0), (B('inis') + 3, .0), (B('bagajPov'), .55), (B('bagajIci'), .5), (B('izler') + 3, .75), (I['simsekYanal'][0], .85), (S('yanal'), .9), (I['yuzyuze'] - .9, 1.0), (I['yuzyuze'] - .75, .05), (I['yuzyuze'] + .9, .0), (B('cukurGenel') + 1, .55), (B('cukurPov'), .7), (I['fenerOlur'], .95), (I['darbe'] - .24, 1.15), (I['darbe'] - .22, 0), (I['darbe'] + 2, .0), (B('kapanis') + 1.5, .7), (I['kapakVur'], .9), (I['kapakVur'] + .05, 0), (B('kus2') + 1, 0), (B('kus2') + 5, .7), (S('kus2'), .5), (B('radyo2') + 5, .3), (B('son') + 3, .4), (B('son') + 7, 1.0), (SURE - 2, .9), (SURE - .3, 0)); y += np.tanh(dr * .9) * .16
    # tema: ezginin ilk notaları, çok yavaş, cam gibi
    def cam(m, sure=4.5): t = tt(sure); f = NOTA(m); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (q)) for k, a, q in ((1, 1, 1.5), (2.01, .35, .8), (3.02, .22, .5), (5.4, .10, .18))).astype(np.float32) * np.minimum(1, t / .006).astype(np.float32) * .5
    tm = np.zeros((2, N), np.float32); tema = ((69, 0), (70, 1.7), (69, 2.3), (65, 3.9), (64, 5.9), (65, 6.5), (62, 7.1))
    for bas in (2.6, B('kus2') + 1.0): [koy(tm, cam(m), bas + d, .34 if d else .4, (-1) ** i * .3) for i, (m, d) in enumerate(tema)]
    [koy(tm, cam(m - 12), B('arka') + 5.2 + d * .9, .24, 0) for m, d in tema[:4]]; y += yanki(tm, IR_BUYUK, 1.0) * .55
    M(yanki_kuyruk(pan(tin(41, .6, 3) + tin(62, .4, 3) * .5, 0), IR_BUYUK, .5, 2), B('arka') + 3.4, .50); M(yanki_kuyruk(pan(tin(38, .8, 4) + tin(57, .5, 4) * .5, 0), IR_BUYUK, .5, 2), B('son') + 5.4, .62)
    # gerilim yükselişleri
    def yuks(t0, t1, lo, hi, g, kay=.35, us=2.4, n=16): x = kume(t1 - t0, lo, hi, n, kay); x *= (np.linspace(0, 1, x.shape[1]) ** us).astype(np.float32); M(yanki(x, IR_ORMAN, .3), t0, g)
    yuks(B('kapak') + .4, I['gorundu'] + .15, 220, 520, .20, .25, 2.0); x = kume(I['fren'] - I['gorundu'] + .35, 640, 1750, 18, .5); x *= np.interp(np.linspace(0, 1, x.shape[1]), [0, .02, .3, 1], [0, .8, .6, 1]).astype(np.float32); M(yanki(x, IR_ARABA, .4), I['gorundu'], .34); M(tin(44, .5, 2.4), I['gorundu'], .75)
    yuks(B('bagajPov') + 4.5, B('bagajIci') + 1.2, 260, 480, .14, .1, 1.6); yuks(B('yanal') + 1, I['simsekYanal'][0] + .1, 180, 420, .18, .2, 2.2); a = I['simsekYanal'][0]; x = kume(3.2, 480, 1300, 16, -.12); x *= np.exp(-tt(3.2) / 1.1).astype(np.float32)[:x.shape[1]]; M(yanki(x, IR_BUYUK, .4), a, .34); M(tin(39, .7, 3), a, .85)
    yuks(a + 1.2, S('yanal'), 300, 900, .16, .3, 2); yuks(B('fenerPov') + 3, I['fisilti'] - .3, 200, 380, .12, .15, 1.8); yuks(I['don'], I['yuzyuze'] - .72, 500, 1300, .22, .5, 2.6)
    # yüz yüze: sessizlikten patlama
    x = kume(.86, 380, 3400, 26, .9, 2.4); x = np.tanh(x * 2.6) * np.interp(np.linspace(0, 1, x.shape[1]), [0, .01, .7, 1], [0, 1, .85, 1]).astype(np.float32); M(x, I['yuzyuze'] - .02, .58); M(np.tanh(tin(47, .4, 1.4) * 2.2), I['yuzyuze'] - .02, 1.0); n = sn(.84); c = np.zeros(n)
    for f in (720, 1240, 2550, 3300): c += f_bant(beyaz(n), f * .86, f * 1.16, 2) * (1 + .6 * np.sin(np.arange(n) / SR * 2 * np.pi * 31))
    M(np.tanh(c * 1.2).astype(np.float32) * np.interp(np.arange(n) / n, [0, .03, .8, 1], [0, 1, .8, 1]).astype(np.float32), I['yuzyuze'] - .02, .30)
    # çukur
    yuks(I['fenerOlur'], I['simsek'][1], 170, 330, .20, .15, 1.7); x = kume(2.2, 520, 1500, 18, -.1); x *= np.exp(-tt(2.2) / .9).astype(np.float32)[:x.shape[1]]; M(yanki(x, IR_BUYUK, .4), I['simsek'][1], .42); M(tin(37, .8, 3), I['simsek'][1], 1.0); yuks(I['simsek'][1] + .7, I['darbe'] - .22, 420, 2100, .46, .8, 1.7, 22)
    yuks(B('kapanis') + 2, I['kapakVur'], 150, 300, .22, .1, 1.6)
    # son bakış: baş arkaya dönerken gerilir, şimşekte vurur
    a = I['simsekSon']; yuks(a - 2.2, a - .05, 190, 640, .20, .2, 2.0); x = kume(2.6, 500, 1420, 18, -.1); x *= np.exp(-tt(2.6) / 1.0).astype(np.float32)[:x.shape[1]]; M(yanki(x, IR_BUYUK, .4), a, .40); M(tin(37, .8, 3), a, 1.0)
    # son: tango ağırlaşmış, gerçek mekânda
    tg = tango(.86); b, c = sn(S('son') - 7.6), sn(SURE); w = np.arange(c - b) * .84; x = np.interp(w + sn(8 * 4 * .86), np.arange(len(tg)), tg).astype(np.float32); x = f_alcak(x, 2600, 1) * np.interp(np.arange(c - b) / SR, [0, 2.2, 4.7, 5.6, 7.6], [0, .8, .8, 0, 0]).astype(np.float32); M(yanki(x, IR_BUYUK, .9), S('son') - 7.6, .34)
    return y

# ---------- konuşma ----------
def konusma():
    y = bus['ses']
    def ic(ad, t, g): x = sikistir(oku(ad), .12, 3); lo = resample_poly(x, 106, 100).astype(np.float32); f = fisilda(x, 1.0, 1.06); n = max(len(lo), len(f)); m = np.pad(f_alcak(lo, 2600, 1), (0, n - len(lo))) * .62 + np.pad(f, (0, n - len(f))) * .34; koy(y, yanki_kuyruk(pan(f_yuksek(m, 110, 1), 0), IR_ARABA, .35, .3), t, g); print(f'   {ad}: {t:.2f} - {t + n / SR:.2f}')
    ic('bos', Z['ALTYAZI'][3][1] + .1, .85); ic('cukur', Z['ALTYAZI'][5][1] + .1, .85)
    # Bertuğ'un sesi: perdesi düşük, boğuk; üstünde fısıltı
    x = oku('usudum'); t = I['fisilti']; b = np.tanh(f_alcak(resample_poly(x, 118, 100).astype(np.float32), 3400, 1) * 2); f = fisilda(x, .88, 1.18); n = max(len(b), len(f)); f = f_yuksek((np.pad(f, (0, n - len(f))) * .5 + np.pad(sikistir(b / (np.abs(b).max() + 1e-6), .12, 3), (0, n - len(b))) * .75).astype(np.float32), 80, 1)
    p = np.linspace(-.95, -.35, len(f)); st = np.stack([f * np.cos((p + 1) * np.pi / 4), f * np.sin((p + 1) * np.pi / 4)]).astype(np.float32)
    koy(y, yanki_kuyruk(st, IR_ARABA, .25, .2), t, .95); koy(y, yanki_kuyruk(pan(f, .8), IR_BUYUK, .7, 2.5), t + .31, .20); ters = yanki_kuyruk(pan(f, 0), IR_BUYUK, 1.0, 1.4)[:, ::-1]; koy(y, ters, t - ters.shape[1] / SR + .55, .16); print(f'   usudum: {t:.2f} - {t + len(f) / SR:.2f}')
    return y

# ---------- son miks ----------
# Çekim çekim dinamik (dB): sessiz yerler gerçekten sessiz kalsın ki darbeler vursun
FADER = [(0, -4), (8, -2), (B('arka'), -1.5), (B('teker'), -1), (B('pov'), -2.5), (I['gecti'] - .6, -2), (I['gecti'], 0), (I['gecti'] + 1.2, -2.5), (B('radyo'), -4), (I['dugme1'][1], -2), (B('kapak'), -.5), (I['gorundu'], 1), (I['fren'], 1.5), (I['durdu'], 1), (I['sondu'] + .6, -5), (B('inis') + 8, -6), (B('bagajPov'), -4), (B('bagajIci'), -5),
         (B('izler'), -6), (B('yanal') + 3, -6), (I['simsekYanal'][0] - .1, -5.5), (I['simsekYanal'][0], 1), (I['simsekYanal'][0] + 2.5, -3.5), (B('fenerPov'), -5), (I['fisilti'], -5), (I['yuzyuze'] - .5, -7), (I['yuzyuze'] - .03, -7), (I['yuzyuze'], 4), (I['yuzyuze'] + .82, 4), (I['yuzyuze'] + 1.1, -4), (B('kacis') + 1, -2), (I['takildi'], 0), (I['kapaklan'] + .3, 0), (I['kapaklan'] + 1.6, -5),
         (I['fenerOlur'], -5), (I['simsek'][1] - .05, -4), (I['simsek'][1], .5), (I['simsek'][2], .5), (I['darbe'] - .24, 2), (I['darbe'], 4), (I['darbe'] + 1.4, 0), (I['surukle'][0], -5), (B('kapanis'), -6), (I['kapakVur'] - .1, -4), (I['kapakVur'], 3.5), (I['kapakVur'] + 1, -6), (B('kus2') + 3, -3), (B('radyo2'), -4), (I['dugme2'][1], -2), (I['simsekSon'] - .06, -4), (I['simsekSon'], 1.5), (I['simsekSon'] + 1.4, -1.5), (B('son') + 5, -1), (B('son') + 5.4, 1), (SURE, 0)]

if __name__ == '__main__':
    import time
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    dis = sys.argv[5] if len(sys.argv) > 5 else None # dışarıdan gelen müzik
    K = dict(yagmur=1.9, motor=.70, efekt=.92, radyo=.98, muzik=.66, ses=1.35); top = np.zeros((2, N), np.float32); stem = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else None; yalniz = sys.argv[4].split(',') if len(sys.argv) > 4 else None # yalnız bu kanalları yeniden üret
    for ad, f in (('yagmur', yagmur), ('motor', motor), ('radyo', radyo), ('efekt', efekt), ('muzik', muzik), ('ses', konusma)):
        if ad == 'muzik' and dis: continue
        t = time.time(); dosya = stem / f'{ad}.wav' if stem else None
        if yalniz is not None and ad not in yalniz and dosya.exists(): x = sf.read(dosya, dtype='float32')[0].T
        else:
            x = f()
            if stem: stem.mkdir(parents=True, exist_ok=True); sf.write(dosya, x.T, SR, subtype='FLOAT')
        x = x * K[ad]
        if ad in ('yagmur', 'motor', 'muzik'): x = x * (1 - .55 * zarf((I['fisilti'] - .3, 0), (I['fisilti'], 1), (I['fisilti'] + 1.7, 1), (I['fisilti'] + 2.2, 0))) # fısıltıya yer aç
        if ad in ('yagmur', 'motor', 'muzik'): x = x * (1 - .3 * zarf(*[p for _, a, b, _ in Z['ALTYAZI'] for p in ((a - .2, 0), (a, 1), (b, 1), (b + .3, 0))])) # konuşurken arka plan çekilir
        if ad != 'efekt' and ad != 'ses': x = x * (1 - zarf((I['darbe'] - .24, 0), (I['darbe'] - .2, 1), (I['darbe'] - .02, 1), (I['darbe'] + .04, 0))) # darbeden hemen önce nefes kesen boşluk
        top += x; print(f'{ad:7s} rms {np.sqrt((x ** 2).mean()):.4f}  tepe {np.abs(x).max():.2f}  {time.time() - t:.1f} sn', flush=True)
    top = f_yuksek(top, 26, 2) * 10 ** (zarf(*FADER) / 20) * 1.05
    if dis == 'yok': top = top * .8 # yalnız efektler (fragman kurgusu müziği kendisi koyar)
    elif dis:
        m, sr = sf.read(dis, dtype='float32', always_2d=True); g = gcd(SR, sr); m = resample_poly(m[:int((SURE + 1) * sr)], SR // g, sr // g, axis=0).T.astype(np.float32)[:, :N]; m = np.pad(m, ((0, 0), (0, max(0, N - m.shape[1])))) * .62
        for x0, x1, g in [(I['fisilti'] - .3, I['fisilti'] + 2.0, .55)] + [(a, b, .3) for _, a, b, _ in Z['ALTYAZI']]: m *= 1 - g * zarf((x0 - .25, 0), (x0, 1), (x1, 1), (x1 + .4, 0)) # söz duyulsun
        m *= zarf((0, 1), (I['sonTak'] + .5, 1), (SURE - .06, 0)); top = top * .8 + m
    e = np.abs(top).max(0); w = sn(.004); e = maximum_filter1d(e, w * 2 + 1); g = np.minimum(1, .9 / np.maximum(e, 1e-6)); g = uniform_filter1d(g, w); g = np.minimum(g, uniform_filter1d(g, sn(.05))); top = np.tanh(top * g * 1.02) / np.tanh(1.02) * .92
    top *= zarf((0, 0), (.05, 1), (SURE - .12, 1), (SURE - .01, 0)); sf.write(sys.argv[2], top.T.astype(np.float32), SR, subtype='PCM_16'); print('yazıldı', sys.argv[2], f'tepe {np.abs(top).max():.2f}')
