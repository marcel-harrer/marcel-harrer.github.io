# maske_A / maske_B aus den Hilfsfotos m0…m3: python3 masken.py PFAD_PRAEFIX ZIELORDNER
import sys, numpy as np
from PIL import Image
from collections import deque
pre, ziel = sys.argv[1:3]
L = lambda n: np.asarray(Image.open(f'{pre}_{n}.png').convert('RGB')).astype(float)
def aufraeumen(m, klein, loch):   # winzige Inseln weg, winzige Loecher zu (4er-Nachbarschaft)
    for wert, grenze in ((True, klein), (False, loch)):
        h, w = m.shape; seen = np.zeros_like(m)
        for y, x in np.argwhere(m == wert):
            if seen[y, x]: continue
            q = deque([(y, x)]); seen[y, x] = 1; t = []
            while q:
                a, b = q.popleft(); t.append((a, b))
                for c, d in ((a+1, b), (a-1, b), (a, b+1), (a, b-1)):
                    if 0 <= c < h and 0 <= d < w and not seen[c, d] and m[c, d] == wert: seen[c, d] = 1; q.append((c, d))
            if len(t) < grenze:
                for a, b in t: m[a, b] = not wert
    return m
def maske(a, b):   # a = mit, b = ohne die Haeuser davor
    d = np.abs(a - b).max(2); r = (a + 6) / (b + 6); lo, hi = r.min(2), r.max(2)
    # reiner Schatten: alle drei Farben fallen aehnlich stark; Lichtwechsel ebenso
    schatten = (hi - lo < 0.2 * hi + 0.03) & (lo > 0.22) & (hi < 1.12)
    return aufraeumen((d > 14) & ~schatten, 14, 250)
for n, a, b in (('A', 'm0', 'm2'), ('B', 'm1', 'm3')):
    m = maske(L(a), L(b)); [Image.fromarray((m[y:y+h, x:x+w] * 255).astype('uint8')).convert('1').save(f'{ziel}/{k}_{n}.png', optimize=True) for k, (x, y, w, h) in dict(quer=(80,125,1540,590), hoch=(590,125,690,1015)).items()]; print(n, m.mean())
