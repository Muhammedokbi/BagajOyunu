# Motorun logosu: yandan bakılan kara delik. Işığın yolu Schwarzschild denklemiyle hesaplanır (u'' + u = 1.5 u², yarıçap birimi: olay ufku).
#   python logo.py <çıktı.png> [boy]      numpy ve Pillow ister
import sys, numpy as np
from PIL import Image, ImageFilter
CIK, N = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024
D, EGIM, YAT, YAKIN = 42.0, np.radians(4.3), np.radians(34.6), .312         # uzaklık, diskin üstünden bakış, resmin yatıklığı, görüş yarı açısı (tan)
R0, R1 = 3.05, 13.6                                                          # diskin iç ve dış yarıçapı
SS = 2; n = N * SS
# u(b, φ) tablosu: her nişan uzaklığı için ışığın yolu
A = np.concatenate([np.linspace(.0008, .055, 700), np.linspace(.0551, .078, 2200), np.linspace(.0781, .42, 1100)]); F = np.linspace(0, 3.2 * np.pi, 3400); h = F[1] - F[0]
u = np.full(len(A), 1 / D); v = np.sqrt(1 - 1 / D) / (D * np.tan(A)); T = np.zeros((len(F), len(A)), np.float32); T[0] = u; dur = np.zeros(len(A), bool)
g = lambda u: 1.5 * u * u - u
for i in range(1, len(F)):
    k1, l1 = v, g(u); k2, l2 = v + h / 2 * l1, g(u + h / 2 * k1); k3, l3 = v + h / 2 * l2, g(u + h / 2 * k2); k4, l4 = v + h * l3, g(u + h * k3)
    y, z = u + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), v + h / 6 * (l1 + 2 * l2 + 2 * l3 + l4); u, v = np.where(dur, u, y), np.where(dur, v, z); dur |= (u >= 1) | (u <= 0); u = np.clip(u, 0, 1.0001); T[i] = np.where(dur, np.where(u >= 1, 9, -9), u)
def bak(a, f):
    i = np.clip(np.interp(a, A, np.arange(len(A))), 0, len(A) - 1.001); j = np.clip(f / h, 0, len(F) - 1.001); i0, j0 = i.astype(int), j.astype(int); s, t = i - i0, j - j0
    q = [T[j0, i0], T[j0, i0 + 1], T[j0 + 1, i0], T[j0 + 1, i0 + 1]]; kotu = np.any(np.abs(q) > 5, 0) | np.any(np.array(q) <= 0, 0); return np.where(kotu, 0, (q[0] * (1 - s) + q[1] * s) * (1 - t) + (q[2] * (1 - s) + q[3] * s) * t)
e1 = np.array([0, np.sin(EGIM), np.cos(EGIM)]); sag = np.array([1., 0, 0]); yuk = np.cross(e1, sag); norm = np.array([0, 1., 0])
Y, X = np.mgrid[0:n, 0:n]; X = (X + .5) / n * 2 - 1; Y = 1 - (Y + .5) / n * 2; c, s = np.cos(YAT), np.sin(YAT); x, y = (X * c + Y * s) * YAKIN, (-X * s + Y * c) * YAKIN
d = x[..., None] * sag + y[..., None] * yuk; L = np.sqrt((d ** 2).sum(-1)) + 1e-9; a = np.arctan(L); e2 = d / L[..., None]
f1 = np.arctan2(-(e1 @ norm), e2 @ norm); f1 = np.where(f1 <= 0, f1 + np.pi, f1)
rs = np.random.default_rng(4); tab = rs.normal(size=(6, 512))
def dalga(q, ne): q = q % 512; i = q.astype(int); t = q - i; t = t * t * (3 - 2 * t); return tab[ne][i] * (1 - t) + tab[ne][(i + 1) % 512] * t
I = np.zeros((n, n)); gec = np.ones((n, n))
for k in range(3):
    f = f1 + k * np.pi; u = bak(a, f); r = np.where(u > 0, 1 / np.maximum(u, 1e-6), 1e9); P = np.cos(f)[..., None] * e1 + np.sin(f)[..., None] * e2; aci = np.arctan2(P[..., 0], P[..., 2])
    ic = np.clip((r - R0) / .07, 0, 1) * np.clip((R1 - r) / 5.2, 0, 1) ** 1.15; lr = np.log(np.clip(r, 1, 60)) * 13
    iz = .60 * dalga(lr * 1.0 + .35 * np.sin(aci), 0) + .42 * dalga(lr * 2.7 + .5 * np.sin(aci + 1), 1) + .24 * dalga(lr * 7 + .6 * np.cos(aci), 2) + .30 * dalga(lr * .8 + aci * 2.1 + 40, 3) * np.clip((r - 5.2) / 3, 0, 1)
    par = np.clip((R0 / r) ** (.50 if k == 0 else .72) * 1.16 + iz * (.07 + .11 * np.clip((r - 4.2) / 4, 0, 1)), 0, 1.4) * ic * (1.0 if k == 0 else 1.05); on = (np.cos(f) > 0) & (k == 0)
    par = np.where(on, (.80 * (R0 / r) ** 4.2 + .20 * (R0 / r) ** 1.2 * np.clip(.55 + iz * .55, 0, 1.3)) * ic * np.clip(1.06 - .30 * np.abs(np.sin(aci)), 0, 1), par * (.50 if k == 2 else 1.)) # diskin bize bakan yanı: üst kenarı parlak bir çizgi, gerisi koyu
    if k == 0: par = np.where(on, par, par * np.clip(1 - np.clip((r - 4.6) / 4.2, 0, 1) * np.sin(aci) ** 2 * (.62 + .85 * iz), .06, 1.15))
    op = np.clip((r - R0) / .07, 0, 1) * np.clip((R1 - r) / 2.2, 0, 1) * np.where(on, 1., .97); I += gec * par; gec = gec * (1 - np.clip(op, 0, 1))
im = np.asarray(Image.fromarray(np.clip(I, 0, 2).astype(np.float32)).resize((N, N), Image.BOX)); R = Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8))
hale = sum(np.asarray(R.filter(ImageFilter.GaussianBlur(N * q)), np.float32) / 255 * w for q, w in ((.006, .16), (.022, .10), (.07, .05)))
o = np.clip(im + hale * .8, 0, None); o = 1 - np.exp(-o * 1.9); o = np.clip(o / (1 - np.exp(-1.9 * 1.1)), 0, 1) ** 1.18
Image.fromarray((o * 255 + .5).astype(np.uint8)).convert('RGB').save(CIK); print('tamam', N)
