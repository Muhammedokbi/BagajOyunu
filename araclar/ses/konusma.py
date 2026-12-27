"""Konuşmaları CC0 lisanslı Piper Türkçe sesleriyle üretir (sherpa-onnx).
python konusma.py <model-klasörü> <çıktı-klasörü> <sozler.json>"""
import sys, json, pathlib, numpy as np, sherpa_onnx, soundfile as sf
MODEL, CIKTI = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); CIKTI.mkdir(parents=True, exist_ok=True); SOZ = json.loads(pathlib.Path(sys.argv[3]).read_text())
def ses(ad): k = next(MODEL.glob(f'x_{ad}/vits-piper-tr_TR-{ad}-medium')); return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=str(k / f'tr_TR-{ad}-medium.onnx'), lexicon='', tokens=str(k / 'tokens.txt'), data_dir=str(k / 'espeak-ng-data'), noise_scale=.6, noise_scale_w=.75), num_threads=4)))
AYAR = {'yigit': ('fettah', 1.06), 'ic': ('fettah', 1.0), 'okbi': ('fahrettin', 1.04), 'mehdi': ('fettah', .92), 'taklit': ('fettah', .78), 'merkez': ('fahrettin', .92), 'haber': ('fahrettin', .84), 'kayit': ('fettah', .86), 'surucu': ('fettah', .76), 'devrim': ('fahrettin', 1.1), 'alperen': ('fahrettin', .96), 'ozan': ('fettah', 1.1), 'berk': ('fettah', 1.04), 'kadir': ('fahrettin', .9), 'ahmet': ('fahrettin', 1.02), 'cin': ('fettah', .74), 'cinT': ('fettah', .76)}; motor = {}
SEC = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else None  # yalnız bu sözler (virgülle)
for ad, s in SOZ.items():
    if SEC and ad not in SEC: continue
    m, h = AYAR[s['s']]; h = 1.24 if ad.endswith('_ol') else h; m = motor.setdefault(m, None) or motor.update({m: ses(m)}) or motor[m]; g = m.generate(s['m'], sid=0, speed=s.get('h', h)); x = np.asarray(g.samples, dtype=np.float32); i = np.flatnonzero(np.abs(x) > .012); x = x[max(0, i[0] - 400):i[-1] + 1800]; sf.write(CIKTI / f'{ad}.wav', x, g.sample_rate); print(f'{ad:12s} {len(x) / g.sample_rate:5.2f} sn')
