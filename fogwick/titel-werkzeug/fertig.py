# Fotos fertig machen: Nacht abstimmen, 256 Farben ohne Raster, WebP verlustfrei: python3 fertig.py PFAD_PRAEFIX ZIELORDNER
import sys, os, numpy as np
from PIL import Image
pre, ziel = sys.argv[1:3]
for n in ('dusk', 'night', 'dawn', 'day'):
    a = np.asarray(Image.open(f'{pre}_{n}.png').convert('RGB')).astype(float)
    if n == 'night':   # kuehle Punkte blauer und dunkler, warme helle Punkte (Fenster, Laternen) waermer
        r, g, b = a[..., 0], a[..., 1], a[..., 2]; warm = np.clip((r - b) / 40, 0, 1) * np.clip((a.max(2) - 90) / 60, 0, 1); w = warm[..., None]; hell = 1 - np.clip((a.max(2, keepdims=True) - 185) / 50, 0, 1)   # was schon strahlt (Schilder), bleibt lesbar
        a = a * np.array([.82, .93, 1.14]) * (1 - w) + (a + (a * np.array([.12, .08, -.02]) + 6) * hell) * w
    im = Image.fromarray(a.clip(0, 255).round().astype('uint8')).quantize(256, method=0, kmeans=3, dither=Image.Dither.NONE).convert('RGB')
    f = f'{ziel}/tal_{n}.webp'; im.save(f, lossless=True, quality=100, method=6); print(n, os.path.getsize(f), len(im.getcolors(9999)), np.asarray(im).mean((0, 1)).round(1))
