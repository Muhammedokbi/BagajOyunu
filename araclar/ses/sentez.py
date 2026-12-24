"""Sentez araçları: süzgeç, zarf, yankı, fısıltı. Filmin ses üretiminden gelir; hiçbir hazır kayıt kullanılmaz."""
import numpy as np
from math import gcd
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly, lfilter
SR = 44100; rs = np.random.default_rng(1994)
def f_bant(x, lo, hi, d=2, axis=-1): return sosfilt(butter(d, [lo / (SR / 2), min(hi, 21500) / (SR / 2)], 'band', output='sos'), x, axis=axis).astype(np.float32)
def f_alcak(x, f, d=2, axis=-1): return sosfilt(butter(d, f / (SR / 2), 'low', output='sos'), x, axis=axis).astype(np.float32)
def f_yuksek(x, f, d=2, axis=-1): return sosfilt(butter(d, f / (SR / 2), 'high', output='sos'), x, axis=axis).astype(np.float32)
def beyaz(n, kanal=None): return rs.standard_normal(n if kanal is None else (kanal, n)).astype(np.float32)
def sn(t): return int(round(t * SR))
def tt(sure): return np.arange(sn(sure)) / SR
def egri(sure, *p): p = np.array(p, float); return np.interp(np.arange(sn(sure)) / SR, p[:, 0], p[:, 1]).astype(np.float32)
def sonum(sure, tau, atak=0.002): t = tt(sure); return (np.exp(-t / tau) * np.minimum(1, t / atak)).astype(np.float32)
def pan(x, p): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)]).astype(np.float32) * 1.2
def ir(sure, tau, alcak=5000, yuksek=120, on=0.004): x = beyaz(sn(sure), 2) * np.exp(-tt(sure) / tau).astype(np.float32); x = f_yuksek(f_alcak(x, alcak, 1), yuksek, 1); x[:, :sn(on)] *= 0.1; return x / np.sqrt((x ** 2).sum(1).mean())
IR_ORMAN, IR_KUTU, IR_CUKUR, IR_BUYUK, IR_ODA = ir(1.6, .34, 3200, 160), ir(.16, .03, 2600, 180, .0005), ir(.7, .13, 3800, 140, .002), ir(4.5, 1.3, 4200, 90, .02), ir(.4, .08, 4200, 160, .001)
def yanki(x, h, islak=.3, ek=0.0):
    x = x if x.ndim == 2 else np.stack([x, x]); x = np.pad(x, ((0, 0), (0, sn(ek)))); y = np.stack([fftconvolve(x[k], h[k])[:x.shape[1]] for k in (0, 1)]).astype(np.float32); return x * (1 - islak * .4) + y * islak
def darbeler(oran, cekirdek, n, dag=(.2, 1.0)): x = np.zeros(n, np.float32); k = rs.poisson(oran * n / SR); i = rs.integers(0, n, k); np.add.at(x, i, (rs.uniform(*dag, k) ** 2 * rs.choice([-1, 1], k)).astype(np.float32)); return fftconvolve(x, cekirdek)[:n].astype(np.float32)
def osilator(f): return np.cumsum(2 * np.pi * np.asarray(f, dtype=np.float64) / SR)
def yavas(hiz, n): k = max(4, int(n / SR * hiz) + 3); p = rs.uniform(-1, 1, k); return np.interp(np.arange(n) / SR * hiz, np.arange(k), p).astype(np.float32)
def tin(f, tau, sure=None): sure = sure or tau * 6; t = tt(sure); return (np.sin(2 * np.pi * f * t) * np.exp(-t / tau)).astype(np.float32)
def topla(*l): # (ses, başlangıç, kazanç)
    n = max(sn(t) + len(x) for x, t, _ in l); y = np.zeros(n, np.float32)
    for x, t, g in l: i = sn(t); y[i:i + len(x)] += np.asarray(x, np.float32) * g
    return y
def tak(g=1.0, parlak=1.0, bas=1.0):
    t = tt(.7); x = (np.sin(osilator((52 + 60 * np.exp(-t / .028)) * bas)) * np.exp(-t / .13) * 1.25).astype(np.float32)
    for f, a, d in ((141, .5, .10), (208, .45, .09), (292, .36, .11), (396, .30, .07), (538, .24, .06), (701, .2, .05), (934, .15 * parlak, .04), (1290, .1 * parlak, .03), (2130, .06 * parlak, .02)): x += (a * np.sin(2 * np.pi * f * bas * rs.uniform(.97, 1.03) * t + rs.uniform(0, 6)) * np.exp(-t / d)).astype(np.float32)
    x += f_bant(beyaz(len(t)), 200, 2600, 1) * np.exp(-t / .009).astype(np.float32) * .8
    for j in range(4): i = sn(.045 + j * .032 + rs.uniform(0, .012)); s = f_bant(beyaz(sn(.03)), 700, 3600, 1) * sonum(.03, .006); x[i:i + len(s)] += s * .30 * parlak * .7 ** j
    return np.tanh(x * 1.1 * g).astype(np.float32)
def gok(guc=1.0, yakin=.5, sure=6.0):
    n = sn(sure); t = np.arange(n) / SR; g = np.zeros((2, n), np.float32)
    for k in (0, 1):
        r = f_yuksek(f_alcak(np.cumsum(beyaz(n)) * .02, 170, 2), 24, 2); r /= np.abs(r).max() + 1e-9; e = np.exp(-t / 1.7) * (.55 + .45 * np.abs(yavas(3.2, n))) * np.minimum(1, t / (.02 + .3 * (1 - yakin))); g[k] = r * e * 1.3
        for j in range(7): i = sn(rs.uniform(0, .32) * (j > 0)); s = f_bant(beyaz(sn(.5)), 160, 5200, 1) * sonum(.5, rs.uniform(.03, .12), .001); g[k, i:i + len(s)] += s * yakin * (.95 if j == 0 else rs.uniform(.15, .55))
    return np.tanh(g * guc * 1.2).astype(np.float32) * egri(sure, (0, 1), (sure - .5, 1), (sure, 0))
def gicirti(sure, f0=310, f1=520, hiz=46):
    n = sn(sure); t = np.arange(n) / SR; o = hiz * (1 + .5 * yavas(5, n)); p = (np.sin(osilator(o)) > .2).astype(np.float32); f = np.interp(t, [0, sure], [f0, f1]) * (1 + .05 * yavas(8, n)); y = sum(np.sin(osilator(f * k) + k) * a for k, a in ((1, 1), (2.02, .7), (3.05, .5), (4.6, .35), (6.3, .2))); return (y * f_alcak(p, 900, 1) * np.sin(np.linspace(0, np.pi, n)) ** .6 * .25).astype(np.float32)
def kume(sure, lo, hi, n=16, kay=0.0, tit=1.0):
    t = tt(sure); y = np.zeros((2, len(t)), np.float32)
    for j in range(n): f = lo * (hi / lo) ** (j / max(1, n - 1)) * rs.uniform(.985, 1.015); q = f * 2 ** (kay * t / sure * rs.uniform(.6, 1.3)) * (1 + .007 * tit * np.sin(2 * np.pi * rs.uniform(4.5, 7.5) * t + rs.uniform(0, 6))); ph = osilator(q); s = sum(np.sin(k * ph) / k for k in range(1, 7)); y += pan((s * (.8 + .2 * np.sin(2 * np.pi * rs.uniform(9, 13) * t))).astype(np.float32), rs.uniform(-.9, .9))
    return f_yuksek(y / n ** .5 * .5, 180, 1)
def nefes(al=True, sure=.9, sert=0.0): n = sn(sure); w = beyaz(n); e = np.sin(np.linspace(0, np.pi, n)) ** 1.5; a = (f_bant(w, 900, 2100, 1) + f_bant(w, 2600, 4200, 1) * .6) if al else (f_bant(w, 420, 1300, 1) + f_bant(w, 1700, 2900, 1) * .35); a = a + sert * f_bant(w, 300, 900, 1) * (.5 + .5 * np.abs(yavas(34, n))); return (a * e).astype(np.float32)
def fisilda(x, sr_or=1.16, uzat=1.5, sira=26): # LPC: sesi alıp yerine nefes koyar
    x = resample_poly(x, 160, 441).astype(np.float64); L, H = 480, 120; w = np.hanning(L); y = np.zeros(int(len(x) * uzat) + L * 2); say = max(1, (len(x) - L) // H)
    for i in range(int(say * uzat)):
        a0 = int(i / uzat) * H; f = x[a0:a0 + L] * w
        if len(f) < L: break
        r = np.correlate(f, f, 'full')[L - 1:L + sira]; r[0] = r[0] * 1.001 + 1e-9; a = np.zeros(sira + 1); a[0] = 1; e = r[0]
        for k in range(1, sira + 1): q = -(r[k] + a[1:k] @ r[k - 1:0:-1]) / e; b = a.copy(); b[1:k] += q * a[k - 1:0:-1]; b[k] = q; a = b; e *= 1 - q * q
        y[i * H:i * H + L] += lfilter([np.sqrt(max(e, 0) / L)], a, rs.standard_normal(L)) * w
    y = np.append(y[0], y[1:] - .55 * y[:-1]); p = int(16000 * sr_or); g = gcd(SR, p); y = resample_poly(y, SR // g, p // g); return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)
def sikistir(x, esik=.18, oran=4, tau=.012): e = np.sqrt(f_alcak(x ** 2, 1 / (2 * np.pi * tau), 1).clip(1e-9)); g = np.where(e > esik, (e / esik) ** (1 / oran - 1), 1); return (x * g).astype(np.float32)
def dongule(x, L, X=.5): # L saniyelik dikişsiz döngü: sonu başına çapraz geçer
    n, k = sn(L), sn(X); x = x if x.ndim == 2 else x[None]; y = x[:, :n].copy(); a = np.sqrt(np.linspace(0, 1, k, dtype=np.float32)); y[:, :k] = x[:, :k] * a + x[:, n:n + k] * a[::-1]; return y
