"""Denetim: kapalı her parçanın yüzleri dışarı mı bakıyor? (işaretli hacim > 0) Ters olan çağrının satırını yazar.  python yon_sina.py kulube kamp ..."""
import sys, importlib, traceback, collections, numpy as np, ortak
from ortak import Model
asil = Model.ekle; kotu = collections.Counter()
def ekle(s, V, F, U, mat, *a, **k):
    W = np.asarray(V, np.float64); kenar = collections.Counter(); vol = 0.0; c = W.mean(0); K = np.unique(np.round(W, 5), axis=0, return_inverse=True)[1].ravel()
    for f in F:
        for i in range(1, len(f) - 1): x, y, z = W[f[0]] - c, W[f[i]] - c, W[f[i + 1]] - c; vol += float(x @ np.cross(y, z)) / 6
        for i in range(len(f)): p, q = int(K[f[i]]), int(K[f[(i + 1) % len(f)]]); kenar[(min(p, q), max(p, q))] += p != q
    acik = sum(1 for v in kenar.values() if v == 1); boy = float(np.prod(np.maximum(W.max(0) - W.min(0), 1e-3)))
    if vol < -boy * .02 and acik < len(kenar) * .25: kotu[' < '.join(f'{q.name}:{q.lineno}' for q in traceback.extract_stack()[-4:-1][::-1])] += 1
    return asil(s, V, F, U, mat, *a, **k)
Model.ekle = ekle
for ad in sys.argv[1:]: importlib.import_module(ad).kur() if ad != 'eller' else importlib.import_module(ad).hepsi()
print('TERS:' if kotu else 'hepsi dışarı bakıyor'); [print(' ', n, q) for q, n in kotu.most_common(12)]
