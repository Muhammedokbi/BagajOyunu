"""Kapağın son işi: sis, ışık yayılması, yağmur, gren.   python kapak_yap.py <resim.png> <derinlik.png|-> <çıktı.png> [sis metre] [yağmur 0-1]"""
import sys, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as nd
A = sys.argv[1:]; a = np.asarray(Image.open(A[0]).convert('RGB'), np.float32) / 255; H, W = a.shape[:2]; r = np.random.default_rng(4); L = float(A[3]) if len(A) > 3 else 46; YG = float(A[4]) if len(A) > 4 else 1; k = W / 1920; a = a ** 2.2
def gur(w, h, f, okt=4): return sum(nd.zoom(r.standard_normal((max(2, int(h / f * 2 ** i)) + 1, max(2, int(w / f * 2 ** i)) + 1)), (h / (max(2, int(h / f * 2 ** i)) + 1), w / (max(2, int(w / f * 2 ** i)) + 1)), order=1)[:h, :w] * .5 ** i for i in range(okt)).astype(np.float32)
y, x = np.mgrid[0:H, 0:W].astype(np.float32); u, v = x / W, y / H
if A[1] != '-':
    z = np.asarray(Image.open(A[1]), np.float32); z = z[..., 0] if z.ndim == 3 else z; z = z / (65535 if z.max() > 255 else 255) * 80; z = nd.gaussian_filter(z, 1.2 * k); n = gur(W, H, 520 * k); s = 1 - np.exp(-np.maximum(z - 6, 0) / L * (1 + .35 * n)); alcak = np.clip((v - .52) / .40, 0, 1); s = np.clip(s * (.62 + .55 * alcak), 0, .93)
    gok = np.stack([.030 + .020 * v, .050 + .028 * v, .088 + .034 * v], -1) * (1 + .18 * n)[..., None]; sicak = nd.gaussian_filter(np.clip(a.max(-1) - .30, 0, 1.2), 95 * k); gok = gok + sicak[..., None] * np.array([1.05, .58, .24]) * .85; a = a * (1 - s[..., None]) + gok * s[..., None]
p = np.clip(a - .42, 0, 3)
for sg, g in ((5, .30), (22, .34), (80, .42)): a = a + np.stack([nd.gaussian_filter(p[..., i], sg * k) for i in range(3)], -1) * g
if YG:
    I = Image.new('L', (W, H), 0); c = ImageDraw.Draw(I)
    for _ in range(int(1500 * YG)): q = r.random() ** 2.2; X, Y = r.uniform(-.05, 1.05) * W, r.uniform(-.1, 1) * H; l = (14 + 105 * q) * k; c.line([(X, Y), (X - l * .085, Y + l)], fill=int(26 + 120 * q * r.random()), width=max(1, round((1 + 1.6 * q) * k)))
    R = np.asarray(I.filter(ImageFilter.GaussianBlur(.7 * k)), np.float32) / 255; a = a + R[..., None] * (np.array([.16, .21, .30]) + a * .7) * .55
a = np.clip(a, 0, None) ** (1 / 2.2); l = a @ np.array([.3, .59, .11], np.float32); a = a + (a - l[..., None]) * .06; a = np.clip(a, 0, 1); a = a + (a * a * (3 - 2 * a) - a) * .35; vg = 1 - .42 * np.clip(np.hypot((u - .5) * 1.12, (v - .5) * 1.05) * 1.5 - .42, 0, 1.2); a = a * vg[..., None]; a = a + (r.standard_normal((H, W)) * .014)[..., None]; Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(A[2])
