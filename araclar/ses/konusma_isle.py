"""Konuşmaların son işlemi ve soz.mp3 paketi. Bütün insan sesleri tek, temiz bir zincirden geçer: üst üste binen fısıltı ya da ikinci perde yoktur.
python konusma_isle.py <konuşma-klasörü> <sozler.json> <ses-klasörü>   -> yalnız soz.mp3 ile dizin.json'daki söz kayıtlarını yeniler"""
import sys, json, subprocess, pathlib, soundfile as sf
from sentez import *

def bogaz(sure, f0, formant, kir=.4, tit=0.0):
    n = sn(sure); t = np.arange(n) / SR; f = np.interp(t, np.linspace(0, sure, len(f0)), f0) * (1 + .10 * yavas(22, n) + tit * np.sin(2 * np.pi * 7 * t)); ph = osilator(f); d = np.clip(np.sin(ph), 0, 1) ** 6 * (1 + kir * yavas(60, n)) + .3 * beyaz(n) * np.clip(np.sin(ph), 0, 1) ** 2; return sum(f_bant(d.astype(np.float32), a * .82, a * 1.2, 2) * g for a, g in formant)
def bogma_x(sure=1.8):
    n = sn(sure); t = tt(sure); k = bogaz(sure, [118, 150, 92, 60], ((520, 1), (1180, .8), (2400, .3)), .95, .3); return (k / (np.abs(k).max() + 1e-6) * (.45 + .55 * np.abs(np.sin(2 * np.pi * (5 + 2 * np.sin(t * 2)) * t))) * egri(sure, (0, 0), (.06, 1), (sure * .7, .8), (sure, 0))).astype(np.float32)
mono = lambda x: x if x.ndim == 1 else x.mean(0) * 1.2
def esit(x, hedef=.155):
    """Konuşulan yerlerin ortalama gücünü eşitler: kimse öbüründen kısık kalmaz"""
    e = np.sqrt(f_alcak(x ** 2, 6, 1).clip(1e-10)); a = e > e.max() * .16; return x * (hedef / (np.sqrt((x[a] ** 2).mean()) + 1e-9))
def net(x, perde=1.0, oda=0.0, parlak=1.0):
    """Tek ses: perde (1'den büyük: kalın), uğultu kesilir, sözü taşıyan bant öne çıkar, düzey sıkışır"""
    x = resample_poly(x, int(round(100 * perde)), 100).astype(np.float32); x = f_yuksek(x, 90, 2); x = x - f_bant(x, 210, 420, 1) * .28 + f_bant(x, 2200, 4600, 1) * .55 * parlak + f_yuksek(x, 6000, 1) * .25 * parlak
    x = sikistir(sikistir(esit(x), .10, 2.4, .02), .16, 4, .006); x = np.tanh(esit(x, .17) * 1.25) * .8
    return mono(yanki(x, IR_ODA, oda, .2)) if oda else x
def cinsesi(x): b = np.tanh(f_alcak(resample_poly(x, 118, 100).astype(np.float32), 3400, 1) * 2); n = lambda q: q / (np.abs(q).max() + 1e-6); return topla((n(fisilda(x, .88, 1.0)), 0, .34), (sikistir(n(b), .12, 3), 0, .85)) # Bertuğ insan değildir: yalnız onda fısıltı var
def radyola(x, ciz=.05): x = sikistir(x); n = len(x) + sn(.5); x = np.pad(x, (sn(.18), n - len(x) - sn(.18))); y = np.tanh(f_bant(x, 300, 3600, 2) * 1.6) * .66; y += f_bant(y, 1500, 3200, 1) * .6; c = f_bant(beyaz(n), 500, 4600, 1) * (.6 + .4 * np.abs(yavas(4, n))); e = egri(n / SR, (0, 1), (.12, .4), (.2, .14), (n / SR - .3, .14), (n / SR - .2, .8), (n / SR, .4))[:n]; return y + c * ciz * 2.4 * np.pad(e, (0, n - len(e))) + darbeler(8, sonum(.006, .0012, .0001) * 8, n) * ciz * .7
def olum(x):
    b = np.interp(np.arange(int(len(x) * .87)) / .87 + 60 * np.sin(np.arange(int(len(x) * .87)) / SR * 2 * np.pi * 6.5), np.arange(len(x)), x).astype(np.float32); b = net(b); u = len(b) / SR; return mono(yanki(topla((np.tanh(b * 2.1 * egri(u, (0, .8), (u * .6, 1.15), (u, 1))[:len(b)]) * .8, 0, 1), (bogma_x(1.5), max(0, u - .22), .7)), IR_ORMAN, .16, .5))
# kişi: (perde, oda, parlaklık). Perdeler birbirinden ayrı durur, her kişide tek perde vardır
KISI = {'yigit': (1.05, 0, 1), 'ic': (1.05, 0, .9), 'okbi': (1.12, .07, 1.1), 'mehdi': (.89, .07, 1), 'devrim': (.95, .07, 1), 'alperen': (1.03, 0, 1.15), 'ozan': (.94, 0, 1), 'berk': (1.0, 0, 1), 'kadir': (1.09, 0, .9), 'ahmet': (.98, .06, 1), 'surucu': (1.03, 0, 1)}
def isle(ad, s, x):
    k = 'insan' if ad == 'isindim' else s['s']
    if ad.endswith('_ol'): return olum(x)
    if k == 'surucu': b = net(x, *KISI[k]); return topla((nefes(True, .5, .7), 0, .16), (b, .42, 1), (nefes(False, .7, .9), .42 + len(b) / SR, .18))
    if k in KISI: return net(x, *KISI[k])
    if k in ('merkez', 'haber'): return radyola(net(x), .05 if k == 'merkez' else .07)
    if k == 'insan': return net(x, 1.0, .16)
    if k == 'cinT': return radyola(np.pad(cinsesi(x) * .9, (sn(.3), sn(.3))), .10)
    if k == 'taklit': b = resample_poly(x, 93, 100).astype(np.float32); return mono(yanki(topla((net(np.interp(np.arange(len(b)) + 90 * np.sin(np.arange(len(b)) / SR * 3.3), np.arange(len(b)), b).astype(np.float32)), 0, .85), (fisilda(b, .82, 1.0), .03, .3)), IR_CUKUR, .25, .6))
    return mono(yanki(cinsesi(x), IR_CUKUR, .2, .35))
GUC = {'cin': 1.0, 'cinT': .9, 'taklit': 1.05, 'merkez': .95, 'haber': .9}

if __name__ == '__main__':
    KON, SOZ, CIK = pathlib.Path(sys.argv[1]), json.loads(pathlib.Path(sys.argv[2]).read_text()), pathlib.Path(sys.argv[3]); DZ = json.loads((CIK / 'dizin.json').read_text()); L, P = [], {}
    def oku(ad): x, r = sf.read(KON / f'{ad}.wav', dtype='float32'); q = gcd(SR, r); return resample_poly(x, SR // q, r // q).astype(np.float32)
    def ekle(ad, x, g): x = np.asarray(x, np.float32); x = x / (np.abs(x).max() + 1e-9) * .89; k = min(sn(.012), len(x) // 4); x[-k:] *= np.linspace(1, 0, k); bas = sum(len(q) for q in L) / SR; L.append(np.pad(x, (0, sn(.09)))); P[ad] = {'d': 'soz.mp3', 'v': [[round(bas + .4, 5), round(len(x) / SR, 5)]], 'g': g}
    yok = [ad for ad in SOZ if not (KON / f'{ad}.wav').exists()]
    for ad, s in SOZ.items():
        if ad not in yok: ekle('soz_' + ad, isle(ad, s, oku(ad)), 1.15 if ad.endswith('_ol') else GUC.get(s['s'], 1.0))
    v = []
    for a in ('telfis', 'fis1', 'fis2'): ekle('_f', radyola(np.pad(fisilda(oku(a), 1.15, 1.4), (sn(.3), sn(.3))), .12), .7); v += P.pop('_f')['v']
    P['telsiz_fisilti'] = {'d': 'soz.mp3', 'v': v, 'g': .7}; x = np.concatenate(L); isaret = np.zeros(sn(.4), np.float32); isaret[sn(.2)] = .9; x = np.concatenate([isaret, x])
    w = CIK / '_soz.wav'; sf.write(w, np.clip(x, -1, 1), SR, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(w), '-c:a', 'libmp3lame', '-b:a', '80k', '-ar', '44100', str(CIK / 'soz.mp3')], check=True); w.unlink()
    DZ['parca'] = {k: q for k, q in DZ['parca'].items() if q['d'] != 'soz.mp3'} | P; DZ['dosya']['soz.mp3'] = (CIK / 'soz.mp3').stat().st_size; (CIK / 'dizin.json').write_text(json.dumps(DZ, separators=(',', ':'))); print('söz', len(P), 'süre', round(len(x) / SR, 1), 'sn', round(DZ['dosya']['soz.mp3'] / 1048576, 2), 'MB', 'sesi olmayan', yok)
