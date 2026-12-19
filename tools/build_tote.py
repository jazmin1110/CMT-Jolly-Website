import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
# Boat tote (Dec 19): Gemini renders with dark green trim -> only the handles + base are recoloured
from build_products import *
# Boat tote: natural canvas body stays; only the handles + base (the trim) change colour
def trim_mask(rgba):
    L = lab(rgba[..., :3])
    a = rgba[..., 3] > 128
    m = a & ((L[..., 1] < -6) | (L[..., 0] < 40))
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.GaussianBlur(m.astype(np.float32), (5, 5), 0)
def build_tote(views, colours):
    os.makedirs(OUT + 'tote2', exist_ok=True); outs = {}
    for view, spec in views.items():
        base = place(spec['cut'], spec['cx'], spec['top'], spec['scale'])
        tm = trim_mask(base)
        shade(base).save(OUT + f'tote2/shade_{view}.webp', quality=85)
        outs[view] = outline(base)
        # the green trim's own lightness, used to keep its folds
        for name, rgb in colours.items():
            if name == 'Dark Green':
                im = base
            else:
                hard = tm > 0.5
                tmp = base.copy(); tmp[..., 3] = (hard * 255).astype(np.uint8)
                rec = recolour_masked(base, rgb, hard)
                k = tm[..., None]
                im = base.copy()
                im[..., :3] = (rec[..., :3] * k + base[..., :3] * (1 - k)).astype(np.uint8)
            Image.fromarray(im).save(OUT + f'tote2/{view}_{name.lower().replace(" ", "-")}.webp', quality=84, method=6)
        np.save(OUT + f'tote2/trim_{view}.npy', tm)
        print(view, 'done')
    return outs
def recolour_masked(rgba, rgb_target, m):
    Ls = lab(rgba[..., :3]); T = lab(np.array(rgb_target, np.float32)[None, None, :])[0, 0]
    mu = np.median(Ls[..., 0][m]); out = Ls.copy()
    k = 0.75 + 0.35 * T[0] / 100
    out[..., 0] = np.clip(T[0] + (Ls[..., 0] - mu) * k, 0, 100)
    for i in (1, 2): out[..., i] = T[i] + (Ls[..., i] - np.median(Ls[..., i][m])) * 0.3
    return np.clip(cv2.cvtColor(out, cv2.COLOR_LAB2RGB) * 255, 0, 255).astype(np.uint8)
s = 0.424
o = build_tote({'front': dict(cut='tote4_front.png', cx=200, top=26, scale=s),
                'back': dict(cut='tote2_back.png', cx=200, top=26, scale=s)}, ACC_COLOURS)
json.dump(o, open(OUT + 'outlines_tote2.json', 'w'))
# strap columns on the body (units), to place the print area between them
tm = np.load(OUT + 'tote2/trim_front.npy') > 0.5
row = int((250 - OY) * PX)
xs = np.where(tm[row])[0]
print('strap px at y=250:', xs.min() if len(xs) else None, xs.max() if len(xs) else None,
      [round(x / PX + OX, 1) for x in xs[np.r_[True, np.diff(xs) > 1] | np.r_[np.diff(xs) > 1, True]]])
base_row = np.where(tm[:, int((200 - OX) * PX)])[0]
print('trim rows at centre (units):', [round(y / PX + OY, 1) for y in base_row[np.r_[True, np.diff(base_row) > 1] | np.r_[np.diff(base_row) > 1, True]]])
