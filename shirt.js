/**
 * ============================================================================
 * JOLLY WEBSITE - SHIRT DRAWINGS
 * ============================================================================
 * Draws the shirts (and the print samples on them) as SVG, so any colour
 * from content.js works without needing a photo for every colour.
 * When real product photos exist, they can replace these drawings.
 * You should not need to edit this file.
 * ============================================================================
 */

const Shirt = (function () {
  let uid = 0;

  // ---- colour helpers ------------------------------------------------------
  function luminance(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  function isLight(hex) { return luminance(hex) > 0.28; }
  function inkFor(hex) { return isLight(hex) ? '#1E1E1E' : '#F7F5F0'; }
  function threadFor(hex) {
    if (!isLight(hex)) return '#F8C81C';
    return luminance(hex) > 0.6 ? '#E4032B' : '#1E1E1E';
  }

  // ---- the shirt outlines (viewBox 0 0 400 420) ----------------------------
  const BODY =
    'M165 28 C 180 48, 220 48, 235 28 L 272 40 L 372 104 L 338 166 L 300 142 ' +
    'L 302 404 Q 200 414 98 404 L 100 142 L 62 166 L 28 104 L 128 40 Z';

  // Where a shirt photo sits in the drawing's 400 x 420 box, so the print
  // zones below land in the same places on the photo as on the drawing
  // (the photos in assets/tee are cut out at this framing)
  const PHOTO_BOX = { x: 10.3, y: 23.5, w: 378.5, h: 384.9 };

  // Where each print placement sits on the shirt
  const ZONES = {
    chest: { x: 222, y: 92,  w: 58,  h: 46 },   // left chest (the wearer's left)
    front: { x: 128, y: 104, w: 144, h: 136 },  // full front
    nape:  { x: 156, y: 62,  w: 88,  h: 46 },   // upper back, under the collar
    back:  { x: 122, y: 88,  w: 156, h: 150 },  // full back
    // side views (photos only)
    sleeve:        { x: 178, y: 105, w: 66,  h: 56 },  // tee, left sleeve
    'polo-sleeve': { x: 188, y: 115, w: 55,  h: 50 },  // polo, left sleeve
    // the cap (embroidery)
    'cap-front':   { x: 135, y: 150, w: 130, h: 65 },  // front panels
    'cap-back':    { x: 160, y: 195, w: 80,  h: 40 },  // above the strap
    'cap-side':    { x: 235, y: 170, w: 60,  h: 55 },  // left side panel
    // the tote bag
    // (front: on the pocket, between the two handles; back: between the handles)
    'tote-front':  { x: 153, y: 242, w: 94,  h: 100 },
    'tote-back':   { x: 153, y: 185, w: 94,  h: 150 },
  };
  // The right side view is the left side photo flipped, so its spots are
  // the left ones mirrored: "sleeve-r", "polo-sleeve-r", "cap-side-r"
  const mirrorX = (x, w) => 400 - x - w;
  ['sleeve', 'polo-sleeve', 'cap-side'].forEach(k => {
    const z = ZONES[k];
    ZONES[k + '-r'] = { x: mirrorX(z.x, z.w), y: z.y, w: z.w, h: z.h };
  });

  // ---- print artwork, drawn inside a box -----------------------------------
  function art(method, box, shirtHex) {
    const { x, y, w, h } = box;
    const ink = inkFor(shirtHex);
    const cx = x + w / 2;
    const id = 'a' + (++uid);

    // DTF: a crisp full-colour transfer that sits on top of the fabric
    if (method === 'dtf') {
      return (
        `<g class="art">` +
        `<circle cx="${cx}" cy="${y + h * 0.28}" r="${Math.min(w, h) * 0.2}" fill="#E4032B"/>` +
        `<circle cx="${cx + Math.min(w, h) * 0.14}" cy="${y + h * 0.14}" r="${Math.min(w, h) * 0.06}" fill="#F8C81C"/>` +
        `<text x="${cx}" y="${y + h * 0.74}" text-anchor="middle" font-family="Archivo, sans-serif" ` +
        `font-weight="900" font-stretch="75%" font-size="${w * 0.28}" fill="${ink}" textLength="${w * 0.92}" lengthAdjust="spacingAndGlyphs">YOUR LOGO</text>` +
        `<rect x="${x + w * 0.04}" y="${y + h * 0.82}" width="${w * 0.92}" height="${h * 0.06}" fill="#1436B4"/>` +
        `</g>`
      );
    }
    // DTG: photo-like full colour artwork printed into the cotton
    if (method === 'dtg') {
      return (
        `<g class="art"><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * 0.06}"/></clipPath>` +
        `<g clip-path="url(#${id})" opacity="0.94">` +
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#8EC5E8"/>` +
        `<circle cx="${x + w * 0.7}" cy="${y + h * 0.32}" r="${w * 0.16}" fill="#F8C81C"/>` +
        `<path d="M${x} ${y + h * 0.78} L${x + w * 0.32} ${y + h * 0.42} L${x + w * 0.58} ${y + h * 0.72} L${x + w * 0.78} ${y + h * 0.5} L${x + w} ${y + h * 0.74} V${y + h} H${x} Z" fill="#0B6B2C"/>` +
        `<path d="M${x} ${y + h * 0.86} Q${x + w * 0.5} ${y + h * 0.74} ${x + w} ${y + h * 0.88} V${y + h} H${x} Z" fill="#1436B4"/>` +
        `</g></g>`
      );
    }
    // Embroidery: a stitched badge
    if (method === 'embroidery') {
      const t = threadFor(shirtHex);
      const r = Math.min(w, h) * 0.46;
      return (
        `<g class="art" fill="none" stroke="${t}" stroke-linecap="round">` +
        `<circle cx="${cx}" cy="${y + h / 2}" r="${r}" stroke-width="${Math.min(w, h) * 0.035}" stroke-dasharray="${Math.min(w, h) * 0.03} ${Math.min(w, h) * 0.018}"/>` +
        `<circle cx="${cx}" cy="${y + h / 2}" r="${r * 0.82}" stroke-width="${Math.min(w, h) * 0.012}" stroke-dasharray="${Math.min(w, h) * 0.02} ${Math.min(w, h) * 0.014}"/>` +
        `<text x="${cx}" y="${y + h / 2 + r * 0.18}" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" ` +
        `font-stretch="80%" font-size="${r * 0.5}" fill="${t}" stroke="none" textLength="${r * 1.4}" lengthAdjust="spacingAndGlyphs">LOGO</text>` +
        `</g>`
      );
    }
    return '';
  }

  // ---- the prints on one side --------------------------------------------
  function printsSvg(o, c, id, soft) {
    let t = '';
    // the prints for this side (front, back or side view): a side can carry
    // several prints, each with its own method and spot (a preset zone or a
    // free "custom" spot)
    // (the side views' prints come as sidePrints / rightPrints: o.side is the view's name)
    const side = o.side === 'side' ? o.sidePrints : o.side === 'right' ? o.rightPrints : o[o.side];
    const decos = (Array.isArray(side) ? side : side ? [side] : []).filter(d => d && d.method);
    let anyArt = false;
    decos.forEach((deco, i) => {
      const zone = zoneOf(deco);
      if (!zone) return;
      const custom = deco.place === 'custom';
      const canDrag = custom || !!deco.art;
      const isActive = o.handles && i === o.active;
      t += `<g class="print${canDrag ? ' drag' : ''}${isActive ? ' active' : ''}" data-side="${o.side}" data-i="${i}">`;
      let ink;
      if (deco.art) {
        anyArt = true;
        // in a custom spot the picture fills the spot; in a preset zone it
        // keeps its own size and offset inside the zone
        // (with Lock ratio off the spot can be any shape, so the picture stretches to it)
        const d = custom ? Object.assign({}, deco, { art: Object.assign({}, deco.art, { scale: 1, dx: 0, dy: 0, w: zone.w, h: zone.h }) }) : deco;
        ink = userArt(d, c, o.side, zone);
      } else {
        ink = art(deco.method, zone, c);
      }
      t += ink;
      // On a photo: lay the shirt's folds over the print (only where there
      // is ink), so it looks printed into the cloth, not pasted on top
      if (o.shade) {
        const mid = 'm' + (++uid);
        const P = PHOTO_BOX;
        t += `<mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="420" style="mask-type:alpha">${ink}</mask>` +
          // (the mask sits on a group, so a flipped shade still lines up with the ink)
          `<g mask="url(#${mid})" style="mix-blend-mode:multiply" pointer-events="none">` +
          `<image href="${o.shade}" x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" preserveAspectRatio="none"${o.mirror ? ' transform="translate(400 0) scale(-1 1)"' : ''}/></g>`;
      }
      // On the builder stage: a dashed box shows a custom spot can be moved,
      // with an invisible layer on top so it is easy to grab
      if (o.handles && custom) {
        t += `<rect class="spot-box" x="${(zone.x - 3).toFixed(1)}" y="${(zone.y - 3).toFixed(1)}" width="${(zone.w + 6).toFixed(1)}" height="${(zone.h + 6).toFixed(1)}" rx="4" ` +
          `fill="rgba(0,0,0,0)" stroke="${isActive ? '#1436B4' : 'rgba(20,54,180,0.45)'}" stroke-width="${isActive ? 2 : 1.4}" stroke-dasharray="5 4"/>`;
        if (isActive) t += resizeHandles(zone, o.sizeText ? o.sizeText(deco, i) : '');
      }
      t += `</g>`;
    });
    if (anyArt && !o.photo) {
      // the folds show through the print, so it sits in the cloth
      t += `<g clip-path="url(#${id})" style="mix-blend-mode:multiply" pointer-events="none">` +
        `<path d="M100 142 Q 120 260 108 404 L 98 404 Z" fill="${soft}"/>` +
        `<path d="M300 142 Q 282 260 292 404 L 302 404 Z" fill="${soft}"/>` +
        `<path d="M150 300 Q 200 286 252 304 Q 200 296 150 300 Z" fill="${soft}"/></g>`;
    }

    return t;
  }

  // ---- the shirt itself ----------------------------------------------------
  /**
   * opts: {
   *   shape: "tee" | "oversized" | "vneck" | "polo",
   *   color: "#hex",
   *   side: "front" | "back" | "side" | "right"   (which view; "side" = left)
   *   sidePrints / rightPrints: the prints on the left / right side views
   *   front: a list of prints, e.g. [{ method: "dtf", place: "chest" },
   *          { method: "dtg", place: "custom", spot: { cx, cy, w } }]
   *   back:  the same, with place "nape" | "back" | "custom"
   *          (a single print object, or null, also works)
   *   handles: true      (builder stage: show the dashed box on custom spots)
   *   active: 0          (which print is being edited, for the handles)
   *   sizeText: fn(print, i) (text for the size tag on the active custom spot)
   *   photo: "assets/tee/front_white.webp"  (a real photo instead of the drawing)
   *   shade: "assets/tee/shade_front.webp"  (its folds, laid over the prints)
   *   size: "M"          (shown on the neck tag)
   *   outline: true      (draw the outline in the SVG itself, for downloads)
   * }
   * A side can also carry the customer's own artwork:
   *   front: { method, place, art: { href, w, h, scale, dx, dy } }
   *   href = image data, w/h = its pixel size, scale = 0.3–1 of the print
   *   area, dx/dy = offset from the centre as a fraction of the print area.
   */
  function draw(opts) {
    const o = Object.assign({ shape: 'tee', color: '#F4F2EE', side: 'front', front: null, back: null, size: '' }, opts);
    const id = 's' + (++uid);
    const c = o.color;
    const dark = isLight(c) ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.35)';
    const soft = isLight(c) ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.18)';
    const stitch = isLight(c) ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.22)';
    const front = o.side === 'front';

    let s = `<svg viewBox="0 0 400 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.side} view">`;
    s += `<defs><clipPath id="${id}"><path d="${BODY}"/></clipPath></defs>`;

    // A real photo of the blank shirt, when there is one for this colour
    // (o.photo = the picture, o.shade = its folds, for prints to sit in)
    if (o.photo) {
      const P = PHOTO_BOX;
      // o.mirror: the right side view, drawn from the left side photo flipped
      s += `<image href="${o.photo}" x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" preserveAspectRatio="none"${o.mirror ? ' transform="translate(400 0) scale(-1 1)"' : ''}/>`;
      s += printsSvg(o, c, id, soft);
      s += `</svg>`;
      return s;
    }

    // body
    s += `<path d="${BODY}" fill="${c}"${o.outline ? ' stroke="rgba(0,0,0,0.3)" stroke-width="2"' : ''}/>`;

    // folds and shading
    s += `<g clip-path="url(#${id})">` +
      `<path d="M100 142 Q 120 260 108 404 L 98 404 Z" fill="${soft}"/>` +
      `<path d="M300 142 Q 282 260 292 404 L 302 404 Z" fill="${soft}"/>` +
      `<path d="M150 300 Q 200 286 252 304 Q 200 296 150 300 Z" fill="${soft}"/>` +
      `</g>`;

    // armhole seams and hem stitching
    s += `<g fill="none" stroke="${dark}" stroke-width="2">` +
      `<path d="M128 40 Q 112 96 100 142"/><path d="M272 40 Q 288 96 300 142"/></g>`;
    s += `<g fill="none" stroke="${stitch}" stroke-width="1.6" stroke-dasharray="5 4">` +
      `<path d="M38 112 L 68 158"/><path d="M362 112 L 332 158"/>` +
      `<path d="M101 392 Q 200 402 299 392"/></g>`;

    // neckline
    if (o.shape === 'vneck' && front) {
      s += `<path d="M165 28 L 200 84 L 235 28 Z" fill="${dark}"/>`;
      s += `<path d="M165 28 L 200 84 L 235 28" fill="none" stroke="${c}" stroke-width="9"/>`;
      s += `<path d="M165 28 L 200 84 L 235 28" fill="none" stroke="${dark}" stroke-width="1.5"/>`;
    } else if (o.shape === 'polo' && front) {
      s += `<path d="M165 28 C 185 18 215 18 235 28 L 200 46 Z" fill="${dark}"/>`;
      s += `<rect x="190" y="40" width="20" height="74" fill="${c}" stroke="${dark}" stroke-width="1.5"/>`;
      s += `<circle cx="200" cy="62" r="3" fill="${dark}"/><circle cx="200" cy="90" r="3" fill="${dark}"/>`;
      s += `<path d="M165 28 L 200 46 L 178 76 L 150 40 Z" fill="${c}" stroke="${dark}" stroke-width="1.5"/>`;
      s += `<path d="M235 28 L 200 46 L 222 76 L 250 40 Z" fill="${c}" stroke="${dark}" stroke-width="1.5"/>`;
    } else if (front) {
      s += `<path d="M165 28 C 185 16 215 16 235 28 C 220 48 180 48 165 28 Z" fill="${dark}"/>`;
      s += `<path d="M165 28 C 180 48, 220 48, 235 28" fill="none" stroke="${c}" stroke-width="10"/>`;
      s += `<path d="M165 28 C 180 48, 220 48, 235 28" fill="none" stroke="${dark}" stroke-width="1.5"/>`;
      s += `<path d="M160 26 C 178 54, 222 54, 240 26" fill="none" stroke="${dark}" stroke-width="1.2"/>`;
      // silk size tag inside the back of the neck
      if (o.size) {
        s += `<rect x="189" y="20" width="22" height="12" fill="#F7F5F0" stroke="rgba(0,0,0,.25)" stroke-width="0.8"/>` +
          `<text x="200" y="29.5" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="8.5" fill="#1E1E1E">${o.size}</text>`;
      }
    } else {
      s += `<path d="M165 28 C 180 38, 220 38, 235 28" fill="none" stroke="${dark}" stroke-width="2"/>`;
      s += `<path d="M162 27 C 180 42, 220 42, 238 27" fill="none" stroke="${stitch}" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    }

    // (no sleeve tag: the shirts are shown plain)

    s += printsSvg(o, c, id, soft);

    s += `</svg>`;
    return s;
  }

  // ---- custom spots ---------------------------------------------------------
  /**
   * A custom spot is stored as its centre and width in shirt units:
   *   spot: { cx, cy, w }
   * Its height follows the artwork's shape (or a 5:4 box for the samples).
   */
  // The active custom spot: four corner squares to drag (resize) and a
  // little tag with its size in inches. Each corner has a bigger invisible
  // circle so it is easy to grab with a finger.
  function resizeHandles(zone, label) {
    const x0 = zone.x - 3, y0 = zone.y - 3, x1 = zone.x + zone.w + 3, y1 = zone.y + zone.h + 3;
    const corners = [['nw', x0, y0], ['ne', x1, y0], ['sw', x0, y1], ['se', x1, y1]];
    let t = '';
    corners.forEach(([c, x, y]) => {
      t += `<g class="spot-handle" data-corner="${c}">` +
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="rgba(0,0,0,0)"/>` +
        `<rect x="${(x - 5).toFixed(1)}" y="${(y - 5).toFixed(1)}" width="10" height="10" rx="2" fill="#fff" stroke="#1436B4" stroke-width="2"/></g>`;
    });
    if (label) {
      // under the box, or above it when the box sits low on the shirt
      const w = label.length * 5.6 + 14, h = 17;
      const cx = (x0 + x1) / 2;
      const ty = y1 + 8 + h <= 414 ? y1 + 8 : y0 - 8 - h;
      t += `<g class="spot-size" pointer-events="none">` +
        `<rect x="${(cx - w / 2).toFixed(1)}" y="${ty.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="8.5" fill="#1436B4"/>` +
        `<text x="${cx.toFixed(1)}" y="${(ty + 12).toFixed(1)}" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10" font-weight="600" fill="#fff">${label}</text></g>`;
    }
    return t;
  }

  function spotBox(spot, a) {
    const ratio = a && a.w && a.h ? a.w / a.h : 1.25;
    // spot.h is only set when "Lock ratio" is off (the box can be any shape)
    const w = spot.w, h = spot.h || w / ratio;
    return { x: spot.cx - w / 2, y: spot.cy - h / 2, w, h };
  }
  // The shirt outline as points (sleeves included), to keep spots on it
  const OUTLINE = [[165, 30], [200, 46], [235, 30], [272, 40], [372, 104], [338, 166], [300, 142],
    [302, 404], [200, 410], [98, 404], [100, 142], [62, 166], [28, 104], [128, 40]];
  // Outlines of the product photos, traced from the pictures
  // (key "shape:side"; generated with the photos, do not edit by hand)
  const OUTLINES = {
    'polo:front': [[92.2,63.3],[20.3,137.6],[65.1,189.2],[87.7,181.1],[83.2,368.9],[315.9,369.4],[310.5,181.1],[333.6,189.2],[378.4,139.4],[306.9,63.3],[249.8,42.1],[233.1,24.0],[165.6,24.0],[149.3,42.1]],
    'polo:back': [[92.7,63.3],[20.3,138.0],[65.1,189.2],[87.7,181.1],[83.2,368.9],[315.9,369.4],[310.5,181.5],[333.6,189.2],[378.4,139.4],[306.9,63.3],[250.3,43.0],[233.5,24.0],[166.5,24.0],[148.4,43.0]],
    'polo:side': [[176.5,38.4],[150.7,84.6],[141.6,124.5],[134.4,353.1],[145.7,363.1],[189.6,369.9],[194.6,349.9],[199.6,370.3],[243.5,363.5],[264.7,350.4],[255.2,148.9],[245.3,110.0],[244.8,85.1],[196.4,44.3]],
    'oversized:front': [[10.3,120.4],[10.3,137.6],[48.8,186.0],[75.0,178.8],[74.1,345.0],[325.9,344.5],[323.6,178.8],[349.0,186.5],[387.9,138.0],[388.3,120.4],[322.2,66.1],[233.5,28.0],[203.2,35.7],[165.1,28.0],[77.3,65.6]],
    'oversized:back': [[10.3,120.8],[10.8,138.5],[49.2,186.5],[75.0,178.8],[74.1,345.4],[325.9,345.0],[323.6,178.3],[349.0,186.5],[388.3,137.6],[388.3,120.8],[321.8,66.1],[233.5,28.5],[196.4,36.2],[165.6,28.0],[80.0,64.2]],
    'tee:front': [[22.1,114.1],[65.1,164.8],[83.6,157.5],[82.3,330.0],[316.8,330.0],[315.5,157.1],[334.0,164.8],[377.0,114.1],[308.7,51.6],[238.9,28.0],[202.3,37.5],[160.2,28.0],[89.5,52.5]],
    'tee:back': [[22.1,114.5],[65.1,166.6],[83.2,159.3],[82.7,330.9],[317.3,330.5],[315.9,159.3],[334.5,166.1],[377.5,114.5],[309.6,53.4],[238.5,28.0],[204.5,36.6],[160.6,28.0],[90.9,52.9]],
    'tee:side': [[231.2,24.0],[203.6,30.3],[164.7,59.3],[133.9,132.6],[125.8,383.4],[141.1,397.0],[158.3,402.5],[228.5,403.8],[258.9,397.9],[273.3,388.9],[265.7,104.1],[256.6,63.8]],
    'cap:front': [[286.5,130.8],[255.7,110.4],[212.2,101.4],[198.6,93.2],[187.8,100.9],[140.7,111.3],[103.1,139.4],[80.9,182.0],[70.5,253.0],[80.9,258.9],[78.7,313.7],[87.7,335.9],[109.0,338.6],[195.5,320.1],[237.6,324.1],[292.4,339.1],[312.3,332.7],[319.1,308.3],[316.4,259.4],[328.6,252.6],[325.4,213.7],[314.5,172.9]],
    'cap:back': [[137.1,117.7],[101.3,147.1],[79.6,192.4],[71.4,231.8],[70.1,271.2],[83.6,297.0],[132.5,321.9],[240.3,330.9],[252.5,322.3],[293.3,311.0],[319.5,292.0],[329.9,268.9],[325.4,215.0],[311.8,170.6],[284.2,131.7],[257.0,115.4],[202.7,100.5]],
    'cap:side': [[377.0,212.8],[362.1,179.2],[341.3,154.8],[313.2,136.7],[256.6,115.4],[250.7,120.8],[195.9,125.8],[168.3,137.6],[132.1,171.5],[99.9,230.4],[22.1,251.7],[15.7,264.8],[33.8,298.3],[70.5,315.1],[126.7,309.2],[194.6,283.8],[290.6,300.1],[353.5,299.2],[381.6,285.6],[383.4,265.7],[369.8,257.6]],
    'tote:front': [[193.7,27.1],[172.8,42.1],[156.5,73.8],[131.2,164.8],[55.1,171.5],[62.8,335.9],[71.9,371.7],[87.3,393.9],[315.0,393.9],[336.7,334.5],[344.4,172.0],[268.8,166.1],[231.7,50.2],[214.5,30.7]],
    'tote:back': [[191.9,27.6],[171.5,43.9],[154.7,77.8],[131.2,164.8],[54.7,172.5],[62.8,335.9],[73.2,375.7],[86.4,393.9],[315.5,393.9],[336.7,335.0],[344.4,172.0],[268.8,166.1],[230.8,48.4],[215.4,31.2]],
  };
  // (the right side: the left side outline, mirrored)
  Object.keys(OUTLINES).filter(k => k.endsWith(':side')).forEach(k => {
    OUTLINES[k.replace(':side', ':right')] = OUTLINES[k].map(([x, y]) => [400 - x, y]);
  });
  const outlineFor = (shape, side) => OUTLINES[`${shape}:${side}`] || OUTLINE;
  // Is a point on the item? (shape/side pick the outline; default: the tee)
  function onShirt(x, y, shape, side) {
    const poly = shape ? outlineFor(shape, side) : OUTLINE;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  // Keep a spot's centre on the shirt: if it is off, pull it back toward
  // the middle of the body until it is on
  function clampSpot(spot, shape, side) {
    // pull toward the middle of the item (the average of its outline)
    const poly = shape ? outlineFor(shape, side) : OUTLINE;
    const mx = poly === OUTLINE ? 200 : poly.reduce((a, p) => a + p[0], 0) / poly.length;
    const my = poly === OUTLINE ? 240 : poly.reduce((a, p) => a + p[1], 0) / poly.length;
    let n = 0;
    while (!onShirt(spot.cx, spot.cy, shape, side) && n++ < 60) {
      spot.cx += (mx - spot.cx) * 0.08;
      spot.cy += (my - spot.cy) * 0.08;
    }
    return spot;
  }
  // The box a print is drawn in: a preset zone or its custom spot
  function zoneOf(deco) {
    if (deco.place === 'custom') return deco.spot ? spotBox(deco.spot, deco.art) : null;
    return ZONES[deco.place] || null;
  }

  // ---- the customer's own artwork -------------------------------------------
  /** Where the artwork sits inside its print area, in shirt units. */
  function artBox(place, a) {
    const z = typeof place === 'string' ? ZONES[place] : place;
    const ratio = a.w / a.h;
    const base = Math.min(z.w, z.h * ratio);
    const w = base * a.scale, h = w / ratio;
    const maxX = (z.w - w) / 2, maxY = (z.h - h) / 2;
    const ox = Math.max(-maxX, Math.min(maxX, a.dx * z.w));
    const oy = Math.max(-maxY, Math.min(maxY, a.dy * z.h));
    return { x: z.x + maxX + ox, y: z.y + maxY + oy, w, h, zone: z };
  }

  function userArt(deco, shirtHex, side, zone) {
    const a = deco.art;
    const b = artBox(zone || deco.place, a);
    const fid = 'u' + (++uid);
    let filter = '';
    let defs = '';
    if (deco.method === 'embroidery') {
      // raised thread: fine horizontal stitches, a little shine and a shadow
      defs = `<filter id="${fid}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">` +
        `<feTurbulence type="fractalNoise" baseFrequency="0.06 1.4" numOctaves="2" seed="7" result="t"/>` +
        `<feColorMatrix in="t" type="saturate" values="0" result="g"/>` +
        `<feComponentTransfer in="g" result="th"><feFuncR type="linear" slope="0.5" intercept="0.62"/><feFuncG type="linear" slope="0.5" intercept="0.62"/><feFuncB type="linear" slope="0.5" intercept="0.62"/></feComponentTransfer>` +
        `<feBlend in="SourceGraphic" in2="th" mode="multiply" result="m"/>` +
        `<feComposite in="m" in2="SourceAlpha" operator="in" result="c"/>` +
        `<feDropShadow in="c" dx="0.5" dy="0.8" stdDeviation="0.5" flood-color="#000" flood-opacity="0.45"/>` +
        `</filter>`;
      filter = ` filter="url(#${fid})"`;
    } else if (deco.method === 'dtg') {
      // ink printed into the cotton: a touch softer
      filter = ' opacity="0.9"';
    }
    return `<g class="user-art" data-side="${side}">${defs ? `<defs>${defs}</defs>` : ''}` +
      `<image href="${a.href}" x="${b.x.toFixed(2)}" y="${b.y.toFixed(2)}" width="${b.w.toFixed(2)}" height="${b.h.toFixed(2)}" preserveAspectRatio="none"${filter}/>` +
      `</g>`;
  }

  /** A square of fabric with a print sample on it (prints section). */
  function fabric(method, color) {
    const id = 'f' + (++uid);
    let s = `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Fabric sample">`;
    s += `<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse">` +
      `<path d="M0 3h6M3 0v6" stroke="rgba(0,0,0,0.05)" stroke-width="1"/></pattern>` +
      `<clipPath id="${id}c"><rect width="300" height="300"/></clipPath></defs>`;
    s += `<rect width="300" height="300" fill="${color}"/>`;
    if (method) {
      s += art(method, { x: 60, y: 60, w: 180, h: 180 }, color);
    }
    s += `<rect width="300" height="300" fill="url(#${id})"/>`;
    s += `</svg>`;
    return s;
  }

  /** Shirt with measuring arrows (price list section). */
  function measured(color, shape) {
    const ink = '#1E1E1E';
    let s = draw({ shape: shape || 'tee', color: color, side: 'front' }).replace('</svg>', '');
    s = s.replace('viewBox="0 0 400 420"', 'viewBox="0 0 440 440"');
    s += `<g stroke="${ink}" stroke-width="3" fill="${ink}">` +
      `<line x1="104" y1="190" x2="296" y2="190"/>` +
      `<path d="M104 190 l12 -7 v14 z M296 190 l-12 -7 v14 z" stroke="none"/>` +
      `<line x1="414" y1="40" x2="414" y2="404"/>` +
      `<path d="M414 40 l-7 12 h14 z M414 404 l-7 -12 h14 z" stroke="none"/>` +
      `<line x1="272" y1="40" x2="406" y2="40" stroke-dasharray="4 4" stroke-width="1.5"/>` +
      `<line x1="302" y1="404" x2="406" y2="404" stroke-dasharray="4 4" stroke-width="1.5"/>` +
      `</g></svg>`;
    return s;
  }

  /** Numbered tags on each print (mockups for the factory): "1", "2"… */
  function labels(svg, list) {
    let t = '';
    (list || []).forEach((d, i) => {
      let z = zoneOf(d);
      if (!z) return;
      // tag the picture itself when it sits inside a bigger print zone
      if (d.art && d.place !== 'custom') z = artBox(z, d.art);
      const x = Math.max(9, z.x - 4), y = Math.max(9, z.y - 4);
      t += `<g pointer-events="none"><circle cx="${x}" cy="${y}" r="8" fill="#D8022A" stroke="#fff" stroke-width="1.5"/>` +
        `<text x="${x}" y="${y + 3.6}" text-anchor="middle" font-family="Poppins, Arial, sans-serif" font-weight="700" font-size="10" fill="#fff">${i + 1}</text></g>`;
    });
    return svg.replace(/<\/svg>$/, t + '</svg>');
  }

  return { draw, labels, fabric, measured, isLight, inkFor, artBox, spotBox, clampSpot, onShirt, zones: ZONES };
})();
