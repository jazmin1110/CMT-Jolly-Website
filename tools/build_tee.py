"""
Classic tee photos for the order builder, front and back (Dec 22, 2026).
Source: the blank renders drawn to the size chart (size M, 21 x 27 in), cut
out and recoloured per colour (project-files
brands/jolly/classic-blanks-2026-12-22/, classic_<view>_<colour>.png). They
replace photos whose body was too slim (0.60 wide per 1 long; the chart is
0.78). Each is placed on the 836x850 canvas used by shirt.js (PHOTO_BOX): top
of the shoulders at unit y 28, centred, 304 units from shoulder to hem.
Writes assets/tee/<view>_<colour>.webp, shade_<view>.webp and prints the
outline polygons for shirt.js ('tee:front' / 'tee:back') and the sizes for
content.js (scale). The side view photos are not touched.
Usage: python3 tools/build_tee.py <source folder>
"""
import sys, os, json, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
import build_products as bp

SRC = sys.argv[1]
OUT = 'assets/tee/'
CX, TOP, DOWN = 200, 28.0, 304.0     # centre x, shoulder top, length (units)
COLOURS = ['white', 'turtle-dove', 'gargoyle', 'cork', 'estate-blue', 'snorkel-blue',
           'pastel-yellow', 'first-blush', 'true-red', 'jolly-green', 'black']

def place(path):
    im = Image.open(path).convert('RGBA')
    k = DOWN * bp.PX / im.height
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = bp.u2p(CX, TOP)
    c = Image.new('RGBA', (bp.W, bp.H), (0, 0, 0, 0))
    c.alpha_composite(im, (round(x - im.width / 2), round(y)))
    return c

outlines = {}
for view in ('front', 'back'):
    for col in COLOURS:
        im = place(f'{SRC}/classic_{view}_{col}.png')
        im.save(f'{OUT}{view}_{col}.webp', quality=84, method=6)
        if col == 'white':
            a = np.array(im)
            bp.shade(a).save(f'{OUT}shade_{view}.webp', quality=85)
            outlines[f'tee:{view}'] = bp.outline(a)
            m = a[..., 3] > 128
            ys = np.where(m.any(1))[0]
            row = np.where(m[int(ys[0] + 0.7 * (ys[-1] - ys[0]))])[0]
            print(view, 'top', round(ys[0] / bp.PX + bp.OY, 1), 'hem', round(ys[-1] / bp.PX + bp.OY, 1),
                  'body width', round((row[-1] - row[0]) / bp.PX, 1), 'units')
print(json.dumps(outlines).replace(', ', ','))
