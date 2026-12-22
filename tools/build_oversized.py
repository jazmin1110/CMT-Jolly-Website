"""
Oversized tee photos for the order builder (Dec 2026).
Source: the Gemini oversized blank renders, already cut out and recoloured
per colour (project-files brands/jolly/oversized-blanks-2026-12-21/,
oversized_<view>_<colour>.png). Each is placed on the 836x850 canvas used by
shirt.js (PHOTO_BOX): top of the shoulders at unit y 28, centred, 0.40
drawing units per source pixel (so the wide dropped sleeves fit the box).
Writes assets/oversized/<view>_<colour>.webp, shade_<view>.webp and prints
the outline polygons for shirt.js ('oversized:front' / 'oversized:back').
Usage: python3 tools/build_oversized.py <source folder>
"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import build_products as bp

SRC = sys.argv[1]
OUT = 'assets/oversized/'
K, CX, TOP = 0.40, 199.55, 28.0      # units per source px, centre x, top y (units)
COLOURS = ['white', 'turtle-dove', 'gargoyle', 'cork', 'estate-blue', 'snorkel-blue',
           'pastel-yellow', 'first-blush', 'true-red', 'jolly-green', 'black']

def place(path):
    im = Image.open(path).convert('RGBA')
    k = K * bp.PX
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = bp.u2p(CX, TOP)
    c = Image.new('RGBA', (bp.W, bp.H), (0, 0, 0, 0))
    c.alpha_composite(im, (round(x - im.width / 2), round(y)))
    return c

os.makedirs(OUT, exist_ok=True)
outlines = {}
for view in ('front', 'back'):
    for col in COLOURS:
        im = place(f'{SRC}/oversized_{view}_{col}.png')
        im.save(f'{OUT}{view}_{col}.webp', quality=84, method=6)
        if col == 'white':
            a = np.array(im)
            bp.shade(a).save(f'{OUT}shade_{view}.webp', quality=85)
            outlines[view] = bp.outline(a)
            ys = np.where(a[..., 3].any(1))[0]
            print(view, 'top/hem units', ys[0] / bp.PX + bp.OY, ys[-1] / bp.PX + bp.OY)
print(json.dumps(outlines))
