"""Ağıt: bedeni yakmaya götürürken çalan hüzünlü ezgi. Re minör, ağır; yaylılar, seyrek piyano, ney ve çello. Baştan sona sentez, hazır kayıt yok.
python agit.py <çıktı.mp3>"""
import sys, subprocess, soundfile as sf
from sentez import *
GEC = sys.argv[1] + '.wav'; V = 60 / 52; OLCU = 4 * V; N = 18; SURE = N * OLCU + 5.0; n = sn(SURE); L, R = np.zeros(n, np.float32), np.zeros(n, np.float32)
NOTA = {k: i for i, k in enumerate(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'])}
def hz(ad): return 440 * 2 ** ((NOTA[ad[:-1]] + 12 * (int(ad[-1]) + 1) - 69) / 12)
def koy(x, t, g, p=0.0):
    i = sn(max(0, t)); m = min(len(x), n - i); a = (p + 1) * np.pi / 4
    if m > 0: L[i:i + m] += x[:m] * g * np.cos(a) * 1.3; R[i:i + m] += x[:m] * g * np.sin(a) * 1.3
def piyano(f, g=.5):
    """Vuruşlu tel: hafif uyumsuz doğuşkanlar, tizi çabuk söner, üç telin küçük vuruşması"""
    s = min(6.5, 2.2 + 900 / f); t = tt(s); B = 2.2e-4 * (f / 220) ** 1.2; y = np.zeros(len(t), np.float32)
    for k in range(1, 15):
        q = f * k * np.sqrt(1 + B * k * k)
        if q > 9000: break
        a = np.exp(-.22 * (k - 1)) * (1 if k % 7 else .35) * (.35 + .65 * g) ** (k * .16); d = (2.6 * (220 / f) ** .5) / (1 + .42 * (k - 1)); e = .72 * np.exp(-t / (d * .32)) + .28 * np.exp(-t / d)
        for c in (-.35, 0, .4): y += (a / 3 * e * np.sin(2 * np.pi * (q + c * .28) * t + rs.uniform(0, 6))).astype(np.float32)
    c = f_bant(beyaz(sn(.05)), 200, 2400, 1) * sonum(.05, .009, .001) * .16; y[:len(c)] += c; y *= np.minimum(1, t / .003); k = sn(.3); y[-k:] *= np.linspace(1, 0, k) ** 2; return y * g
def yay(f, s, koyu=1.0, vib=5.2, tek=False, onceki=None):
    """Yaylı: testere dalgası, gövde rezonansı, geç başlayan titreme"""
    m = sn(s); t = np.arange(m) / SR; y = np.zeros(m, np.float32); say = 1 if tek else 5; gir = .16 if tek else .75; cik = .30 if tek else 1.0
    for j in range(say):
        v = .0052 * np.clip((t - .25) / .5, 0, 1) * np.sin(2 * np.pi * (vib + .4 * j) * t + j * 1.7); q = f * (1 + (0 if tek else (j - 2) * .0021)) * (1 + v + .0009 * yavas(6, m)); q = q * np.interp(t, [0, .09], [(onceki / f) if onceki else .985, 1]) if tek else q; ph = osilator(q); K = int(min(26, 7600 / f)); y += sum((np.sin(k * ph + j) / k ** 1.12).astype(np.float32) for k in range(1, K)) / say
    y = f_alcak(y, 1500 * koyu + f * 1.5, 1); y = y + f_bant(y, 260, 420, 1) * .7 + f_bant(y, 900, 1500, 1) * .35 + f_bant(beyaz(m), 1500, 5200, 1) * .012; e = np.minimum(1, t / gir) ** 1.3 * np.minimum(1, (s - t) / cik).clip(0) ** 1.2 * (.82 + .18 * np.sin(np.pi * t / s)); return (y * e).astype(np.float32)
def ney(f, s, onceki=None):
    """Üflemeli: temel ve birkaç doğuşkan, nefes hışırtısı, içten gelen titreme"""
    m = sn(s); t = np.arange(m) / SR; q = f * np.interp(t, [0, .13], [(onceki / f) if onceki else .97, 1]) * (1 + .0068 * np.clip((t - .35) / .6, 0, 1) * np.sin(2 * np.pi * 4.7 * t) + .0012 * yavas(5, m)); ph = osilator(q); a = .85 + .15 * np.clip((t - .3) / .6, 0, 1) * np.sin(2 * np.pi * 4.7 * t + .8); y = np.sin(ph) + .34 * np.sin(2 * ph + .3) + .2 * np.sin(3 * ph) + .07 * np.sin(4 * ph) + .04 * np.sin(5 * ph); h = f_bant(beyaz(m), f * .9, f * 2.4, 1) * .34 + f_bant(beyaz(m), 2200, 6000, 1) * .05; e = np.minimum(1, t / .11) * np.minimum(1, (s - t) / .22).clip(0); return ((y * a * .8 + h * (1 + .8 * np.exp(-t / .07))) * e).astype(np.float32)
# --- armoni: her ölçü (bas, akor sesleri)
AK = {'Dm': ('D2', ['D3', 'A3', 'D4', 'F4']), 'Bb': ('Bb1', ['D3', 'Bb3', 'D4', 'F4']), 'F': ('F2', ['C3', 'A3', 'C4', 'F4']), 'C': ('C2', ['E3', 'G3', 'C4', 'E4']), 'Gm': ('G1', ['D3', 'Bb3', 'D4', 'G4']), 'A': ('A1', ['C#3', 'A3', 'C#4', 'E4']), 'Eb': ('Eb2', ['Bb2', 'G3', 'Bb3', 'Eb4']), 'Fa': ('A1', ['C3', 'A3', 'C4', 'F4'])}
SIRA = 'Dm Bb F C Gm Dm Bb A Dm Bb Gm Eb F Fa Bb A Dm Dm'.split()
for i, a in enumerate(SIRA):
    bas, ses = AK[a]; t = i * OLCU; dol = np.interp(i, [0, 3, 8, 12, 15, 17], [.35, .55, .8, 1, .85, .35])
    for j, s in enumerate([bas] + ses): koy(yay(hz(s), OLCU + 1.1, .62), t - .25, (.105 if j else .16) * dol, (j - 2) * .28)
    ar = [bas, ses[0], ses[1], ses[2], ses[3], ses[2], ses[1], ses[2]] if i < N - 1 else [bas, ses[0], ses[1], ses[2]]
    for j, s in enumerate(ar):
        if i in (0, 9) and j % 2: continue
        koy(piyano(hz(s), .62 if j == 0 else .40 + .06 * (j == 4)), t + j * V / 2 + rs.uniform(-.012, .016), .20 * (.75 + .25 * dol), -.25 + .07 * j)
# --- ezgi: (ses, vuruş)
CELLO = [(1, [('A3', 3), ('G3', 1)]), (2, [('F3', 2), ('A3', 1), ('G3', 1)]), (3, [('G3', 3), ('E3', 1)]), (4, [('Bb3', 2), ('A3', 1), ('G3', 1)]), (5, [('A3', 3), ('F3', 1)]), (6, [('F3', 1), ('G3', 1), ('Bb3', 1), ('A3', 1)]), (7, [('A3', 2), ('C#4', 2)]), (12, [('C4', 2), ('A3', 2)]), (13, [('A3', 2), ('G3', 1), ('F3', 1)]), (14, [('D4', 2), ('C4', 1), ('Bb3', 1)]), (15, [('A3', 2), ('G3', .5), ('F3', .5), ('E3', 1)]), (16, [('D3', 5)])]
NEY = [(8, [('D5', 2), ('C5', 1), ('Bb4', 1)]), (9, [('Bb4', 1.5), ('A4', .5), ('F4', 2)]), (10, [('G4', 1), ('A4', 1), ('Bb4', 1), ('D5', 1)]), (11, [('C5', .5), ('Bb4', 1.5), ('G4', 2)]), (12, [('A4', 1), ('C5', 1), ('F5', 2)]), (13, [('E5', 1.5), ('C5', .5), ('A4', 2)]), (14, [('Bb4', 1), ('D5', 1), ('F5', .75), ('E5', .25), ('D5', 1)]), (15, [('C#5', 2), ('E5', 1), ('C#5', 1)]), (16, [('D5', 5)])]
for alet, ezgi, g, p in ((yay, CELLO, .30, -.22), (ney, NEY, .125, .24)):
    once = None
    for i, l in ezgi:
        t = i * OLCU
        for s, v in l: f = hz(s); koy(alet(f, v * V + .16, 1.25, 5.4, True, once) if alet is yay else alet(f, v * V + .12, once), t, g, p); once = f; t += v * V
x = np.stack([L, R]); x = f_yuksek(x, 34, 2); IR_SALON = ir(4.2, 1.15, 5200, 110, .018); x = x * .82 + np.stack([fftconvolve(x[k], IR_SALON[k])[:n] for k in (0, 1)]).astype(np.float32) * .30; x *= egri(SURE, (0, 0), (.6, 1), (SURE - 5.5, 1), (SURE - .2, 0), (SURE, 0))[:n]; x = np.tanh(x / np.abs(x).max() * 1.35) * .8
sf.write(GEC, x.T, SR, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', GEC, '-c:a', 'libmp3lame', '-b:a', '160k', '-map_metadata', '-1', sys.argv[1]], check=True); __import__('os').remove(GEC); print('ağıt', round(SURE, 1), 'sn')
