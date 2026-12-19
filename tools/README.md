# Product photo tools (not loaded by the website)

How the blank product photos in `assets/polo`, `assets/cap`, `assets/tote`
and the tee side view were made (Dec 2026):

1. Gemini renders each view of the WHITE item on a solid magenta (#FF00FF)
   background (no shadow).
2. `key.py in.png out.png` cuts it out (magenta key). Add a third argument
   (e.g. `nofill`) for items with holes, like the tote handles.
3. `build_products.py` places each cutout on the 836 x 850 canvas used by
   shirt.js (PHOTO_BOX), recolours it to every colour, and writes the
   `shade_<view>.webp` fold layers and the outlines pasted into shirt.js.

Needs: python3, pillow, numpy, opencv-python-headless.

4. The boat tote (`build_tote.py`): rendered with DARK GREEN handles and base on
   a natural canvas body. Only the green trim is recoloured (Lab shift inside
   a green/dark mask); the canvas stays natural for every colour.
