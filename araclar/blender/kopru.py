"""Dere üstündeki iki tahta köprü. Uçları ölçülen kıyıya oturur, altında taş ayaklar vardır."""
from esyalar import *
O = json.loads((pathlib.Path(__file__).parent / 'olcu.json').read_text())['kopru']; X0, X1 = -4.7, 6.3
def kur():
    M = Model('kopru', None); k = Esya(M)
    for i, o in enumerate(O):
        tohum(200 + i * 17); xs = [q[0] for q in o['yer']]; Y = lambda x, z: float(np.interp(x, xs, [q[1] + (q[2] - q[1]) * (z + .8) / 1.6 for q in o['yer']]))
        with k.parca(f'k{i}', (0, 0, 0)):
            for a, b in bol(X0, X1, .22, .33):
                m = (a + b) / 2; y = min(0, max(Y(m, 0) + .06, -.02)) if m < -4.2 or m > 5.8 else 0; k.tahta(1.96 + R(-.08, .14), b - a - .012, .055, (m, y + R(-.006, .005), R(-.04, .04)), roty(PI / 2 + R(-.03, .03)), 'kereste', yosun=R(.15, .6), egri=1.3); [k.civi((m + R(-.03, .03), y + .032, z), r=.008) for z in (-.68, .68)]
            for z in (-.70, 0, .70): k.tomruk(X1 - X0 - .1, .135, .115, ((X0 + X1) / 2, -.155, z), roty(R(-.004, .004)), n=12, seg=9, yosun=.6, budak=.5)
            for x, yn in ((-3.55, -1), (5.05, 1)): # taş ayaklar: kıyıdan kirişin altına
                d = min(Y(x - .4, 0), Y(x + .4, 0)) - .35; y = d; n = 0
                while y < -.30:
                    h = min(R(.20, .28), -.27 - y); 
                    if h < .06: break
                    for a, b in bol(-1.12, 1.12, .34, .62): k.tas_blok(R(.62, .78), h - .012, b - a - .012, (x + R(-.03, .03) + (.10 if n % 2 else 0) * yn, y + h / 2, (a + b) / 2), roty(R(-.05, .05)), yosun=.7)
                    y += h; n += 1
                for j in range(7): k.kaya(R(.14, .30), (x + yn * R(-.9, -.35), Y(x - yn * .6, 0) + R(.0, .08), R(-1.5, 1.5)), (1.2, .75, 1), roty(R(0, 6)), yosun=.75)
            for z in (-.62, .62): b = Y(.6, z) - .3; k.tomruk(-.27 - b, .10, .11, (.6, (b - .27) / 2, z), rotz(PI / 2), n=11, yosun=.7) # derenin içindeki kazıklar
            k.tomruk(1.9, .10, .10, (.6, -.33, 0), roty(PI / 2), n=11, yosun=.6); k.arada((.6, Y(.6, 0) + .1, -.62), (.6, -.42, .62), .07, .07, yosun=.6)
            for s in (-1, 1): # korkuluk: direkler kirişe çakılı, eğik destekli
                P = np.arange(-4.35, 6.0, 1.72); T = [.98 + R(-.02, .03) for _ in P]
                for x, t in zip(P, T): k.dikme(t + .24, .085, .085, (x, -.24, s * .93), yosun=.35, don=rotx(R(-.02, .02)) @ rotz(R(-.02, .02))); k.arada((x, .03, s * 1.26), (x, .56, s * .97), .05, .05, yosun=.4) if P[0] < x < P[-1] else None; k.tahta(.62, .09, .05, (x, -.045, s * 1.02), roty(PI / 2), yosun=.5) if P[0] < x < P[-1] else None
                for a in range(len(P) - 1): k.arada((P[a] - .05, T[a] - .01, s * .93), (P[a + 1] + .05, T[a + 1] - .01, s * .93), .085, .06, yosun=.45, ek=.02); (k.arada((P[a], .50, s * .90), (P[a + 1], .50 + R(-.03, .03), s * .90), .10, .026, tur='tahta', yukari=(0, 0, 1), yosun=.4) if not (i == 0 and a == 3 and s > 0) else k.arada((P[a], .50, s * .90), (P[a] + 1.1, .06, s * .99), .10, .026, tur='tahta', yukari=(0, 0, 1), yosun=.4))
    return M
if __name__ == '__main__': kur().bitir(menzil=.7)
