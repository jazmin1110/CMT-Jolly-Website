"""
Builds the product photos for the Jolly order builder from white cutouts:
each view is placed on the 836x850 canvas that matches PHOTO_BOX in shirt.js
(400x420 drawing units, 2.2087 px per unit, origin at unit 10.3, 23.5),
recoloured to every colour (Lab shift that keeps folds), plus a shade_<view>
image (the folds, for prints to sit in) and an outline polygon in units.
"""
import json, os, sys, numpy as np, cv2
from PIL import Image
CUT = '/tmp/gen/cut/'
OUT = '/tmp/gen/out/'
W, H = 836, 850
PX = 836 / 378.5          # canvas px per drawing unit
OX, OY = 10.3, 23.5       # drawing unit at canvas px 0,0
u2p = lambda ux, uy: ((ux - OX) * PX, (uy - OY) * PX)

def lab(rgb): return cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)

def place(cut, cx, top, scale_units_per_px):
    """Put the cutout on the canvas: its top centre at unit (cx, top)."""
    im = Image.open(CUT + cut).convert('RGBA')
    k = scale_units_per_px * PX                  # cut px -> canvas px
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    x, y = u2p(cx, top)
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(im, (round(x - im.width / 2), round(y)))
    return np.array(canvas)

def recolour(rgba, rgb_target, dark_fill=None):
    rgb = rgba[..., :3]; a = rgba[..., 3]
    m = a > 128
    core = cv2.erode(m.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0
    Ls = lab(rgb)
    T = lab(np.array(rgb_target, np.float32)[None, None, :])[0, 0]
    mu = np.median(Ls[..., 0][core])
    out = Ls.copy()
    k = 0.75 + 0.35 * T[0] / 100           # a bit less fold contrast on dark colours
    out[..., 0] = np.clip(T[0] + (Ls[..., 0] - mu) * k, 0, 100)
    for i in (1, 2):
        out[..., i] = T[i] + (Ls[..., i] - np.median(Ls[..., i][core])) * 0.3
    res = np.clip(cv2.cvtColor(out, cv2.COLOR_LAB2RGB) * 255, 0, 255).astype(np.uint8)
    # metal bits (buckles) and the dark inside of the cap keep their own look
    if dark_fill is not None:
        keep = dark_fill
        res[keep] = rgb[keep]
    return np.dstack([res, a])

def shade(rgba):
    """White where the cloth is flat, darker in the folds (multiply layer)."""
    rgb = rgba[..., :3].astype(np.float32); a = rgba[..., 3] > 128
    g = cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32)
    core = cv2.erode(a.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0
    ref = np.percentile(g[core], 75)
    s = np.clip(g / ref * 255, 0, 255)
    s[~a] = 255
    return Image.fromarray(s.astype(np.uint8)).convert('RGB')

def outline(rgba, n=40):
    m = (rgba[..., 3] > 128).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    eps = 0.004 * cv2.arcLength(c, True)
    p = cv2.approxPolyDP(c, eps, True)[:, 0, :]
    return [[round(x / PX + OX, 1), round(y / PX + OY, 1)] for x, y in p]

def special_mask(rgba):
    """Pixels that are not white cloth: metal (bluish grey, mid) and the dark inside."""
    rgb = rgba[..., :3].astype(np.int16)
    g = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    return (rgba[..., 3] > 128) & ((g < 90))

def build(product, views, colours, slug_fn=lambda n: n.lower().replace(' ', '-')):
    os.makedirs(OUT + product, exist_ok=True)
    outlines = {}
    for view, spec in views.items():
        base = place(spec['cut'], spec['cx'], spec['top'], spec['scale'])
        # keep the dark inside of the cap neutral
        sp = special_mask(base) if spec.get('keep_dark') else None
        if sp is not None:
            base[sp, :3] = np.clip(base[sp, :3].mean(1, keepdims=True), 0, 60).astype(np.uint8).repeat(3, 1)
        shade(base).save(OUT + f'{product}/shade_{view}.webp', quality=85)
        outlines[view] = outline(base)
        for name, rgb in colours.items():
            im = recolour(base, rgb, sp) if name != 'White' else base
            Image.fromarray(im).save(OUT + f'{product}/{view}_{slug_fn(name)}.webp', quality=84, method=6)
        print(product, view, 'done')
    return outlines

TEE_COLOURS = {  # measured from the real tee photos (assets/tee)
    'White': (235, 234, 237), 'Turtle Dove': (212, 202, 194), 'Gargoyle': (119, 118, 114),
    'Cork': (137, 119, 108), 'Estate Blue': (40, 52, 81), 'Snorkel Blue': (22, 80, 157),
    'Pastel Yellow': (247, 228, 150), 'First Blush': (236, 198, 190), 'True Red': (177, 35, 41),
    'Jolly Green': (37, 106, 64), 'Black': (31, 31, 33),
}
ACC_COLOURS = {
    'White': (235, 234, 237), 'Black': (31, 31, 33), 'Navy': (33, 40, 66),
    'Dark Green': (30, 62, 44), 'Dark Red': (104, 26, 34),
}
