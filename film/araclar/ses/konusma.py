"""Replikleri CC0 lisanslı Piper Türkçe sesleriyle üretir (sherpa-onnx).
Kullanım: python konusma.py <model-klasörü> <çıktı-klasörü>"""
import sys, pathlib, numpy as np, sherpa_onnx, soundfile as sf

MODEL, CIKTI = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); CIKTI.mkdir(parents=True, exist_ok=True)

def ses(ad):
    k = next(MODEL.glob(f'x_{ad}/vits-piper-tr_TR-{ad}-medium'))
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
        vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=str(k / f'tr_TR-{ad}-medium.onnx'), lexicon='', tokens=str(k / 'tokens.txt'), data_dir=str(k / 'espeak-ng-data'), noise_scale=0.6, noise_scale_w=0.75), num_threads=2)))

SATIR = [ # dosya, ses, hız, metin
    ('haber1', 'fahrettin', 0.86, "Karaçam'da kaybolan Bertuğ'dan, üç gündür haber alınamıyor."),
    ('haber2', 'fahrettin', 0.86, 'Jandarma, yoğun sis yüzünden, aramalara sabaha kadar ara verdi.'),
    ('haber3', 'fahrettin', 0.86, 'Görgü tanıkları, o gece bölgede, eski model, açık renk bir otomobil gördüklerini'),
    ('haber4', 'fahrettin', 0.86, 'Karaçam yolunda kaybolan sürücüden, üç gündür haber alınamıyor.'),
    ('haber5', 'fahrettin', 0.86, 'Görgü tanıkları, direksiyonda, yarı çıplak, sakallı bir adam gördüklerini'),
    ('bos', 'fettah', 0.8, 'Bagaj boştu.'), ('cukur', 'fettah', 0.82, 'Bu çukuru, dün gece ben kazmıştım.'),
    ('usudum', 'fettah', 0.74, 'Çok üşüdüm.'),
]
motor = {}
for ad, s, hiz, metin in SATIR:
    m = motor.setdefault(s, ses(s)); g = m.generate(metin, sid=0, speed=hiz); x = np.asarray(g.samples, dtype=np.float32)
    e = np.abs(x) > 0.012; i = np.flatnonzero(e); x = x[max(0, i[0] - 400):i[-1] + 1800]
    sf.write(CIKTI / f'{ad}.wav', x, g.sample_rate); print(f'{ad:9s} {len(x) / g.sample_rate:5.2f} sn  {g.sample_rate} Hz  tepe {np.abs(x).max():.2f}')
