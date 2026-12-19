# magenta chroma key -> RGBA, tight crop, despill
import sys, numpy as np, cv2
from PIL import Image
def key(src, dst):
    im = np.array(Image.open(src).convert('RGB')).astype(np.int16)
    r, g, b = im[...,0], im[...,1], im[...,2]
    # magenta-ness: r and b high, g low
    mag = np.minimum(r, b) - g
    m = (mag < 60).astype(np.uint8)            # product = not magenta
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3,3),np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    h, w = m.shape
    if len(sys.argv) < 4:
        ff = m.copy(); mm = np.zeros((h+2, w+2), np.uint8); cv2.floodFill(ff, mm, (0,0), 1); m = m | (1-ff)
    # soft alpha from magenta-ness at the edge
    a = np.clip((120 - mag) / 80.0, 0, 1) * cv2.dilate(m, np.ones((3,3),np.uint8))
    a = np.where(cv2.erode(m, np.ones((5,5),np.uint8)) > 0, 1.0, a)
    # despill: pull r/b down to g+something where pinkish
    out = im.copy().astype(np.float32)
    spill = np.clip(np.minimum(r, b) - g, 0, None).astype(np.float32)
    k = np.clip(spill / 60, 0, 1)
    out[...,0] -= spill * k * 0.9; out[...,2] -= spill * k * 0.9
    out = np.clip(out, 0, 255).astype(np.uint8)
    rgba = np.dstack([out, (a * 255).astype(np.uint8)])
    x, y, ww, hh = cv2.boundingRect((a > 0.05).astype(np.uint8))
    Image.fromarray(rgba[y:y+hh, x:x+ww]).save(dst)
    print(dst, (x, y, ww, hh))
key(sys.argv[1], sys.argv[2])
