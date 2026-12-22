/**
 * ============================================================================
 * JOLLY WEBSITE - MAIN JAVASCRIPT
 * ============================================================================
 * Reads everything from content.js and builds the page:
 *   1. The order builder (turning table, shirt, order slip). An order can
 *      hold several items; the slip groups them by their prints.
 *   2. The price list and measuring figure
 *   3. The line-up of shirts and colours
 *   4. The prints & embroidery samples
 *   5. Why Jolly, contact, footer
 * You should not need to edit this file to change words or prices.
 * ============================================================================
 */

(function () {
  const C = SITE_CONTENT;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const peso = n => (n == null ? 'To quote' : '₱' + Math.round(n).toLocaleString('en-PH'));
  const pcs = n => Number(n).toLocaleString('en-PH');
  const isSet = v => typeof v === 'string' && v.trim() !== '' && !/\[.*\]/.test(v);
  const esc = v => String(v).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------------------
  // Data helpers
  // ---------------------------------------------------------------------------
  const products = C.products;
  const methods = C.customServices.methods;
  const places = C.customServices.placements;

  // Every colour by name: the Jolly colours plus the extra ones some items
  // come in (caps and totes: content.js extraColors)
  const ALL_COLORS = C.colors.concat(C.extraColors || []);
  const findColor = name => ALL_COLORS.find(c => c.name === name) || null;
  // What customers read: the everyday name first, our Jolly name in brackets,
  // e.g. "Cream (Turtle Dove)". c.name stays the internal key.
  const cname = c => (c && c.plain ? `${c.plain} (${c.name})` : (c ? c.name : ''));
  // Same, for HTML: the Jolly name in brackets is smaller and lighter.
  // Line-up swatch label, same as the colour tiles: everyday name, Jolly name
  // small underneath (White and Black repeat theirs).
  const swatchHTML = c => (c ? `${esc(c.plain || c.name)}<small class="jname-under">${esc(c.name)}</small>` : '');
  const cnameHTML = c => (c && c.plain ? `${esc(c.plain)} <small class="jname">(${esc(c.name)})</small>` : esc(c ? c.name : ''));
  function colorsFor(p) {
    if (!p || !p.colors || !p.colors.length) return C.colors;
    return p.colors.map(findColor).filter(Boolean);
  }
  // The sides of an item: front and back, plus the left side ("side") and
  // the right side ("right") for items that list "side" in content.js "views"
  // (sleeves on shirts, side panels on caps). The right side view is the
  // left side photo flipped.
  const SIDES = ['front', 'back', 'side', 'right'];
  const SIDE_NAME = { front: 'Front', back: 'Back', side: 'Left side', right: 'Right side' };
  const SIDE_WORD = { front: 'front', back: 'back', side: 'left side', right: 'right side' };
  const isSideView = s => s === 'side' || s === 'right';
  // the option Shirt.draw reads each side's prints from ("side" is also the view's name)
  const PRINTS_KEY = { front: 'front', back: 'back', side: 'sidePrints', right: 'rightPrints' };
  const viewsOf = p => {
    const v = (p && p.views) || ['front', 'back'];
    return v.includes('side') && !v.includes('right') ? v.concat(['right']) : v;
  };
  const hasView = (p, side) => viewsOf(p).includes(side);
  const isWhite = c => c && c.name.toLowerCase() === 'white';
  // How to draw a shirt: the real photo for this colour when the product has
  // photos (content.js "photos"), otherwise the drawing in that colour
  const slug = name => name.toLowerCase().trim().replace(/\s+/g, '-');
  function look(p, color, side) {
    const o = { shape: p.shape, color: color.hex, side: side || 'front' };
    if (p.photos) {
      // the right side uses the left side photo, flipped
      const pic = o.side === 'right' ? 'side' : o.side;
      o.photo = `${p.photos}/${pic}_${slug(color.name)}.webp`;
      o.shade = `${p.photos}/shade_${pic}.webp`;
      o.mirror = o.side === 'right';
    }
    return o;
  }
  // A price of null in content.js = not set yet: the item is quoted
  const unitPrice = (size, color) => (isWhite(color) ? size.white : size.colored);
  const hasPrice = p => p.sizes.every(s => s.white != null && s.colored != null);
  const lowest = p => (hasPrice(p) ? Math.min.apply(null, p.sizes.map(s => s.white)) : null);

  // A side holds a LIST of prints (empty list = plain). Each print is
  //   { key: 'dtf:chest', method, place, art?, spot? }
  // place is a preset zone from content.js, or CUSTOM: a spot the customer
  // drags anywhere on the shirt (spot = { cx, cy, w } in shirt units).
  const PLAIN = { key: 'plain' };
  const CUSTOM = { id: 'custom', name: 'Your own spot' };
  const MAX_PRINTS = 4;   // most prints allowed on one side
  // The options for one side of one item: its print spots (content.js
  // "placements", or the shirt spots) times its methods ("methods", or all)
  const placesFor = (prod, side) => ((prod.placements && prod.placements[side]) || places[side] || []);
  const methodsFor = prod => (prod.methods ? methods.filter(m => prod.methods.includes(m.id)) : methods);
  const OPTIONS = {};
  function optionsFor(side, prod) {
    const p = prod || draftProduct();
    const k = p.id + ':' + side;
    if (!OPTIONS[k]) {
      const list = [PLAIN];
      placesFor(p, side).concat([CUSTOM]).forEach(pl => methodsFor(p).forEach(m => {
        list.push({ key: m.id + ':' + pl.id, method: m, place: pl });
      }));
      OPTIONS[k] = list;
    }
    return OPTIONS[k];
  }
  const isCustom = d => d && d.place && d.place.id === 'custom';

  // Where a new custom spot starts: free places on the shirt, in order
  const SPOT_STARTS = [
    { cx: 200, cy: 300 }, { cx: 150, cy: 150 }, { cx: 250, cy: 150 },
    { cx: 200, cy: 240 }, { cx: 70, cy: 120 }, { cx: 330, cy: 120 },
  ];
  // On a cap, a tote or a side view the spots start on the item's own print
  // area (its first preset spot) instead
  function freeSpot(list, side, prod) {
    const p = prod || draftProduct();
    const z = Shirt.zones[(placesFor(p, side || 'front')[0] || {}).id];
    const own = z && (isSideView(side) || !['tee', 'oversized', 'polo'].includes(p.shape));
    const starts = own
      ? [0, -1, 1].map(k => ({ cx: z.x + z.w / 2 + k * z.w / 3, cy: z.y + z.h / 2 }))
      : SPOT_STARTS;
    const taken = (list || []).filter(isCustom).map(d => d.spot);
    const at = starts.find(q => taken.every(t => Math.hypot(t.cx - q.cx, t.cy - q.cy) > 25)) || starts[0];
    return { cx: at.cx, cy: at.cy, w: own ? Math.min(60, z.w * 0.6) : 60 };
  }

  // A print made from an option, keeping the artwork (and spot) of the
  // print it replaces. A preset zone turned custom starts where it was.
  function makePrint(opt, prev, list, side) {
    const p = { key: opt.key, method: opt.method, place: opt.place, art: prev && prev.art ? prev.art : null };
    if (isCustom(opt)) {
      if (prev && prev.spot) p.spot = Object.assign({}, prev.spot);
      else if (prev && Shirt.zones[prev.place.id]) {
        const z = Shirt.zones[prev.place.id];
        p.spot = { cx: z.x + z.w / 2, cy: z.y + z.h / 2, w: Math.min(z.w * 0.8, 110) };
      } else p.spot = freeSpot(list, side);
    }
    return p;
  }

  // ---- Measurements (approximate, on a size M) ------------------------------
  // Shirts, across: the body is 200 units wide on the drawing and 225 on the
  // photos (content.js scale.acrossUnits), for the M width. Down: 376 units
  // (scale.downUnits) from the shoulder top (HPS, the highest point of the
  // shoulder by the collar, where factories measure from) at y 28
  // (scale.hps) to the hem, for the M length. Side views use the "down"
  // size both ways (scale.sideDownUnits when that photo is bigger). Caps and totes give inches per unit (scale.inPerUnit).
  const HPS_Y = 28, CENTRE_X = 200;
  const sizeM = prod => { const p = prod || products[0]; return p.sizes.find(z => z.size === 'M') || p.sizes[0]; };
  function unitsOf(prod, side) {
    const p = prod || products[0];
    const sc = p.scale || {};
    if (sc.inPerUnit) return { across: sc.inPerUnit, down: sc.inPerUnit, top: sc.top == null ? null : sc.top, from: sc.from || '' };
    const down = sizeM(p).length / (sc.downUnits || 376);
    if (isSideView(side)) {
      const sd = sc.sideDownUnits ? sizeM(p).length / sc.sideDownUnits : down;
      return { across: sd, down: sd, top: null, from: '' };
    }
    return { across: sizeM(p).width / (p.photos ? (sc.acrossUnits || 225) : 200), down, top: sc.hps || HPS_Y, from: 'HPS' };
  }
  const perUnit = (prod, side) => unitsOf(prod, side).across;
  const perUnitDown = (prod, side) => unitsOf(prod, side).down;
  const isShirt = prod => ['tee', 'oversized', 'polo', 'vneck'].includes((prod || products[0]).shape);
  // The box the ink fills: a custom spot, the customer's picture inside a
  // preset zone, or the whole preset zone (the most it can be)
  function inkBox(d) {
    if (isCustom(d)) return Shirt.spotBox(d.spot, d.art);
    const z = Shirt.zones[d.place.id];
    return d.art ? Shirt.artBox(z, d.art) : z;
  }
  function measure(d, side, prod) {
    const p = prod || products[0];
    const b = inkBox(d), u = unitsOf(p, side);
    const cx = b.x + b.w / 2;
    const wearerLeft = side === 'back' ? cx < CENTRE_X : cx > CENTRE_X; // front: wearer's left is on the viewer's right
    return {
      w: b.w * u.across, h: b.h * u.across,
      top: u.top == null ? null : Math.max(0, (b.y - u.top) * u.down),
      from: u.from,
      off: Math.abs(cx - CENTRE_X) * u.across,
      side: wearerLeft ? "wearer's left" : "wearer's right",
      sleeve: !isSideView(side) && isShirt(p) && (cx < 100 || cx > 300),
      // e.g. "left sleeve", "right side of the cap"
      onSide: side === 'side' ? (p.sideLabel || 'left sleeve')
        : side === 'right' ? (p.sideLabel || 'left sleeve').replace('left', 'right') : '',
      upTo: !isCustom(d) && !d.art,   // a preset zone with no picture yet: the print area
    };
  }
  const in1 = n => n.toFixed(1);
  const cm1 = n => (n * 2.54).toFixed(1);
  const ratioText = m => (m.w / m.h >= 1 ? `${(m.w / m.h).toFixed(2)} : 1` : `1 : ${(m.h / m.w).toFixed(2)}`);
  // Where it sits, in words: "top 3.5 in below HPS, centred" / "on the wearer's left sleeve"
  function whereText(m) {
    if (m.onSide) return `on the ${m.onSide}`;
    if (m.sleeve) return `on the ${m.side} sleeve`;
    const across = m.off < 0.4 ? 'centred' : `centre ${in1(m.off)} in to the ${m.side}`;
    return m.top == null ? across : `top ${in1(m.top)} in below ${m.from}, ` + across;
  }
  // For the email and mockup legend: size, ratio and position
  function spotText(d, side, prod) {
    const m = measure(d, side, prod);
    return `${isCustom(d) ? 'own spot, ' : ''}${m.upTo ? 'print area up to ' : ''}${in1(m.w)} × ${in1(m.h)} in (${cm1(m.w)} × ${cm1(m.h)} cm), ${whereText(m)}`;
  }
  // Custom text, worded by the method it ends up with (the item or method can
  // change after it was made)
  const textLabel = d => {
    const t = d.art.text, emb = d.method.id === 'embroidery';
    return `${emb ? 'embroidered' : 'printed'} text "${t.text}" in ${t.font}, ${t.thread} ${emb ? 'thread' : 'ink'}`;
  };
  const printText = (d, long, side, prod) =>
    `${d.method.name}, ${isCustom(d) ? (long ? spotText(d, side, prod) : 'own spot') : d.place.name.toLowerCase() + (long ? ', ' + spotText(d, side, prod) : '')}` +
    `${d.art ? (d.art.ready ? (long ? ` (Jolly ready design ${d.art.name})` : ` + ${d.art.ready}`)
      : d.art.text ? (long ? ` (${textLabel(d)})` : ` + "${d.art.text.text}"`)
      : (long ? ` (your design: ${d.art.name})` : ' + your design')) : ''}`;
  // Short form for the slip and stage; the long form names the file and spot
  const decoText = (list, long, side, prod) => (!list || !list.length ? 'Plain'
    : list.map(d => printText(d, long, side, prod)).join(long ? '; ' : ' + '));
  const decoDraw = list => (list || []).map(d => ({ method: d.method.id, place: d.place.id, spot: d.spot || null, art: d.art || null }));
  const sideKey = list => (!list || !list.length ? 'plain' : list.map(d => d.key +
    (d.spot ? `~${d.spot.cx.toFixed(0)},${d.spot.cy.toFixed(0)},${d.spot.w.toFixed(0)}` + (d.spot.h ? `x${d.spot.h.toFixed(0)}` : '') : '') +
    (d.art ? `#${d.art.id}@${d.art.scale.toFixed(2)},${d.art.dx.toFixed(2)},${d.art.dy.toFixed(2)}` : '')).join('+'));
  // Each item keeps its own copy of the prints (artwork position, spots)
  const clonePrints = list => (list ? list.map(d => Object.assign({}, d, {
    art: d.art ? Object.assign({}, d.art) : null,
    spot: d.spot ? Object.assign({}, d.spot) : undefined,
  })) : list);
  const designKey = it => SIDES.map(k => sideKey(it[k])).join('|');
  // "tee" / "tees", "polo" / "polos"
  const shirtNoun = (p, n) => { const w = (p.shortName || p.name).split(' ').pop().toLowerCase(); return n === 1 ? w : w + 's'; };

  // Artwork is drawn from a short blob: link, so redrawing the shirt stays
  // quick; the data copy is kept for the mockup download and for remembering
  // the order.
  function blobUrlFromData(data) {
    try {
      const comma = data.indexOf(',');
      const bin = atob(data.slice(comma + 1));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return URL.createObjectURL(new Blob([bytes], { type: data.slice(5, comma).split(';')[0] }));
    } catch (e) { return data; }
  }

  function tierFor(product, total) {
    return (product.bulkDiscounts || []).find(t => total >= t.min && (t.max == null || total <= t.max)) || null;
  }
  // The bulk discount is counted per shirt style, as on each Drive price list
  function discounts(list) {
    return products.map(p => {
      const its = list.filter(it => it.product === p);
      const n = its.reduce((a, it) => a + piecesOf(it), 0);
      const tier = n ? tierFor(p, n) : null;
      return { product: p, pcs: n, tier, amount: tier ? tier.off * n : 0 };
    }).filter(d => d.pcs > 0);
  }
  const tierText = t => `${pcs(t.min)}${t.max == null ? '+' : '–' + pcs(t.max)} pcs`;

  // ---------------------------------------------------------------------------
  // Builder state: the item being built (draft) and the order so far
  // ---------------------------------------------------------------------------
  const blankDraft = keep => ({
    product: null, color: null,
    front: keep ? clonePrints(keep.front) : null,
    back: keep ? clonePrints(keep.back) : null,
    side: keep ? clonePrints(keep.side) : null,
    right: keep ? clonePrints(keep.right) : null,
    sizes: {},
  });
  let draft = blankDraft();
  const order = [];
  let nextId = 1;
  let stepIndex = 0;
  let view = 'front';   // which side the stage shows: front, back, side (left) or right
  let notice = '';
  let editingId = null;   // the order item being changed, if any
  // Which print on each side is being changed (front and back lists)
  const active = { front: 0, back: 0, side: 0, right: 0 };
  const resetActive = () => { SIDES.forEach(k => { active[k] = 0; }); };
  const activeIndex = side => Math.max(0, Math.min(active[side], (draft[side] || []).length - 1));
  const activePrint = side => (draft[side] && draft[side].length ? draft[side][activeIndex(side)] : null);

  const draftProduct = () => draft.product || products[0];
  const draftColor = () => draft.color || colorsFor(draftProduct())[0];
  // The colour a print sits on: the item's colour, or its own body colour
  // when the colour picked is only the trim (the tote: natural canvas)
  const printHex = () => draftProduct().bodyColor || draftColor().hex;
  const piecesOf = it => Object.values(it.sizes).reduce((a, b) => a + (b || 0), 0);
  // (an item with no price yet counts as 0 here and shows "To quote")
  const retailOf = it => it.product.sizes.reduce((sum, s) => sum + (it.sizes[s.size] || 0) * (unitPrice(s, it.color) || 0), 0);
  const priceText = it => (hasPrice(it.product) ? peso(retailOf(it)) : 'To quote');
  const printsOf = it => SIDES.reduce((a, k) => a.concat(it[k] || []), []);
  const draftItem = () => ({
    id: editingId || 'draft', product: draftProduct(), color: draftColor(),
    front: draft.front || [], back: draft.back || [], side: draft.side || [], right: draft.right || [], sizes: draft.sizes,
  });
  // What the totals count: the order, plus the item being built (or the
  // changes to the item being edited) once it has sizes
  function lineItems() {
    const n = piecesOf(draft);
    const list = order.map(it => (it.id === editingId && n ? draftItem() : it));
    if (editingId == null && n) list.push(draftItem());
    return list;
  }
  // Clear a colour the shirt does not come in, and sizes it does not have
  function fitDraftToProduct() {
    const p = draftProduct();
    if (draft.color && !colorsFor(p).includes(draft.color)) draft.color = null;
    Object.keys(draft.sizes).forEach(k => { if (!p.sizes.some(s => s.size === k)) delete draft.sizes[k]; });
    // prints: keep only the sides, spots and methods this item has
    // (a print on a spot it lacks moves to its own spot, keeping the design)
    SIDES.forEach(side => {
      if (!draft[side]) return;
      if (!hasView(p, side)) { draft[side] = null; active[side] = 0; return; }
      draft[side] = draft[side].map(d => {
        const opts = optionsFor(side, p);
        const same = opts.find(o => o.key === d.key);
        if (same) {
          const kept = Object.assign({}, d, { method: same.method, place: same.place });
          if (kept.spot) kept.spot = Shirt.clampSpot(Object.assign({}, kept.spot), p.shape, side);
          return kept;
        }
        const m = methodsFor(p).find(x => x.id === d.method.id) || methodsFor(p)[0];
        const opt = opts.find(o => o.key === m.id + ':custom');
        const np = makePrint(opt, null, [], side);
        np.art = d.art || null;
        return np;
      });
      active[side] = Math.min(active[side], Math.max(0, draft[side].length - 1));
    });
    if (!hasView(p, view)) view = 'front';
  }

  const STEPS = [
    {
      key: 'product',
      label: 'Item',
      question: 'Pick an item',
      hint: 'Tees and polos in 100% cotton, plus plain caps and tote bags. Prices are per piece.',
      items: () => products.map((p, i) => ({
        value: p,
        // the card shows the front prints only where this item has the same spots
        plate: Shirt.draw(Object.assign(look(p, colorsFor(p).includes(draftColor()) ? draftColor() : colorsFor(p)[0]),
          { front: (draft.front || []).every(d => optionsFor('front', p).some(o => o.key === d.key)) ? decoDraw(draft.front) : [] })),
        name: p.shortName || p.name,
        price: lowest(p) == null ? 'Price on request' : 'from ' + peso(lowest(p)),
      })),
    },
    {
      key: 'color',
      label: 'Colour',
      // an item can word this itself (the tote: the colour is its handles and base)
      question: () => draftProduct().colorQuestion || 'Pick a colour',
      hint: () => `${draftProduct().colorHint || 'Coloured shirts cost a little more than white.'} ${C.colorNote || ''}`.trim(),
      items: () => colorsFor(draftProduct()).map(c => ({
        value: c,
        plate: Shirt.draw(Object.assign(look(draftProduct(), c), { front: decoDraw(draft.front) })),
        name: c.plain || c.name,
        price: c.name,   // the Jolly name underneath (White and Black repeat it, so every tile matches)
      })),
    },
    {
      key: 'front',
      label: 'Front',
      question: 'What goes on the front?',
      hint: 'DTF, DTG or embroidery: on a preset spot, or your own spot that you drag anywhere. You can add more than one print.',
      items: () => sideItems('front'),
    },
    {
      key: 'back',
      label: 'Back',
      question: 'And on the back?',
      hint: 'Mix it up: the back can use different methods from the front, and more than one print.',
      items: () => sideItems('back'),
    },
    {
      key: 'side',
      label: 'Left',
      question: 'Anything on the left side?',
      hint: 'A small print or embroidery on the left sleeve (or the left side of the cap). Drag your own spot anywhere on this side.',
      items: () => sideItems('side'),
    },
    {
      key: 'right',
      label: 'Right',
      question: 'And on the right side?',
      hint: 'Same idea on the right sleeve (or the right side of the cap). Leave it plain if you only want one side.',
      items: () => sideItems('right'),
    },
    {
      key: 'sizes',
      label: 'Sizes',
      question: 'How many of each size?',
      hint: 'Prices are per piece. Bulk discounts start at 6 pieces of the same shirt.',
      sheet: true,
    },
  ];

  // The option cards for the Front / Back step. Each card shows the side
  // with the print being changed swapped for that option.
  function sideItems(side) {
    const list = draft[side] || [];
    const i = activeIndex(side);
    const label = SIDE_WORD[side];
    return optionsFor(side).map(d => {
      const preview = d.key === 'plain' ? [] : list.slice();
      if (d.key !== 'plain') preview[list.length ? i : 0] = makePrint(d, list[i], list, side);
      return {
        value: d,
        plate: Shirt.draw(Object.assign(look(draftProduct(), draftColor(), side), { [PRINTS_KEY[side]]: decoDraw(preview) })),
        group: d.key === 'plain' ? 'No print' : isCustom(d) ? 'Your own spot (drag it anywhere)' : d.place.name,
        name: d.key === 'plain' ? (list.length > 1 ? `Plain ${label} (removes all)` : `Plain ${label}`) : d.method.name,
        price: '',
      };
    });
  }

  function isChosen(key) {
    if (key === 'sizes') return piecesOf(draft) > 0;
    return draft[key] != null;
  }
  // Is this option the one picked? (Front / Back: the print being changed)
  function isSelected(key, value) {
    if (SIDES.includes(key)) {
      const list = draft[key];
      if (!list) return false;
      if (value.key === 'plain') return list.length === 0;
      const p = activePrint(key);
      return !!p && p.key === value.key;
    }
    return draft[key] != null && draft[key] === value;
  }

  // ---------------------------------------------------------------------------
  // Elements
  // ---------------------------------------------------------------------------
  const el = {
    options: $('#options'),
    prints: $('#print-list'),
    sizeSheet: $('#size-sheet'),
    steps: $('#steps'),
    question: $('#step-question'),
    hint: $('#step-hint'),
    back: $('#step-back'),
    next: $('#step-next'),
    drop: $('#shirt-drop'),
    flipper: $('#flipper'),
    faceFront: $('#face-front'),
    faceBack: $('#face-back'),
    faceSide: $('#face-side'),
    faceRight: $('#face-right'),
    showFront: $('#show-front'),
    showBack: $('#show-back'),
    showSide: $('#show-side'),
    showRight: $('#show-right'),
    stamp: $('#stamp'),
    stageNote: $('#stage-note'),
    draftBox: $('#slip-draft'),
    items: $('#slip-items'),
    sumPcs: $('#sum-pcs'),
    sumRetail: $('#sum-retail'),
    sumDisc: $('#sum-disc'),
    sumDiscLabel: $('#sum-disc-label'),
    sumPrint: $('#sum-print'),
    sumTotal: $('#sum-total'),
    sumDown: $('#sum-down'),
    sumDownLabel: $('#sum-down-label'),
    fine: $('#slip-fine'),
    send: $('#send-order'),
    clear: $('#clear-order'),
    nudge: $('#slip-nudge'),
    ghost: $('#ghost'),
  };

  // ---------------------------------------------------------------------------
  // Remember the order in this browser, so a refresh does not lose it
  // ---------------------------------------------------------------------------
  const STORE = 'jolly-order-v1';
  let saveTimer = 0;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); }
  // Leaving or reloading the page right after a change: save it straight away
  window.addEventListener('pagehide', () => { if (saveTimer) { clearTimeout(saveTimer); saveNow(); } });
  function saveNow() {
    const arts = {};
    const deco = list => {
      if (!list) return null;
      return list.map(d => {
        if (d.art) arts[d.art.id] = d.art.ready
          ? { name: d.art.name, ready: d.art.ready, src: d.art.src, w: d.art.w, h: d.art.h }
          : { name: d.art.name, data: d.art.data, w: d.art.w, h: d.art.h, text: d.art.text || null };
        return { key: d.key, spot: d.spot || null, art: d.art ? { id: d.art.id, scale: d.art.scale, dx: d.art.dx, dy: d.art.dy } : null };
      });
    };
    const ser = x => ({ id: x.id, product: x.product ? x.product.id : null, color: x.color ? x.color.name : null, front: deco(x.front), back: deco(x.back), side: deco(x.side), right: deco(x.right), sizes: x.sizes });
    const state = { order: order.map(ser), draft: ser(draft), editingId, nextId };
    try {
      localStorage.setItem(STORE, JSON.stringify(Object.assign({ arts }, state)));
    } catch (e) {
      // Too big with the pictures in it: remember the order without them
      try { localStorage.setItem(STORE, JSON.stringify(Object.assign({ arts: {} }, state))); } catch (e2) { /* storage is off */ }
    }
  }
  function restore() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return false; }
    if (!s || !Array.isArray(s.order)) return false;
    const hrefs = {};
    const art = a => {
      const src = a && s.arts && s.arts[a.id];
      if (src && src.ready && src.src) {
        // a ready design: the picture comes from the site again
        artId = Math.max(artId, a.id + 1);
        const r = { id: a.id, name: src.name, ready: src.ready, src: src.src, href: src.src, data: null, w: src.w, h: src.h, scale: a.scale, dx: a.dx, dy: a.dy };
        dataUrl(src.src).then(d => { r.data = d; }).catch(() => {});
        return r;
      }
      if (!src || !src.data) return null;
      if (!hrefs[a.id]) hrefs[a.id] = blobUrlFromData(src.data);
      artId = Math.max(artId, a.id + 1);
      return { id: a.id, name: src.name, text: src.text || null, data: src.data, href: hrefs[a.id], w: src.w, h: src.h, scale: a.scale, dx: a.dx, dy: a.dy };
    };
    // A side was saved as a list of prints (older saves: one print or plain)
    const deco = (saved, side, product) => {
      if (!saved || !product) return null;
      const list = Array.isArray(saved) ? saved : saved.key === 'plain' ? [] : [saved];
      return list.map(d => {
        const opt = optionsFor(side, product).find(o => o.key === d.key);
        if (!opt || opt.key === 'plain') return null;
        const p = { key: opt.key, method: opt.method, place: opt.place, art: d.art ? art(d.art) : null };
        if (isCustom(opt)) p.spot = Shirt.clampSpot(d.spot && isFinite(d.spot.cx) ? Object.assign({ cx: +d.spot.cx, cy: +d.spot.cy, w: +d.spot.w || 60 }, +d.spot.h > 0 ? { h: +d.spot.h } : {}) : freeSpot([], side, product), product.shape, side);
        return p;
      }).filter(Boolean).slice(0, MAX_PRINTS);
    };
    const item = x => {
      const product = products.find(p => p.id === x.product) || null;
      const color = findColor(x.color);
      const sizes = {};
      Object.keys(x.sizes || {}).forEach(k => {
        const q = Math.floor(Number(x.sizes[k]));
        if (q > 0 && (!product || product.sizes.some(z => z.size === k))) sizes[k] = q;
      });
      // (a draft saved before an item was picked keeps its prints as tee prints)
      const pp = product || products[0];
      return { id: x.id, product, color, front: deco(x.front, 'front', pp), back: deco(x.back, 'back', pp), side: hasView(pp, 'side') ? deco(x.side, 'side', pp) : null, right: hasView(pp, 'right') ? deco(x.right, 'right', pp) : null, sizes };
    };
    // Skip anything the price list no longer has
    s.order.map(item)
      .filter(it => it.product && it.color && colorsFor(it.product).includes(it.color) && piecesOf(it) > 0)
      .forEach(it => { it.front = it.front || []; it.back = it.back || []; it.side = it.side || []; it.right = it.right || []; order.push(it); });
    nextId = Math.max(Number(s.nextId) || 1, ...order.map(o => o.id + 1), 1);
    if (s.draft) { draft = Object.assign(blankDraft(), item(s.draft)); delete draft.id; }
    editingId = order.some(o => o.id === s.editingId) ? s.editingId : null;
    fitDraftToProduct();
    return order.length > 0 || piecesOf(draft) > 0;
  }

  // ---------------------------------------------------------------------------
  // The choices for the current step: every option in view at once
  // ---------------------------------------------------------------------------
  let items = [];

  function isMobile() { return window.matchMedia('(max-width: 900px)').matches; }

  function renderOptions() {
    const step = STEPS[stepIndex];
    el.options.hidden = !!step.sheet;
    el.sizeSheet.hidden = !step.sheet;
    if (step.sheet) { items = []; el.options.innerHTML = ''; el.prints.hidden = true; renderSizeSheet(); return; }
    items = step.items();
    renderPrintList();
    el.options.className = 'options options-' + step.key;
    el.options.innerHTML = '';
    let group = null;
    items.forEach((it, i) => {
      if (it.group && it.group !== group) {
        group = it.group;
        const h = document.createElement('p');
        h.className = 'opt-group';
        h.textContent = group;
        el.options.appendChild(h);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.setAttribute('role', 'option');
      b.style.setProperty('--i', i);
      b.setAttribute('aria-selected', isSelected(step.key, it.value) ? 'true' : 'false');
      b.innerHTML =
        `<span class="opt-pic">${it.plate}</span>` +
        `<span class="opt-text"><span class="opt-name">${esc(it.name)}</span>` +
        `${it.price ? `<span class="opt-sub">${esc(it.price)}</span>` : ''}</span>`;
      b.addEventListener('click', () => onOptClick(it));
      b.addEventListener('pointerdown', e => onOptPointerDown(e, b, it));
      el.options.appendChild(b);
    });
  }

  // ---------------------------------------------------------------------------
  // The prints on this side (Front / Back steps): pick which one to change,
  // remove one, or add another (up to MAX_PRINTS per side)
  // ---------------------------------------------------------------------------
  function renderPrintList() {
    const side = STEPS[stepIndex].key;
    const box = el.prints;
    if (!SIDES.includes(side)) { box.hidden = true; box.innerHTML = ''; return; }
    const list = draft[side] || [];
    const i = activeIndex(side);
    box.hidden = list.length === 0;
    if (!list.length) { box.innerHTML = ''; return; }
    const prod = draftProduct();
    box.innerHTML =
      `<p class="prints-label">${list.length === 1 ? 'Print on the ' + side : list.length + ' prints on the ' + side}</p>` +
      `<ol class="print-chips">` + list.map((d, n) =>
        `<li class="${n === i ? 'on' : ''}"><button type="button" class="chip" data-pick="${n}" aria-pressed="${n === i}">` +
        `<span class="chip-n">${n + 1}</span>${esc(printText(d, false, side, prod))}</button>` +
        `<button type="button" class="chip-x" data-drop="${n}" aria-label="Remove print ${n + 1}">×</button></li>`
      ).join('') + `</ol>` +
      (list.length < MAX_PRINTS ? `<button type="button" class="add-print" data-add>+ Add another print</button>` : '') +
      `<p class="prints-hint">${list.length > 1 ? `Changing print ${i + 1}: pick its method and spot below.` : 'Pick a method and spot below.'}` +
      `${isCustom(list[i]) ? ' Drag the dashed box on the shirt to move it.' : ''}</p>`;
    box.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => pickPrint(side, Number(b.dataset.pick))));
    box.querySelectorAll('[data-drop]').forEach(b => b.addEventListener('click', () => dropPrint(side, Number(b.dataset.drop))));
    const add = box.querySelector('[data-add]');
    if (add) add.addEventListener('click', () => addPrint(side));
  }

  function afterPrintChange(side, pop) {
    view = side;
    renderShirt(pop);
    renderSlip(side);
    renderStepCard();
    if (STEPS[stepIndex].key === side) renderOptions();
  }
  function pickPrint(side, n) {
    active[side] = n;
    afterPrintChange(side, false);
  }
  function dropPrint(side, n) {
    const list = (draft[side] || []).slice();
    list.splice(n, 1);
    draft[side] = list;
    if (active[side] >= n && active[side] > 0) active[side]--;
    afterPrintChange(side, true);
  }
  // A new print starts as the same method in a free custom spot
  function addPrint(side) {
    const list = (draft[side] || []).slice();
    if (list.length >= MAX_PRINTS) return;
    const cur = activePrint(side);
    const opt = optionsFor(side).find(o => o.key === (cur ? cur.method.id : 'dtf') + ':custom') || optionsFor(side).find(isCustom);
    list.push(makePrint(opt, null, list, side));
    draft[side] = list;
    active[side] = list.length - 1;
    notice = '';
    afterPrintChange(side, true);
  }

  // ---------------------------------------------------------------------------
  // The size sheet (last step): a quantity for every size
  // ---------------------------------------------------------------------------
  function renderSizeSheet() {
    const p = draftProduct();
    const color = draftColor();
    el.sizeSheet.innerHTML =
      `<div class="ss-head"><span>${esc(p.shortName || p.name)} · ${cnameHTML(color)}</span><span>${!hasPrice(p) ? 'Price' : isWhite(color) ? 'White price' : 'Coloured price'}</span></div>` +
      `<ul class="ss-rows">` +
      p.sizes.map(s => {
        const q = draft.sizes[s.size] || 0;
        return `<li class="ss-row${q ? ' has' : ''}" data-size="${esc(s.size)}">` +
          `<span class="ss-size">${esc(s.size)}</span>` +
          `<span class="ss-dim">${s.width ? `${s.width}×${s.length} in` : esc(s.note || "")}</span>` +
          `<span class="ss-price">${peso(unitPrice(s, color))}</span>` +
          `<span class="ss-step">` +
          `<button type="button" class="ss-btn" data-d="-1" aria-label="One fewer ${esc(s.size)}">−</button>` +
          `<input type="number" inputmode="numeric" min="0" step="1" value="${q || ''}" placeholder="0" aria-label="How many in size ${esc(s.size)}">` +
          `<button type="button" class="ss-btn" data-d="1" aria-label="One more ${esc(s.size)}">+</button>` +
          `</span></li>`;
      }).join('') +
      `</ul><p class="ss-foot" id="ss-foot"></p>`;

    el.sizeSheet.querySelectorAll('.ss-row').forEach(row => {
      const size = row.dataset.size;
      const input = row.querySelector('input');
      const set = v => {
        const n = Math.max(0, Math.min(999999, Math.floor(Number(v) || 0)));
        if (n) draft.sizes[size] = n; else delete draft.sizes[size];
        input.value = n || '';
        row.classList.toggle('has', n > 0);
        afterSizes();
      };
      input.addEventListener('input', () => set(input.value));
      row.querySelectorAll('.ss-btn').forEach(b => b.addEventListener('click', () => {
        const step = Number(b.dataset.d) * ((draft.sizes[size] || 0) >= 10 && b.dataset.d === '1' ? 5 : 1);
        set((draft.sizes[size] || 0) + step);
      }));
    });
    afterSizes();
  }

  function afterSizes() {
    const n = piecesOf(draft);
    const foot = $('#ss-foot');
    const it = Object.assign({}, draft, { product: draftProduct(), color: draftColor() });
    if (foot) foot.textContent = n ? `${pcs(n)} pcs in this item · ${hasPrice(it.product) ? peso(retailOf(it)) + ' before discount' : 'price on request, we quote it with the order'}` : 'Type a number or use + and −.';
    renderShirt(false);
    renderSlip();
    renderStepCard();
  }

  // ---------------------------------------------------------------------------
  // The step tabs, the question and Back / Next
  // ---------------------------------------------------------------------------
  function stepValue(key) {
    if (key === 'product') return draft.product ? (draft.product.shortName || draft.product.name) : '';
    if (key === 'color') return draft.color ? (draft.color.plain || draft.color.name) : '';
    if (SIDES.includes(key)) {
      const list = draft[key];
      if (!list) return '';
      if (!list.length) return 'Plain';
      return list.length === 1 ? list[0].method.name : list.length + ' prints';
    }
    const n = piecesOf(draft);
    return n ? pcs(n) + ' pcs' : '';
  }

  // Steps the item does not have (a tote has no side) are skipped
  const stepShown = i => { const k = STEPS[i].key; return !SIDES.includes(k) || hasView(draftProduct(), k); };
  function stepFrom(i, dir) {
    let j = i + dir;
    while (j >= 0 && j < STEPS.length && !stepShown(j)) j += dir;
    return j;
  }

  function renderStepCard() {
    const step = STEPS[stepIndex];
    const showNotice = notice && stepIndex === 0;
    // (a question or hint can be a function: it can depend on the item)
    const val = v => (typeof v === 'function' ? v() : v);
    el.question.textContent = val(step.question);
    el.hint.textContent = showNotice ? notice : val(step.hint);
    el.hint.classList.toggle('notice', !!showNotice);
    el.steps.innerHTML = STEPS.map((s, i) => {
      const v = stepValue(s.key);
      if (!stepShown(i)) return '';
      return `<li class="${i === stepIndex ? 'now' : ''}${isChosen(s.key) ? ' done' : ''}">` +
        `<button type="button" data-i="${i}"${i === stepIndex ? ' aria-current="step"' : ''}>` +
        `<span class="st-label">${s.label}</span><span class="st-val">${v ? esc(v) : '—'}</span></button></li>`;
    }).join('');
    el.steps.querySelectorAll('button').forEach(b => b.addEventListener('click', () => goTo(Number(b.dataset.i))));
    el.back.disabled = stepIndex === 0;
    if (step.sheet) {
      el.next.textContent = editingId ? 'Save changes' : 'Add to order';
      el.next.disabled = piecesOf(draft) === 0;
      el.next.classList.add('btn-red');
      el.next.classList.remove('btn-ink');
    } else {
      el.next.textContent = 'Next: ' + STEPS[stepFrom(stepIndex, 1)].label;
      el.next.disabled = false;
      el.next.classList.add('btn-ink');
      el.next.classList.remove('btn-red');
    }
  }

  function goTo(i, scroll) {
    if (i < 0 || i >= STEPS.length) return;
    if (!stepShown(i)) i = stepFrom(i, i >= stepIndex ? 1 : -1);
    if (i < 0 || i >= STEPS.length) return;
    stepIndex = i;
    if (SIDES.includes(STEPS[i].key)) view = STEPS[i].key;
    if (STEPS[i].key === 'color') view = 'front';
    renderShirt(false);
    renderStepCard();
    renderOptions();
    // On phones the list can be long: bring the new question back into view
    if (scroll && isMobile()) {
      const top = document.querySelector('.picker').getBoundingClientRect().top;
      if (top < 64) document.querySelector('.picker').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  // ---------------------------------------------------------------------------
  // Choosing: tap an option (or, with a mouse, drag it onto the shirt)
  // ---------------------------------------------------------------------------
  let drag = null;
  let suppressClick = false;

  function onOptClick(it) {
    if (suppressClick) { suppressClick = false; return; }
    choose(it.value, stepIndex);
  }

  function onOptPointerDown(e, btn, it) {
    if (e.button !== 0) return;
    if (e.pointerType !== 'mouse') return; // touch and pen: tap only, so the page can scroll
    drag = { btn, it, at: stepIndex, x: e.clientX, y: e.clientY, active: false };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp, { once: true });
  }

  function onPointerMove(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active && Math.hypot(dx, dy) > 8) {
      drag.active = true;
      const pic = drag.btn.querySelector('.opt-pic');
      const r = pic.getBoundingClientRect();
      el.ghost.innerHTML = pic.innerHTML;
      el.ghost.style.width = r.width + 'px';
      el.ghost.style.height = r.height + 'px';
      el.ghost.classList.add('on');
      drag.btn.classList.add('lifted');
      document.body.classList.add('dragging');
    }
    if (drag.active) {
      el.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%) rotate(-4deg)`;
      el.drop.classList.toggle('hot', overDrop(e.clientX, e.clientY));
    }
  }

  function onPointerUp(e) {
    window.removeEventListener('pointermove', onPointerMove);
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.active) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 50);
    document.body.classList.remove('dragging');
    d.btn.classList.remove('lifted');
    el.drop.classList.remove('hot');
    resetGhost();
    if (overDrop(e.clientX, e.clientY)) choose(d.it.value, d.at);
  }

  function overDrop(x, y) {
    const r = el.drop.getBoundingClientRect();
    return x > r.left && x < r.right && y > r.top && y < r.bottom;
  }

  function resetGhost() {
    el.ghost.classList.remove('on');
    el.ghost.style.transform = '';
    el.ghost.innerHTML = '';
  }

  function choose(value, at) {
    if (at != null && at !== stepIndex) return;
    const step = STEPS[stepIndex];
    if (SIDES.includes(step.key)) {
      // Plain clears the side; anything else replaces the print being changed
      const side = step.key;
      if (value.key === 'plain') { draft[side] = []; active[side] = 0; }
      else {
        const list = (draft[side] || []).slice();
        const i = list.length ? activeIndex(side) : 0;
        list[i] = makePrint(value, list[i], list);
        draft[side] = list;
        active[side] = i;
      }
    } else {
      draft[step.key] = value;
    }
    notice = '';

    if (step.key === 'product') fitDraftToProduct();
    if (SIDES.includes(step.key)) view = step.key;

    renderShirt(true);
    renderSlip(step.key);
    renderStepCard();
    // A new shirt changes the colours on offer; otherwise just move the tick
    // (Front / Back: redraw too, the other cards preview the new print)
    if (step.key === 'product' || SIDES.includes(step.key)) renderOptions();
    else el.options.querySelectorAll('.opt').forEach((o, i) => o.setAttribute('aria-selected', isSelected(step.key, items[i].value) ? 'true' : 'false'));
  }

  // ---------------------------------------------------------------------------
  // Adding, editing and removing items
  // ---------------------------------------------------------------------------
  function addToOrder() {
    if (!piecesOf(draft)) return;
    const editing = order.some(it => it.id === editingId) ? editingId : null;
    const item = {
      id: editing || nextId++,
      product: draftProduct(),
      color: draftColor(),
      front: clonePrints(draft.front || []),
      back: clonePrints(draft.back || []),
      side: clonePrints(draft.side || []),
      right: clonePrints(draft.right || []),
      sizes: Object.assign({}, draft.sizes),
    };
    // An edited item keeps its place on the slip
    const at = order.findIndex(it => it.id === editing);
    if (at > -1) order[at] = item; else order.push(item);
    editingId = null;
    // The next item keeps the same prints, so a second shirt style is quick
    draft = blankDraft(item);
    resetActive();
    notice = (editing ? 'Saved your changes.' : 'Added.') +
      ` The next item keeps the same prints (front: ${decoText(item.front)}; back: ${decoText(item.back)}${item.side.length ? '; left side: ' + decoText(item.side) : ''}${item.right.length ? '; right side: ' + decoText(item.right) : ''}). Change them at the Front, Back, Left and Right steps.`;
    view = 'front';
    stepIndex = 0;
    renderShirt(true);
    renderSlip();
    renderStepCard();
    renderOptions();
    pulseSend();
  }

  // The item stays on the order while it is being changed; "Save changes"
  // replaces it and "Cancel" leaves it as it was.
  function editItem(id) {
    const it = order.find(x => x.id === id);
    if (!it) return;
    // Do not lose an item that was being built: it goes on the order first
    if (editingId == null && piecesOf(draft)) addToOrder();
    editingId = id;
    draft = { product: it.product, color: it.color, front: clonePrints(it.front), back: clonePrints(it.back), side: clonePrints(it.side || []), right: clonePrints(it.right || []), sizes: Object.assign({}, it.sizes) };
    resetActive();
    notice = '';
    view = 'front';
    renderShirt(true);
    renderSlip();
    goTo(STEPS.findIndex(s => s.key === 'sizes'));
    document.getElementById('build').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function startFresh() {
    editingId = null;
    draft = blankDraft();
    resetActive();
    notice = '';
    view = 'front';
    renderShirt(true);
    renderSlip();
    goTo(0);
  }

  function removeItem(id) {
    const i = order.findIndex(it => it.id === id);
    if (i > -1) order.splice(i, 1);
    if (id === editingId) { startFresh(); return; }
    renderSlip();
  }

  function clearOrder() {
    if (!window.confirm('Clear every item from the order slip?')) return;
    order.length = 0;
    startFresh();
  }

  function pulseSend() {
    el.send.classList.remove('ready');
    void el.send.offsetWidth;
    el.send.classList.add('ready');
  }

  // ---------------------------------------------------------------------------
  // The shirt in the middle
  // ---------------------------------------------------------------------------
  // Just the two shirt faces (quick: used while resizing a print)
  function drawFaces() {
    const p = draftProduct();
    const opts = { front: decoDraw(draft.front), back: decoDraw(draft.back), sidePrints: decoDraw(draft.side), rightPrints: decoDraw(draft.right), handles: true };
    // the size tag on the custom spot being changed, e.g. "5.6 × 4.5 in"
    const tag = side => (_, i) => { const d = (draft[side] || [])[i]; if (!d) return ''; const m = measure(d, side, p); return `${in1(m.w)} × ${in1(m.h)} in`; };
    el.faceFront.innerHTML = Shirt.draw(Object.assign(look(p, draftColor(), 'front'), { active: activeIndex('front'), sizeText: tag('front') }, opts));
    el.faceBack.innerHTML = Shirt.draw(Object.assign(look(p, draftColor(), 'back'), { active: activeIndex('back'), sizeText: tag('back') }, opts));
    // the side views only for items that have them (with photos)
    [['side', el.faceSide], ['right', el.faceRight]].forEach(([s, face]) => {
      face.innerHTML = hasView(p, s) && p.photos
        ? Shirt.draw(Object.assign(look(p, draftColor(), s), { active: activeIndex(s), sizeText: tag(s) }, opts)) : '';
    });
  }

  function renderShirt(pop) {
    const p = draftProduct();
    const color = draftColor().hex;
    drawFaces();

    // A calm backdrop: a pale Jolly-blue tint behind light shirts, warm cream behind dark ones
    const stageColor = Shirt.isLight(color) ? '#E6EBF8' : '#F6ECDF';
    el.drop.parentElement.style.setProperty('--stage', stageColor);

    // Front and back flip like a card; the side view fades in on top
    if (!hasView(p, view)) view = 'front';
    el.flipper.classList.toggle('flipped', view === 'back');
    el.flipper.classList.toggle('sided', view === 'side');
    el.flipper.classList.toggle('righted', view === 'right');
    el.showFront.setAttribute('aria-pressed', view === 'front' ? 'true' : 'false');
    el.showBack.setAttribute('aria-pressed', view === 'back' ? 'true' : 'false');
    el.showSide.setAttribute('aria-pressed', view === 'side' ? 'true' : 'false');
    el.showSide.hidden = !hasView(p, 'side');
    el.showRight.setAttribute('aria-pressed', view === 'right' ? 'true' : 'false');
    el.showRight.hidden = !hasView(p, 'right');
    renderArtBar();

    const bits = [p.shortName || p.name];
    if (draft.color) bits.push(cname(draft.color));
    const side = draft[view];
    if (side) bits.push(SIDE_NAME[view] + ': ' + decoText(side, false, view, p));
    el.stageNote.textContent = bits.join(' · ');

    const n = piecesOf(draft);
    if (n) {
      const text = '× ' + pcs(n);
      if (el.stamp.textContent !== text || !el.stamp.classList.contains('on')) {
        el.stamp.textContent = text;
        el.stamp.classList.remove('on');
        void el.stamp.offsetWidth;
        el.stamp.classList.add('on');
      }
    } else {
      el.stamp.classList.remove('on');
      el.stamp.textContent = '';
    }

    if (pop && !reduceMotion) {
      el.drop.classList.remove('pop');
      void el.drop.offsetWidth;
      el.drop.classList.add('pop');
    }
  }

  // ---------------------------------------------------------------------------
  // The order slip: the item being built, then the order grouped by design
  // ---------------------------------------------------------------------------
  function sizeLine(it) {
    return it.product.sizes.filter(s => it.sizes[s.size]).map(s => `${s.size} × ${pcs(it.sizes[s.size])}`).join(', ');
  }

  function groups() {
    const map = new Map();
    order.forEach(it => {
      const k = designKey(it);
      if (!map.has(k)) map.set(k, { front: it.front, back: it.back, side: it.side || [], right: it.right || [], items: [] });
      map.get(k).items.push(it);
    });
    return Array.from(map.values());
  }
  const designName = i => 'Design ' + String.fromCharCode(65 + (i % 26));

  function renderSlip(justSet) {
    // 1. The item being built. Once it has sizes, anything not picked shows
    //    what it will be (the first shirt, White, plain).
    const n = piecesOf(draft);
    const pick = (chosen, text, fallback) => (chosen ? [text, false] : n ? [fallback + ' (default)', true] : [null, false]);
    const rows = [
      ['product', 'Item', ...pick(draft.product, draft.product && (draft.product.shortName || draft.product.name), draftProduct().shortName || draftProduct().name)],
      ['color', 'Colour', ...pick(draft.color, draft.color && cname(draft.color), cname(draftColor()))],
      ['front', 'Front', ...pick(draft.front, draft.front && decoText(draft.front, false, 'front'), 'Plain')],
      ['back', 'Back', ...pick(draft.back, draft.back && decoText(draft.back, false, 'back'), 'Plain')],
      ...['side', 'right'].filter(s => hasView(draftProduct(), s))
        .map(s => [s, SIDE_NAME[s], ...pick(draft[s], draft[s] && decoText(draft[s], false, s), 'Plain')]),
      ['sizes', 'Sizes', n ? sizeLine(Object.assign({}, draft, { product: draftProduct() })) : null, false],
    ];
    el.draftBox.innerHTML =
      (editingId
        ? `<p class="slip-label">Changing an item <button type="button" class="slip-cancel" data-cancel>Cancel</button></p>`
        : `<p class="slip-label">${order.length ? 'Next item' : 'Item 1'} <span>in progress</span></p>`) +
      `<dl class="slip-lines">` +
      rows.map(([k, label, val, dflt]) =>
        `<div class="line${val ? (dflt ? ' default' : ' filled') : ''}${k === justSet ? ' just' : ''}">` +
        `<dt><button type="button" data-step="${k}">${label}</button></dt><dd>${val ? (k === 'color' ? cnameHTML(draft.color || draftColor()) : esc(val)) : '—'}</dd></div>`
      ).join('') + `</dl>`;
    el.draftBox.querySelectorAll('button[data-step]').forEach(b => {
      b.addEventListener('click', () => goTo(STEPS.findIndex(s => s.key === b.dataset.step)));
    });
    const cancel = el.draftBox.querySelector('[data-cancel]');
    if (cancel) cancel.addEventListener('click', startFresh);

    // 2. The order, one section per design (same front and back prints)
    const gs = groups();
    el.items.innerHTML = gs.map((g, gi) =>
      `<section class="design">` +
      `<h3 class="design-head"><span>${designName(gi)}</span><span class="design-deco">Front: ${esc(decoText(g.front, true, 'front', g.items[0].product))}<br>Back: ${esc(decoText(g.back, true, 'back', g.items[0].product))}` +
      ['side', 'right'].filter(s => g[s].length).map(s => `<br>${SIDE_NAME[s]}: ${esc(decoText(g[s], true, s, g.items[0].product))}`).join('') + `</span></h3>` +
      `<ul>` + g.items.map(it =>
        `<li class="oi${it.id === editingId ? ' editing' : ''}">` +
        `<span class="oi-dot" style="--sw:${it.color.hex}" aria-hidden="true"></span>` +
        `<span class="oi-main"><strong>${esc(it.product.shortName || it.product.name)}, ${cnameHTML(it.color)}</strong>` +
        `<span class="oi-sizes">${esc(sizeLine(it))}</span>` +
        `<span class="oi-acts">${it.id === editingId ? '<em>Being changed above</em>' : `<button type="button" data-edit="${it.id}">Edit</button>`}<button type="button" data-remove="${it.id}">Remove</button></span></span>` +
        `<span class="oi-num"><strong>${pcs(piecesOf(it))}</strong> pcs<br>${priceText(it)}</span>` +
        `</li>`
      ).join('') + `</ul></section>`
    ).join('');
    el.items.hidden = gs.length === 0;
    el.items.closest('.slip').classList.toggle('has-items', gs.length > 0);
    el.items.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => editItem(Number(b.dataset.edit))));
    el.items.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => removeItem(Number(b.dataset.remove))));

    // 3. The sums: the order plus the item being built
    const all = lineItems();
    const total = all.reduce((a, it) => a + piecesOf(it), 0);
    const retail = all.reduce((a, it) => a + retailOf(it), 0);
    const ds = discounts(all);
    const disc = ds.reduce((a, d) => a + d.amount, 0);
    const hit = ds.filter(d => d.tier);
    const decorated = all.some(it => printsOf(it).length);
    const quoted = all.filter(it => !hasPrice(it.product));
    const firstMin = Math.min.apply(null, products.map(p => (p.bulkDiscounts && p.bulkDiscounts.length ? p.bulkDiscounts[0].min : Infinity)));
    el.items.closest('.slip').classList.toggle('is-empty', total === 0);
    el.sumPcs.textContent = total ? pcs(total) : '—';
    el.sumRetail.textContent = total ? peso(retail) + (quoted.length ? ' + quote' : '') : '—';
    el.sumDiscLabel.textContent = hit.length === 1
      ? `Bulk discount, ${peso(hit[0].tier.off)} off each ${shirtNoun(hit[0].product, 1)}`
      : hit.length ? 'Bulk discounts' : isFinite(firstMin) ? `Bulk discount (from ${firstMin} of a style)` : 'Bulk discount';
    // A nudge when a bigger discount is close
    el.nudge.textContent = ds.map(d => {
      const tiers = (d.product.bulkDiscounts || []).slice().sort((a, b) => a.min - b.min);
      const next = tiers.find(t => t.min > d.pcs);
      if (!next) return '';
      const need = next.min - d.pcs;
      if (need > Math.max(5, next.min * 0.2)) return '';
      return `Add ${pcs(need)} more ${shirtNoun(d.product, need)} to get ${peso(next.off)} off each` +
        (d.tier ? ` (now ${peso(d.tier.off)}).` : '.');
    }).filter(Boolean).join(' ');
    el.sumDiscLabel.title = hit.map(d => `${d.product.shortName}: ${pcs(d.pcs)} pcs, ${peso(d.tier.off)} off each`).join('; ');
    el.sumDisc.textContent = disc ? '−' + peso(disc) : '—';
    el.sumPrint.textContent = !total ? '—' : decorated ? 'Quoted' : 'None';
    el.sumTotal.textContent = peso(retail - disc) + (quoted.length ? ' + quote' : '');
    el.sumDown.parentElement.hidden = !C.downpayment;
    el.sumDownLabel.textContent = `${C.downpayment}% downpayment`;
    el.sumDown.textContent = total && C.downpayment ? peso((retail - disc) * C.downpayment / 100) : '—';

    const dates = Array.from(new Set(order.concat([{ product: draftProduct() }]).map(it => it.product.effectivityDate).filter(Boolean)));
    let fine = dates.length ? `Prices effective ${dates.join(', ')}. ` : '';
    if (C.paymentTerms) fine += C.paymentTerms + ' ';
    if (decorated || printsOf(draft).length) fine += 'Prints and embroidery are quoted per design. ';
    if (quoted.length) fine += `${Array.from(new Set(quoted.map(it => it.product.shortName || it.product.name))).join(' and ')}: price on request, we quote it with the order. `;
    fine += C.priceNote || '';
    el.fine.textContent = fine.trim();

    // Sending also adds the item being built, so nothing is left behind
    el.send.disabled = order.length === 0 && n === 0;
    el.send.textContent = !n ? 'Send this order'
      : editingId ? 'Save and send this order'
      : order.length ? 'Add this item and send' : 'Add and send this order';
    el.clear.hidden = order.length === 0;
    saveSoon();
  }

  function orderSummary() {
    const out = ['Order from the website builder:', ''];
    groups().forEach((g, gi) => {
      const prod = g.items[0].product;
      out.push(`${designName(gi)}`);
      out.push(`  Front: ${decoText(g.front, true, 'front', prod)}`);
      out.push(`  Back: ${decoText(g.back, true, 'back', prod)}`);
      ['side', 'right'].forEach(s => { if (g[s].length) out.push(`  ${SIDE_NAME[s]}: ${decoText(g[s], true, s, prod)}`); });
      if (printsOf(g).length) out.push(`  Mockup with the placements: ${mockupLink(prod, g.items[0].color, g.front, g.back, g.side, g.right)}`);
      g.items.forEach(it => {
        out.push(`  - ${it.product.name}, ${cname(it.color)}${it.product.colorWord ? ' ' + it.product.colorWord : ''}: ${sizeLine(it)} (${pcs(piecesOf(it))} pcs, ${hasPrice(it.product) ? peso(retailOf(it)) : 'price to quote'})`);
      });
      out.push('');
    });
    const total = order.reduce((a, it) => a + piecesOf(it), 0);
    const retail = order.reduce((a, it) => a + retailOf(it), 0);
    const ds = discounts(order).filter(d => d.tier);
    const disc = ds.reduce((a, d) => a + d.amount, 0);
    // Items with no website price (cap, tote) are quoted, so the peso total
    // only covers the priced items
    const quoted = order.some(it => !hasPrice(it.product));
    const allQuoted = order.every(it => !hasPrice(it.product));
    out.push(`Total: ${pcs(total)} pcs, ${allQuoted ? 'price to quote' : peso(retail) + ' before discount' + (quoted ? ' + quoted items' : '')}`);
    ds.forEach(d => out.push(`Bulk discount, ${d.product.name}: ${peso(d.tier.off)} off each on ${pcs(d.pcs)} pcs (${tierText(d.tier)})`));
    if (disc) out.push(`Estimated total after discount: ${peso(retail - disc)}`);
    const toQuote = Array.from(new Set(order.filter(it => !hasPrice(it.product)).map(it => it.product.name)));
    if (toQuote.length) out.push(`Please quote: ${toQuote.join(', ')} (no price on the website yet).`);
    if (order.some(it => printsOf(it).some(isCustom))) {
      out.push('Own spots are measured on a size M and are approximate. I can send the mockup picture for the exact look.');
    }
    const names = [], ready = [];
    order.forEach(it => printsOf(it).forEach(d => {
      if (!d.art || d.art.text) return;   // custom text is described in full above
      const bucket = d.art.ready ? ready : names;
      if (!bucket.includes(d.art.name)) bucket.push(d.art.name);
    }));
    if (ready.length) out.push(`Ready designs from the Jolly catalogue: ${ready.join(', ')}.`);
    out.push(names.length
      ? `Please quote the prints and embroidery. I will email my artwork: ${names.join(', ')}.`
      : ready.length ? 'Please quote the prints and embroidery.'
      : 'Please quote the prints and embroidery. I will send the artwork.');
    return out.join('\n');
  }

  // ---------------------------------------------------------------------------
  // The customer's own artwork: upload, move, resize, remove, download
  // The picture stays in the browser; nothing is uploaded anywhere.
  // ---------------------------------------------------------------------------
  // A side with no prints gets one first: full front / full back on shirts,
  // otherwise the item's first preset spot (sleeve, cap panel, tote)
  const DEFAULT_PLACE = { front: 'dtf:front', back: 'dtf:back' };
  const defaultOption = side => optionsFor(side).find(o => o.key === DEFAULT_PLACE[side]) || optionsFor(side)[1];
  let artId = 1;
  const visibleSide = () => view;

  function readArtwork(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\/(png|jpeg|webp|svg\+xml|gif)$/.test(file.type)) { reject(new Error('Please use a PNG, JPG, WEBP or SVG file.')); return; }
      if (file.size > 20 * 1024 * 1024) { reject(new Error('That file is over 20 MB. Please use a smaller one.')); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        // Shrink big pictures so the page stays quick, and keep transparency
        let w = img.naturalWidth || 1000, h = img.naturalHeight || 1000;
        const k = Math.min(1, 1400 / Math.max(w, h));
        w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        const data = cv.toDataURL('image/png');
        resolve({ id: artId++, name: file.name, data, href: blobUrlFromData(data), w, h, scale: 0.85, dx: 0, dy: 0 });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That picture could not be opened.')); };
      img.src = url;
    });
  }

  // Put the artwork on the print being changed on this side (a side with
  // no prints gets one first, full front / full back)
  function setArt(side, art) {
    let list = (draft[side] || []).slice();
    if (!list.length) {
      if (!art) return;
      list = [makePrint(defaultOption(side), null, list, side)];
      active[side] = 0;
    }
    const i = Math.max(0, Math.min(active[side], list.length - 1));
    list[i] = Object.assign({}, list[i], { art: art || null });
    draft[side] = list;
    active[side] = i;
    renderShirt(true);
    renderSlip(side);
    renderStepCard();
    if (STEPS[stepIndex].key === side) renderOptions();
  }

  // Live measurements of the print being changed, under the shirt
  function renderMeasure() {
    const out = $('#art-measure');
    if (!out) return;
    const side = visibleSide();
    const d = activePrint(side);
    if (!d) { out.hidden = true; return; }
    const m = measure(d, side, draftProduct());
    const n = (draft[side] || []).length > 1 ? `Print ${activeIndex(side) + 1} · ` : '';
    out.hidden = false;
    out.innerHTML =
      `<span class="am-size">${n}${m.upTo ? 'Print area up to ' : ''}<strong>${in1(m.w)} × ${in1(m.h)} in</strong> (${cm1(m.w)} × ${cm1(m.h)} cm)</span>` +
      `<span>Ratio ${ratioText(m)}</span><span>${esc(whereText(m))}</span>`;
  }

  // The Size slider: a custom spot's width, or the artwork's size in its zone
  const SPOT_UNITS = 1.6;   // slider % × this = spot width in shirt units
  function renderArtBar() {
    const side = visibleSide();
    const d = activePrint(side);
    const art = d && d.art;
    const list = draft[side] || [];
    const n = activeIndex(side) + 1;
    $('#art-up-text').textContent = list.length > 1
      ? (art ? `Replace print ${n}'s design` : `Upload a design for print ${n}`)
      : (art ? `Replace the ${SIDE_WORD[side]} design` : `Upload a ${SIDE_WORD[side]} design`);
    const sized = !!d && (isCustom(d) || !!art);
    $('#art-tools').hidden = !sized;
    $('#art-remove').hidden = !art;
    if (sized) $('#art-size').value = Math.round(isCustom(d) ? d.spot.w / SPOT_UNITS : art.scale * 100);
    // "Lock ratio" only matters for an own spot (corners can then stretch it)
    $('#art-lock-wrap').hidden = !(d && isCustom(d));
    if (d && isCustom(d)) $('#art-lock').checked = !d.spot.h;
    const step = STEPS.find(x => x.key === side).label;
    $('#art-hint').textContent = !d ? 'PNG with a clear background works best. Your file stays on your device.'
      : isCustom(d) ? `Drag the dashed box to put it anywhere${isShirt(draftProduct()) && !isSideView(side) ? ', sleeves included' : ''}. Drag a corner to resize it (untick Lock ratio to stretch it). ${d.method.name}: change the method at the ${step} step.`
      : art ? `Drag it to move it. ${d.method.name}, ${d.place.name.toLowerCase()}: change the method or spot at the ${step} step.`
      : 'PNG with a clear background works best. Your file stays on your device.';
    renderMeasure();
  }

  function initArtwork() {
    const input = $('#art-file');
    const status = $('#art-status');
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      status.textContent = 'Loading your design…';
      try {
        const art = await readArtwork(file);
        setArt(visibleSide(), art);
        status.textContent = '';
      } catch (err) {
        status.textContent = err.message;
      }
    });

    $('#art-size').addEventListener('input', e => {
      const d = activePrint(visibleSide());
      if (!d) return;
      const v = Number(e.target.value);
      if (isCustom(d)) {
        const w = v * SPOT_UNITS;
        if (d.spot.h) d.spot.h *= w / d.spot.w;   // unlocked: keep its current shape
        d.spot.w = w; drawFaces();
      }
      else if (d.art) { d.art.scale = v / 100; moveArtElement(visibleSide()); }
      renderMeasure();
    });
    $('#art-size').addEventListener('change', () => { renderShirt(false); renderSlip(); renderOptions(); });
    $('#art-remove').addEventListener('click', () => setArt(visibleSide(), null));
    $('#ready-btn').addEventListener('click', openReadyCatalogue);
    // Lock ratio on: the spot goes back to the design's own shape and corners
    // keep that shape. Off: corners stretch the width and height separately.
    $('#art-lock').addEventListener('change', e => {
      const d = activePrint(visibleSide());
      if (!d || !isCustom(d)) return;
      if (e.target.checked) delete d.spot.h;
      else d.spot.h = Shirt.spotBox(d.spot, d.art).h;
      afterPrintChange(visibleSide(), false);
    });
    $('#mockup-btn').addEventListener('click', downloadMockup);

    // Tap a print on the shirt to pick it; drag a custom spot anywhere, or
    // drag uploaded artwork around inside its print zone
    let moving = null;
    el.drop.addEventListener('pointerdown', e => {
      const g = e.target.closest && e.target.closest('.print');
      const side = visibleSide();
      if (!g || g.dataset.side !== side) return;
      const i = Number(g.dataset.i);
      const d = (draft[side] || [])[i];
      if (!d) return;
      // A corner handle: resize the spot from that corner. The opposite
      // corner stays put and the picture keeps its shape (ratio).
      const h = e.target.closest('.spot-handle');
      if (h && isCustom(d)) {
        e.preventDefault();
        const svg = g.ownerSVGElement;
        const unit = svg.getBoundingClientRect().width / 400;
        const b = Shirt.spotBox(d.spot, d.art);
        const c = h.dataset.corner;
        const sx = c.includes('e') ? 1 : -1, sy = c.includes('s') ? 1 : -1;
        moving = {
          d, g, i, side, x: e.clientX, y: e.clientY, unit, resize: true, sx, sy,
          w0: b.w, h0: b.h, hPrev: b.h, ratio: b.w / b.h,
          ax: sx > 0 ? b.x : b.x + b.w,   // the anchored (opposite) corner
          ay: sy > 0 ? b.y : b.y + b.h,
        };
        el.drop.setPointerCapture(e.pointerId);
        el.drop.classList.add('moving-art', 'resizing');
        return;
      }
      // Tapping a print makes it the one being changed. The shirt is redrawn
      // when the pointer lets go, so the element being dragged stays put.
      const changed = i !== activeIndex(side);
      active[side] = i;
      if (!isCustom(d) && !d.art) { if (changed) afterPrintChange(side, false); return; }
      e.preventDefault();
      const svg = g.ownerSVGElement;
      const unit = svg.getBoundingClientRect().width / 400; // screen px per shirt unit
      moving = { d, g, i, side, x: e.clientX, y: e.clientY, unit };
      if (isCustom(d)) moving.start = { cx: d.spot.cx, cy: d.spot.cy };
      else { moving.z = Shirt.zones[d.place.id]; moving.dx = d.art.dx; moving.dy = d.art.dy; }
      el.drop.setPointerCapture(e.pointerId);
      el.drop.classList.add('moving-art');
    });
    el.drop.addEventListener('pointermove', e => {
      if (!moving || !moving.d) return;
      const m = moving;
      const ux = (e.clientX - m.x) / m.unit, uy = (e.clientY - m.y) / m.unit;
      if (m.resize) {
        // the new width: whichever way the corner was pulled further
        const minW = 15 * SPOT_UNITS, maxW = 100 * SPOT_UNITS;
        let w, h;
        if (m.d.spot.h) {
          // "Lock ratio" off: width and height follow the corner separately
          w = Math.max(minW, Math.min(maxW, m.w0 + m.sx * ux));
          h = Math.max(12, Math.min(200, m.h0 + m.sy * uy));
          m.d.spot.h = h;
        } else {
          // locked: whichever way the corner was pulled further, same shape
          w = Math.max(minW, Math.min(maxW, Math.max(m.w0 + m.sx * ux, (m.h0 + m.sy * uy) * m.ratio)));
          h = w / m.ratio;
        }
        const cx = m.ax + m.sx * w / 2, cy = m.ay + m.sy * h / 2;
        if (!Shirt.onShirt(cx, cy, draftProduct().shape, m.side)) { if (m.d.spot.h) m.d.spot.h = m.hPrev; return; }   // the middle must stay on the shirt
        m.hPrev = h;
        m.d.spot.w = w; m.d.spot.cx = cx; m.d.spot.cy = cy;
        drawFaces();
        $('#art-size').value = Math.round(w / SPOT_UNITS);
        renderMeasure();
        return;
      }
      if (isCustom(m.d)) {
        // off the shirt: the spot stays where it last was on it
        if (!Shirt.onShirt(m.start.cx + ux, m.start.cy + uy, draftProduct().shape, m.side)) return;
        m.d.spot.cx = m.start.cx + ux;
        m.d.spot.cy = m.start.cy + uy;
        // slide the whole print; the shirt is redrawn when the drag ends
        m.g.setAttribute('transform', `translate(${(m.d.spot.cx - m.start.cx).toFixed(1)} ${(m.d.spot.cy - m.start.cy).toFixed(1)})`);
        renderMeasure();
        return;
      }
      const a = m.d.art;
      a.dx = m.dx + ux / m.z.w;
      a.dy = m.dy + uy / m.z.h;
      // keep the stored offset inside the print area
      const b = Shirt.artBox(m.d.place.id, a);
      a.dx = (b.x + b.w / 2 - (m.z.x + m.z.w / 2)) / m.z.w;
      a.dy = (b.y + b.h / 2 - (m.z.y + m.z.h / 2)) / m.z.h;
      moveArtElement(m.side, m.i);
      renderMeasure();
    });
    const stop = () => {
      if (!moving) return;
      const side = moving.side;
      moving = null;
      el.drop.classList.remove('moving-art', 'resizing');
      afterPrintChange(side, false);
    };
    el.drop.addEventListener('pointerup', stop);
    el.drop.addEventListener('pointercancel', stop);
    // Phones: a finger on a movable print drags it instead of scrolling the page
    el.drop.addEventListener('touchstart', e => {
      const g = e.target.closest && e.target.closest('.print.drag');
      if (g && g.dataset.side === visibleSide()) e.preventDefault();
    }, { passive: false });
  }

  // Move the picture without redrawing the whole shirt (smooth dragging)
  function moveArtElement(side, i) {
    const n = i == null ? activeIndex(side) : i;
    const d = (draft[side] || [])[n];
    const face = { front: el.faceFront, back: el.faceBack, side: el.faceSide, right: el.faceRight }[side];
    const img = face.querySelector(`.print[data-i="${n}"] .user-art image`);
    if (!d || !d.art || !img || isCustom(d)) return;
    const b = Shirt.artBox(d.place.id, d.art);
    img.setAttribute('x', b.x.toFixed(2)); img.setAttribute('y', b.y.toFixed(2));
    img.setAttribute('width', b.w.toFixed(2)); img.setAttribute('height', b.h.toFixed(2));
  }

  // ---------------------------------------------------------------------------
  // Ready designs: a small catalogue of Jolly designs (content.js) for
  // customers who don't have artwork. Picking one puts it on the shirt at its
  // real print size; it can then be moved and resized like an upload.
  // ---------------------------------------------------------------------------
  // Prints (readyDesigns) and embroidery icons (embroideryIcons) share one
  // list; an icon has kind "embroidery" so it goes on as embroidery
  const READY = (C.readyDesigns || []).concat((C.embroideryIcons || []).map(d => Object.assign({ kind: 'embroidery', bestOn: 'any', tag: 'Icons' }, d)));
  const BEST_ON = { light: 'Best on light shirts', dark: 'Best on dark shirts', any: 'Any shirt colour' };
  const ET = C.embroideryText || null;   // custom text: fonts and thread colours

  // ---- custom embroidered text ---------------------------------------------
  // The text is drawn on a canvas in the chosen font and thread colour, with
  // fine diagonal lines so it reads as satin stitches, then used like an
  // uploaded picture (the email says the text, font and thread colour).
  let fontsAsked = false;
  function loadTextFonts() {
    if (fontsAsked || !ET) return;
    fontsAsked = true;
    const fam = ET.fonts.map(f => `family=${f.family.replace(/ /g, '+')}:wght@${f.weight}`).join('&');
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?${fam}&display=swap`;
    document.head.appendChild(l);
  }
  const shadeHex = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`;
  };
  // stitched = false: a flat print (DTG / DTF) in the ink colour, no stitches
  async function textArt(text, font, thread, stitched = true) {
    const css = `${font.weight} 160px "${font.family}"`;
    try { await document.fonts.load(css, text); } catch (e) { /* falls back to a system font */ }
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    ctx.font = css;
    const m = ctx.measureText(text);
    const pad = 24;
    const asc = m.actualBoundingBoxAscent || 120, desc = m.actualBoundingBoxDescent || 40;
    const left = m.actualBoundingBoxLeft || 0, right = m.actualBoundingBoxRight || m.width;
    cv.width = Math.ceil(left + right + pad * 2);
    cv.height = Math.ceil(asc + desc + pad * 2);
    const draw = () => { ctx.font = css; ctx.textBaseline = 'alphabetic'; ctx.fillText(text, pad + left, pad + asc); };
    if (!stitched) {
      ctx.fillStyle = thread.hex; draw();
      return { data: cv.toDataURL('image/png'), w: cv.width, h: cv.height };
    }
    // the thread colour, with a thin darker edge
    ctx.lineJoin = 'round';
    ctx.strokeStyle = shadeHex(thread.hex, -0.35); ctx.lineWidth = 5;
    ctx.font = css; ctx.strokeText(text, pad + left, pad + asc);
    ctx.fillStyle = thread.hex; draw();
    // satin stitches: fine diagonal light and dark lines, only on the thread
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineWidth = 1.4;
    for (let x = -cv.height; x < cv.width; x += 4) {
      ctx.strokeStyle = shadeHex(thread.hex, 0.28); ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(x, cv.height); ctx.lineTo(x + cv.height * 0.5, 0); ctx.stroke();
      ctx.strokeStyle = shadeHex(thread.hex, -0.25); ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(x + 2, cv.height); ctx.lineTo(x + 2 + cv.height * 0.5, 0); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    return { data: cv.toDataURL('image/png'), w: cv.width, h: cv.height };
  }

  function openReadyCatalogue() {
    // the text tab offers the methods this item can take (a cap: embroidery only)
    const textMethods = methodsFor(draftProduct());
    let tmethod = textMethods[0] ? textMethods[0].id : 'embroidery';
    if (textMethods.some(m => m.id === 'embroidery')) {
      // embroidery first: it's what most people mean by "text"
      textMethods.sort((a, b) => (b.id === 'embroidery') - (a.id === 'embroidery'));
      tmethod = 'embroidery';
    }
    const textNote = () => tmethod === 'embroidery' ? (ET && ET.note || '') : (ET && ET.printNote || '');
    if (!READY.length && !ET) return;
    const prints = READY.filter(d => d.kind !== 'embroidery');
    const icons = READY.filter(d => d.kind === 'embroidery');
    const tags = ['All'].concat(C.readyTags || []);
    const box = document.createElement('div');
    box.className = 'mock-view ready-view';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Ready designs');
    const card = d => `<li data-tag="${esc(d.tag)}"><button type="button" class="ready-card" data-code="${esc(d.code)}">` +
      `<span class="ready-art ready-${esc(d.bestOn)}"><img src="${esc(d.file)}" alt="" loading="lazy"></span>` +
      `<span class="ready-name">${esc(d.name)}</span>` +
      `<span class="ready-meta">${esc(d.code)} · ${(d.widthMm / 25.4).toFixed(1)} × ${(d.heightMm / 25.4).toFixed(1)} in${d.kind === 'embroidery' ? ' · embroidery' : ' · ' + (BEST_ON[d.bestOn] || '')}</span>` +
      `</button></li>`;
    const tabs = [['prints', 'Prints', prints.length], ['icons', 'Embroidery icons', icons.length], ['text', 'Your text', !!ET]].filter(t => t[2]);
    const t0 = 0;
    box.innerHTML =
      `<div class="mock-card"><div class="mock-head"><h2>Pick a ready design</h2>` +
      `<button type="button" class="btn btn-paper" data-close>Close</button></div>` +
      `<p class="ready-sub">No artwork yet? Tap a design to put it on your ${SIDE_WORD[visibleSide()]}. You can still move and resize it.</p>` +
      `<div class="ready-kinds" role="tablist">${tabs.map((t, i) => `<button type="button" role="tab" data-kind="${t[0]}" aria-selected="${i === t0}">${t[1]}</button>`).join('')}</div>` +
      `<section data-pane="prints">` +
      `<div class="ready-tags" role="group" aria-label="Filter">${tags.map((t, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>` +
      `<ul class="ready-grid">${prints.map(card).join('')}</ul></section>` +
      `<section data-pane="icons" hidden><p class="ready-note">Our own embroidered icons, stitched in the colours shown. Good on caps, chests and sleeves.</p>` +
      `<ul class="ready-grid">${icons.map(card).join('')}</ul></section>` +
      (ET ? `<section data-pane="text" hidden>` +
        `<label class="et-label" for="et-text">Your text <span>(one line, up to ${ET.maxChars} letters)</span></label>` +
        `<input id="et-text" class="et-input" type="text" maxlength="${ET.maxChars}" value="Jolly" autocomplete="off">` +
        (textMethods.length > 1 ? `<p class="et-label">How</p><div class="et-methods">${textMethods.map((m, i) =>
          `<button type="button" class="chip${i ? '' : ' on'}" data-tmethod="${m.id}">${esc(m.id === 'embroidery' ? 'Embroidery' : m.name + ' print')}</button>`).join('')}</div>` : '') +
        `<p class="et-label">Font</p><div class="et-fonts">${ET.fonts.map((f, i) =>
          `<button type="button" class="et-font${i ? '' : ' on'}" data-font="${i}" style="font-family:'${esc(f.family)}';font-weight:${f.weight}">${esc(f.name)}</button>`).join('')}</div>` +
        `<p class="et-label"><span id="et-colour-word">${tmethod === 'embroidery' ? 'Thread' : 'Ink'}</span> colour <span id="et-thread-name">${esc(ET.threads[0].name)}</span></p>` +
        `<div class="et-threads">${ET.threads.map((c, i) =>
          `<button type="button" class="et-thread${i ? '' : ' on'}" data-thread="${i}" style="--sw:${c.hex}" aria-label="${esc(c.name)}"></button>`).join('')}</div>` +
        `<div class="et-preview" id="et-preview"></div>` +
        `<p class="ready-note" id="et-note">${esc(textNote())}</p>` +
        `<button type="button" class="btn btn-red et-go" id="et-go">Put it on my ${SIDE_WORD[visibleSide()]}</button></section>` : '') +
      `</div>`;
    document.body.appendChild(box);
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);

    // the text tab: live preview on the item's colour
    let font = 0, thread = 0, made = null, seq = 0;
    const preview = async () => {
      if (!ET) return;
      const text = ($('#et-text').value || '').trim();
      const out = $('#et-preview');
      out.style.background = printHex();
      if (!text) { out.innerHTML = '<span>Type your text above</span>'; made = null; return; }
      const n = ++seq;
      const a = await textArt(text, ET.fonts[font], ET.threads[thread], tmethod === 'embroidery');
      if (n !== seq) return;
      made = Object.assign({ text }, a);
      out.innerHTML = `<img src="${a.data}" alt="${esc(text)}">`;
    };
    if (ET) $('#et-text').addEventListener('input', preview);

    box.addEventListener('click', e => {
      if (e.target === box || e.target.closest('[data-close]')) { close(); return; }
      const k = e.target.closest('[data-kind]');
      if (k) {
        box.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-selected', b === k ? 'true' : 'false'));
        box.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== k.dataset.kind; });
        if (k.dataset.kind === 'text') { loadTextFonts(); preview(); setTimeout(preview, 900); }
        return;
      }
      const t = e.target.closest('.ready-tags [data-tag]');
      if (t) {
        box.querySelectorAll('.ready-tags .chip').forEach(c => c.classList.toggle('on', c === t));
        box.querySelectorAll('[data-pane="prints"] .ready-grid li').forEach(li => { li.hidden = t.dataset.tag !== 'All' && li.dataset.tag !== t.dataset.tag; });
        return;
      }
      const tm = e.target.closest('[data-tmethod]');
      if (tm) {
        tmethod = tm.dataset.tmethod;
        box.querySelectorAll('[data-tmethod]').forEach(b => b.classList.toggle('on', b === tm));
        $('#et-colour-word').textContent = tmethod === 'embroidery' ? 'Thread' : 'Ink';
        $('#et-note').textContent = textNote();
        preview(); return;
      }
      const f = e.target.closest('[data-font]');
      if (f) { font = +f.dataset.font; box.querySelectorAll('[data-font]').forEach(b => b.classList.toggle('on', b === f)); preview(); return; }
      const th = e.target.closest('[data-thread]');
      if (th) {
        thread = +th.dataset.thread;
        box.querySelectorAll('[data-thread]').forEach(b => b.classList.toggle('on', b === th));
        $('#et-thread-name').textContent = ET.threads[thread].name;
        preview(); return;
      }
      if (e.target.closest('#et-go')) {
        if (!made) { $('#et-text').focus(); return; }
        close();
        pickText(made, ET.fonts[font], ET.threads[thread], tmethod);
        return;
      }
      const c = e.target.closest('.ready-card');
      if (c) { close(); pickReady(READY.find(r => r.code === c.dataset.code)); }
    });
    box.querySelector('[data-close]').focus();
  }

  // Custom text goes on in the chosen method (embroidery, DTG or DTF), about
  // 3 in wide on shirts (smaller on caps and sleeves: it fits their print area)
  function pickText(made, font, thread, method = 'embroidery') {
    const name = `"${made.text}" in ${font.name}, ${thread.name} ${method === 'embroidery' ? 'thread' : 'ink'}`;
    const art = { id: artId++, name, text: { text: made.text, font: font.name, thread: thread.name, method }, data: made.data,
      href: blobUrlFromData(made.data), w: made.w, h: made.h, scale: 1, dx: 0, dy: 0 };
    placeDesign(art, 3 * 25.4, 3 * 25.4 * made.h / made.w, method, true);
  }

  async function pickReady(dz) {
    if (!dz) return;
    let data = null;
    try { data = await dataUrl(dz.file); } catch (e) { /* the picture still shows from its file */ }
    const art = { id: artId++, name: `${dz.code} ${dz.name}`, ready: dz.code, src: dz.file, href: dz.file, data,
      w: dz.widthMm, h: dz.heightMm, scale: 1, dx: 0, dy: 0 };
    placeDesign(art, dz.widthMm, dz.heightMm, dz.kind === 'embroidery' ? 'embroidery' : 'dtg');
    // a gentle tip when the design and the shirt colour don't go together
    const light = Shirt.isLight(printHex());
    $('#art-status').textContent = dz.bestOn === 'light' && !light ? `Tip: ${dz.name} is made for light shirts.`
      : dz.bestOn === 'dark' && light ? `Tip: ${dz.name} is made for dark shirts.` : '';
  }

  // Put a design (ready print, icon or text) on the side in view at its real
  // size. method: the method it should use (embroidery for icons and text).
  // force: always switch the print being changed to that method (custom text)
  function placeDesign(art, widthMm, heightMm, method, force = false) {
    const side = visibleSide();
    $('#art-status').textContent = '';
    // Its real size on a size M, in shirt units (capped to the biggest spot)
    const prod = draftProduct();
    // (on a cap, a tote or a sleeve it is capped to that print area)
    const own = isSideView(side) || !isShirt(prod);
    const area = own ? Shirt.zones[(placesFor(prod, side)[0] || {}).id] : null;
    let wU = Math.min(100 * SPOT_UNITS, widthMm / 25.4 / perUnit(prod, side));
    if (area) wU = Math.min(wU, area.w, area.h * widthMm / heightMm);
    const hU = wU * heightMm / widthMm;
    const customOpt = () => optionsFor(side).find(o => o.key === method + ':custom') || optionsFor(side).find(isCustom);
    let list = (draft[side] || []).slice();
    if (!list.length) {
      // nothing on this side yet: a print in its own spot, centred.
      // Shirts: about 3 in under the front neckline (6 in below HPS), or
      // 3.5 in below HPS on the back (just under the back collar).
      // Elsewhere: in the middle of the item's print area.
      const p = makePrint(customOpt(), null, list, side);
      const u = unitsOf(prod, side);
      p.spot = area ? { cx: area.x + area.w / 2, cy: area.y + area.h / 2, w: wU }
        : { cx: CENTRE_X, cy: u.top + (side === 'front' ? 6 : 3.5) / u.down + hU / 2, w: wU };
      list = [p];
      active[side] = 0;
      draft[side] = list;
    } else {
      const i = Math.max(0, Math.min(active[side], list.length - 1));
      let d = list[i];
      // embroidery designs (and custom text) switch the print being changed to their method
      if ((method === 'embroidery' || force) && d.method.id !== method) {
        d = makePrint(customOpt(), d, list, side);
        if (!d.spot) {
          const z = inkBox(list[i]);
          d.spot = { cx: z.x + z.w / 2, cy: z.y + z.h / 2, w: wU };
        }
        list[i] = d;
        draft[side] = list;
      }
      if (isCustom(d)) { d.spot = { cx: d.spot.cx, cy: d.spot.cy, w: wU }; delete d.spot.h; Shirt.clampSpot(d.spot, prod.shape, side); }
    }
    setArt(side, art);
  }


  // A file on this site as a data: link (for pictures made from an SVG)
  function dataUrl(url) {
    return fetch(url).then(r => r.blob()).then(b => new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = rej;
      fr.readAsDataURL(b);
    }));
  }

  // One picture with the front and the back, to keep or send
  function downloadMockup() {
    const p = draftProduct();
    const color = draftColor();
    // A picture made from an SVG can only use embedded artwork, not blob: links
    const embed = list => decoDraw(list).map(x => (x.art ? Object.assign({}, x, { art: Object.assign({}, x.art, { href: x.art.data || x.art.href }) }) : x));
    const opts = { front: embed(draft.front), back: embed(draft.back), sidePrints: embed(draft.side), rightPrints: embed(draft.right), outline: true };
    // front and back, plus each side view that has a print
    const shown = ['front', 'back'].concat(['side', 'right'].filter(s => hasView(p, s) && (draft[s] || []).length));
    const W = 120 + 840 * shown.length, H = 1150;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#FDF3E7';
    ctx.fillRect(0, 0, W, H);
    const status = $('#art-status');
    const load = svg => new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="800" height="840" '));
    });
    // The shirt photos are embedded too, for the same reason
    const side = async s => {
      const o = Object.assign(look(p, color, s), opts);
      if (o.photo) { o.photo = await dataUrl(o.photo); o.shade = await dataUrl(o.shade); }
      return load(Shirt.labels(Shirt.draw(o), decoDraw(draft[s])));
    };
    Promise.all(shown.map(side))
      .then(pics => {
        pics.forEach((pic, n) => ctx.drawImage(pic, 80 + n * 840, 140, 800, 840));
        ctx.fillStyle = '#D8022A';
        ctx.font = '900 64px Archivo, sans-serif';
        ctx.fillText('jolly', 80, 100);
        ctx.fillStyle = '#1E1E1E';
        ctx.font = '700 32px Archivo, sans-serif';
        ctx.fillText(`${p.name} · ${cname(color)}`, 260, 96);
        // A numbered list under each side, matching the tags on the prints
        ctx.font = '600 22px Archivo, sans-serif';
        shown.map((s, n) => [s, 80 + n * 840]).forEach(([s, x]) => {
          const list = draft[s] || [];
          if (!list.length) { ctx.fillText(SIDE_NAME[s] + ': plain', x, 1010); return; }
          list.forEach((d, i) => ctx.fillText(`${i + 1}. ${printText(d, false, s, p)}`, x, 1000 + i * 26, 800));
        });
        // Colour disclaimer along the bottom
        if (C.colorNote) { ctx.fillStyle = '#6B6B6B'; ctx.font = '500 20px Archivo, sans-serif'; ctx.fillText(C.colorNote, 80, 1128, W - 160); }
        cv.toBlob(blob => {
          if (!blob) { status.textContent = 'Your browser could not make the picture.'; return; }
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `jolly-mockup-${p.id}-${color.name.toLowerCase().replace(/\s+/g, '-')}.png`;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
          status.textContent = 'Mockup saved to your downloads.';
        }, 'image/png');
      })
      .catch(() => { status.textContent = 'Your browser could not make the picture.'; });
  }

  // ---------------------------------------------------------------------------
  // Mockup links: the inquiry email carries a link per design that redraws
  // the shirt with every print in place (method, spot, size), numbered.
  // The customer's picture itself is not in the link (too big), so it shows
  // as a "your design" box of the same size and shape.
  // ---------------------------------------------------------------------------
  const b64 = str => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = str => decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/'))));
  const r2 = n => Math.round(n * 100) / 100;

  function mockupLink(product, color, front, back, sideList, rightList) {
    const side = list => (list || []).map(d => [
      d.key,
      d.spot ? [Math.round(d.spot.cx), Math.round(d.spot.cy), Math.round(d.spot.w)].concat(d.spot.h ? [Math.round(d.spot.h)] : []) : 0,
      d.art ? [r2(d.art.w / d.art.h), r2(d.art.scale), r2(d.art.dx), r2(d.art.dy), String(d.art.name).slice(0, 40)].concat(d.art.ready ? [d.art.ready] : []) : 0,
    ]);
    const data = { p: product.id, c: color.name, f: side(front), b: side(back) };
    if (sideList && sideList.length) data.s = side(sideList);
    if (rightList && rightList.length) data.r = side(rightList);
    const code = b64(JSON.stringify(data));
    return location.origin + location.pathname + '?mock=' + code;
  }

  // A stand-in for the customer's picture
  const DESIGN_BOX = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' +
    '<rect x="1" y="1" width="98" height="98" rx="4" fill="rgba(255,255,255,.55)" stroke="#1436B4" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>' +
    '<text x="50" y="56" text-anchor="middle" font-family="Arial" font-weight="700" font-size="14" fill="#1436B4">YOUR DESIGN</text></svg>');

  function readMockup(code) {
    let m;
    try { m = JSON.parse(unb64(code)); } catch (e) { return null; }
    const product = products.find(p => p.id === m.p);
    const color = findColor(m.c);
    if (!product || !color) return null;
    const side = (list, s) => (Array.isArray(list) ? list : []).slice(0, MAX_PRINTS).map(x => {
      const opt = optionsFor(s, product).find(o => o.key === x[0]);
      if (!opt || opt.key === 'plain') return null;
      const p = { key: opt.key, method: opt.method, place: opt.place, art: null };
      if (Array.isArray(x[2])) {
        const ratio = Math.max(0.1, Math.min(10, +x[2][0] || 1));
        p.art = { id: -1, name: String(x[2][4] || 'design'), href: DESIGN_BOX, data: DESIGN_BOX, w: ratio * 100, h: 100, scale: +x[2][1] || 1, dx: +x[2][2] || 0, dy: +x[2][3] || 0 };
        // a ready design from the catalogue: show the real picture
        const rd = x[2][5] && READY.find(r => r.code === x[2][5]);
        if (rd) Object.assign(p.art, { ready: rd.code, src: rd.file, href: rd.file, data: rd.file });
      }
      if (isCustom(opt)) p.spot = Shirt.clampSpot(Array.isArray(x[1]) ? Object.assign({ cx: +x[1][0], cy: +x[1][1], w: +x[1][2] || 60 }, +x[1][3] > 0 ? { h: +x[1][3] } : {}) : freeSpot([], s, product), product.shape, s);
      return p;
    }).filter(Boolean);
    return { product, color, front: side(m.f, 'front'), back: side(m.b, 'back'), side: hasView(product, 'side') ? side(m.s, 'side') : [], right: hasView(product, 'right') ? side(m.r, 'right') : [] };
  }

  // The mockup page: both sides with numbered prints and a legend
  function showMockup(m) {
    const face = s => Shirt.labels(Shirt.draw(Object.assign(look(m.product, m.color, s), { front: decoDraw(m.front), back: decoDraw(m.back), sidePrints: decoDraw(m.side), rightPrints: decoDraw(m.right) })), decoDraw(m[s]));
    const legend = s => (m[s].length
      ? '<ol>' + m[s].map(d => `<li>${esc(printText(d, true, s, m.product))}</li>`).join('') + '</ol>'
      : '<p>Plain</p>');
    const box = document.createElement('div');
    box.className = 'mock-view';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Order mockup');
    box.innerHTML =
      `<div class="mock-card"><div class="mock-head"><h2>${esc(m.product.name)} · ${cnameHTML(m.color)}</h2>` +
      `<button type="button" class="btn btn-paper" data-close>Close</button></div>` +
      `<div class="mock-sides"><figure>${face('front')}<figcaption><strong>Front</strong>${legend('front')}</figcaption></figure>` +
      `<figure>${face('back')}<figcaption><strong>Back</strong>${legend('back')}</figcaption></figure>` +
      ['side', 'right'].filter(s => m[s].length).map(s => `<figure>${face(s)}<figcaption><strong>${SIDE_NAME[s]}</strong>${legend(s)}</figcaption></figure>`).join('') + `</div>` +
      `<p class="mock-note">${esc(C.colorNote || '')} Placements as picked in the order builder. Own spots are measured on a size M. ` +
      `Dashed "your design" boxes show where the customer's own artwork goes; the artwork itself comes by email.</p></div>`;
    document.body.appendChild(box);
    box.querySelector('[data-close]').addEventListener('click', () => {
      box.remove();
      history.replaceState(null, '', location.pathname + '#build');
    });
  }

  // ---------------------------------------------------------------------------
  // Builder setup
  // ---------------------------------------------------------------------------
  function initBuilder() {
    el.back.addEventListener('click', () => goTo(stepFrom(stepIndex, -1)));
    el.next.addEventListener('click', () => {
      if (STEPS[stepIndex].sheet) addToOrder();
      else goTo(stepFrom(stepIndex, 1), true);
    });
    el.showFront.addEventListener('click', () => { view = 'front'; renderShirt(false); });
    el.showBack.addEventListener('click', () => { view = 'back'; renderShirt(false); });
    el.showSide.addEventListener('click', () => { view = 'side'; renderShirt(false); });
    el.showRight.addEventListener('click', () => { view = 'right'; renderShirt(false); });
    initArtwork();
    el.clear.addEventListener('click', clearOrder);
    el.send.addEventListener('click', () => {
      if (piecesOf(draft)) addToOrder();
      if (!order.length) return;
      $('#f-message').value = orderSummary();
      document.getElementById('contact').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      setTimeout(() => $('#f-name').focus({ preventScroll: true }), reduceMotion ? 0 : 600);
    });

    if (restore()) notice = 'Welcome back. Your order is still on the slip.';
    // Opened from an order email: show that design's mockup
    const mock = new URLSearchParams(location.search).get('mock');
    if (mock) { const m = readMockup(mock); if (m) showMockup(m); }
    renderShirt(false);
    renderSlip();
    renderStepCard();
    renderOptions();
  }

  // Lets other sections jump into the builder with choices made
  function presetBuilder(changes, stepKey) {
    Object.assign(draft, changes);
    fitDraftToProduct();
    notice = '';
    renderShirt(true);
    renderSlip();
    goTo(STEPS.findIndex(s => s.key === stepKey));
    document.getElementById('build').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  // ---------------------------------------------------------------------------
  // Price list (one tab per shirt)
  // ---------------------------------------------------------------------------
  function initPrices() {
    let prod = products[0];
    const tabs = $('#price-tabs');
    tabs.innerHTML = products.map(p => `<button type="button" role="tab" data-id="${p.id}">${esc(p.shortName || p.name)}</button>`).join('');

    const draw = () => {
      tabs.querySelectorAll('[role=tab]').forEach(t => t.setAttribute('aria-selected', t.dataset.id === prod.id ? 'true' : 'false'));
      $('#price-sub').textContent = `${prod.name}. ${prod.gsm ? prod.gsm + ' GSM, ' : ''}${prod.fabric}. ${hasPrice(prod) ? 'Retail price per piece.' : 'Price on request: add it to your order and we quote it.'}`;
      $('#price-groups').innerHTML =
        `<div class="pt-head" aria-hidden="true"><span>Size</span><span>Chest × length</span><span>White</span><span>Coloured</span></div>` +
        prod.sizes.map(s =>
          `<button type="button" class="price-row" data-size="${esc(s.size)}" aria-label="Size ${esc(s.size)}, ${s.width} by ${s.length} inches, ${peso(s.white)} white, ${peso(s.colored)} coloured. Build this shirt.">` +
          `<span class="pr-name">${esc(s.size)}</span><span class="pr-desc">${s.width ? `${s.width} × ${s.length} in` : esc(s.note || '')}</span>` +
          `<span class="pr-val">${peso(s.white)}</span><span class="pr-val pr-col">${peso(s.colored)}</span></button>`
        ).join('');
      document.querySelectorAll('.price-row').forEach(btn => {
        const s = prod.sizes.find(x => x.size === btn.dataset.size);
        btn.addEventListener('click', () => presetBuilder({ product: prod }, 'color'));
      });
      $('#bulk').innerHTML =
        `<h3>Bulk discount</h3><ul>` +
        (prod.bulkDiscounts || []).map(t => `<li><span class="bk-off">${peso(t.off)}</span><span class="bk-txt">off each, ${tierText(t)}</span></li>`).join('') +
        `</ul>`;
      $('#terms').innerHTML = [
        ['Payment', C.paymentTerms],
        ['Prices', C.priceNote],
        ['Prices effective', prod.effectivityDate],
        ['Prints & embroidery', 'Custom printing available. Request a quote.'],
      ].filter(t => t[1]).map(t => `<div><dt>${esc(t[0])}</dt><dd>${esc(t[1])}</dd></div>`).join('');
    };



    tabs.querySelectorAll('[role=tab]').forEach(t => t.addEventListener('click', () => {
      prod = products.find(p => p.id === t.dataset.id); draw();
    }));
    draw();
  }

  // ---------------------------------------------------------------------------
  // Line-up (shirts and colours)
  // ---------------------------------------------------------------------------
  function initLineup() {
    let prod = products[0];
    let color = C.colors.find(c => c.name.toLowerCase().includes('red')) || C.colors[0];
    const tabs = $('#lineup-tabs');
    const draw = () => {
      const list = colorsFor(prod);
      if (!list.includes(color)) color = list[0];
      $('#plate-shirt').innerHTML = Shirt.draw(look(prod, color));
      $('#plate-shirt').parentElement.classList.toggle('plate-light', Shirt.isLight(color.hex));
      $('#lineup-name').textContent = [prod.name, prod.line, prod.gsm ? prod.gsm + ' GSM' : ''].filter(Boolean).join(' · ');
      const sizes = prod.sizes.length > 1 ? `Sizes ${prod.sizes[0].size} to ${prod.sizes[prod.sizes.length - 1].size}` : prod.sizes[0].size;
      $('#lineup-desc').textContent = `${prod.fabric.charAt(0).toUpperCase() + prod.fabric.slice(1)}. ${sizes}, ${lowest(prod) == null ? 'price on request' : `from ${peso(lowest(prod))} a piece`}.`;
      $('#lineup-features').innerHTML = prod.features.map(f => `<li>${esc(f)}</li>`).join('');
      $('#swatch-name').innerHTML = swatchHTML(color);
      if (C.colorNote) $('#swatch-note').textContent = C.colorNote;
      $('#lineup-spec').hidden = !prod.photo;
      if (prod.photo) $('#lineup-spec').setAttribute('href', prod.photo);
      tabs.querySelectorAll('[role=tab]').forEach(t => t.setAttribute('aria-selected', t.dataset.id === prod.id ? 'true' : 'false'));
      $('#swatches').innerHTML = list.map(c =>
        `<button type="button" role="radio" data-name="${esc(c.name)}" style="--sw:${c.hex}" aria-label="${esc(cname(c))}" aria-checked="${c === color ? 'true' : 'false'}"></button>`
      ).join('');
      $('#swatches').querySelectorAll('[role=radio]').forEach(r => {
        r.addEventListener('click', () => { color = findColor(r.dataset.name); draw(); });
        r.addEventListener('mouseenter', () => { $('#swatch-name').innerHTML = swatchHTML(findColor(r.dataset.name)); });
        r.addEventListener('mouseleave', () => { $('#swatch-name').innerHTML = swatchHTML(color); });
      });
    };
    tabs.innerHTML = products.map(p => `<button type="button" role="tab" data-id="${p.id}">${esc(p.shortName || p.name)}</button>`).join('');
    tabs.querySelectorAll('[role=tab]').forEach(t => t.addEventListener('click', () => {
      prod = products.find(p => p.id === t.dataset.id); draw();
    }));
    $('#lineup-build').addEventListener('click', e => {
      e.preventDefault();
      presetBuilder({ product: prod, color: color }, 'front');
    });
    draw();
  }

  // ---------------------------------------------------------------------------
  // Prints & embroidery
  // ---------------------------------------------------------------------------
  function initPrints() {
    $('#prints-desc').textContent = C.customServices.description;
    const list = $('#methods');
    const show = m => {
      $('#fabric').innerHTML = Shirt.fabric(m.id, m.id === 'embroidery' ? '#18204F' : '#F4F2EE');
      list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === m.id ? 'true' : 'false'));
    };
    list.innerHTML = methods.map(m =>
      `<li><button type="button" data-id="${m.id}" aria-pressed="false"><span class="m-name">${esc(m.name)}</span><span class="m-note">${esc(m.long !== m.name ? m.long + '. ' : '')}${esc(m.note)}</span></button></li>`
    ).join('');
    list.querySelectorAll('button').forEach(b => {
      const m = methods.find(x => x.id === b.dataset.id);
      b.addEventListener('mouseenter', () => show(m));
      b.addEventListener('focus', () => show(m));
      b.addEventListener('click', () => show(m));
    });
    if (methods.length) show(methods[0]);
  }

  // ---------------------------------------------------------------------------
  // Why Jolly, contact, footer
  // ---------------------------------------------------------------------------
  function initRest() {
    // Brand
    $('#hero-tagline').textContent = C.brand.tagline;
    $('#hero-description').textContent = C.brand.description;
    $('#brand-name').textContent = C.brand.name;
    if (isSet(C.brand.logo)) {
      const img = $('#logo-img');
      img.src = C.brand.logo; img.hidden = false;
    }

    // Made with Jolly (past orders). Text is set with textContent so nothing
    // in content.js can break the page.
    const mw = C.madeWithJolly;
    if (mw && mw.items && mw.items.length) {
      $('#made-title').textContent = mw.title;
      $('#made-desc').textContent = mw.description;
      const list = $('#made-list');
      // 1 job = one big feature card. 2+ jobs = a sideways swipe row of
      // smaller cards (newest first in content.js), with arrows on desktop.
      if (mw.items.length > 1) list.classList.add('made-row');
      mw.items.forEach(it => {
        const fig = document.createElement('figure');
        fig.className = 'made-card';
        const img = document.createElement('img');
        img.src = it.photo; img.alt = it.alt || ''; img.loading = 'lazy';
        const cap = document.createElement('figcaption');
        const who = document.createElement('strong'); who.textContent = it.client;
        const what = document.createElement('span'); what.textContent = it.what;
        cap.append(who, what);
        if (it.note) { const n = document.createElement('span'); n.className = 'made-note'; n.textContent = it.note; cap.append(n); }
        fig.append(img, cap);
        list.append(fig);
      });
      if (mw.items.length > 1) {
        const nav = document.createElement('div');
        nav.className = 'made-nav';
        [['‹', -1, 'Previous'], ['›', 1, 'Next']].forEach(([t, dir, label]) => {
          const b = document.createElement('button');
          b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', label);
          b.addEventListener('click', () => {
            const card = list.querySelector('.made-card');
            list.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: 'smooth' });
          });
          nav.append(b);
        });
        $('.made-head').append(nav);
      }
      // "See all" opens every job in a grid. Only shown when there are more
      // jobs than fit in the row at once (4+).
      if (mw.items.length > 3) {
        const all = document.createElement('button');
        all.type = 'button'; all.className = 'btn btn-paper made-all';
        all.textContent = `See all ${mw.items.length}`;
        const dlg = document.createElement('dialog');
        dlg.className = 'made-dialog';
        dlg.setAttribute('aria-label', mw.title);
        const top = document.createElement('div'); top.className = 'made-dialog-top';
        const h = document.createElement('h2'); h.textContent = mw.title;
        const x = document.createElement('button'); x.type = 'button'; x.className = 'made-close';
        x.textContent = '×'; x.setAttribute('aria-label', 'Close');
        x.addEventListener('click', () => dlg.close());
        top.append(h, x);
        const grid = document.createElement('div'); grid.className = 'made-grid';
        list.querySelectorAll('.made-card').forEach(c => grid.append(c.cloneNode(true)));
        dlg.append(top, grid);
        // Click on the dark backdrop closes it too
        dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
        document.body.append(dlg);
        all.addEventListener('click', () => dlg.showModal());
        $('.made-head').append(all);
      }
    } else {
      $('#made').hidden = true;
    }

    // Why
    $('#why-title').textContent = C.about.title;
    $('#why-desc').textContent = C.about.description;
    $('#facts').innerHTML = C.about.highlights.map(h =>
      `<li><span class="fig">${h.figure || ''}</span><span class="fig-title">${h.title}</span><span class="fig-desc">${h.description}</span></li>`
    ).join('');

    // Contact details (placeholders are hidden)
    const k = C.contact;
    const rows = [];
    (k.places || []).forEach(pl => rows.push(`<li><span>${esc(pl.label)}</span>${esc(pl.address)}</li>`));
    if (isSet(k.phone)) rows.push(`<li><span>Mobile</span><a href="tel:${k.phone.replace(/[^\d+]/g, '')}">${esc(k.phone)}</a></li>`);
    if (isSet(k.email)) rows.push(`<li><span>Email</span><a href="mailto:${k.email}">${esc(k.email)}</a></li>`);
    if (isSet(k.address)) rows.push(`<li><span>Address</span>${k.address}</li>`);
    if (isSet(k.businessHours)) rows.push(`<li><span>Hours</span>${k.businessHours}</li>`);
    $('#contact-list').innerHTML = rows.join('');
    // Same details in the footer
    $('#footer-contact').innerHTML = rows.join('');

    // Form
    const form = $('#contact-form');
    const status = $('#form-status');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.checkValidity()) { status.textContent = 'Please add your name, email and order.'; form.reportValidity(); return; }
      const data = new FormData(form);
      if (data.get('botcheck')) return; // spam bot ticked the hidden box
      const subject = 'Jolly order inquiry from ' + (data.get('name') || 'the website');
      const openMail = () => {
        const body = `Name: ${data.get('name')}\nEmail: ${data.get('email')}\nPhone: ${data.get('phone') || ''}\n\n${data.get('message')}`;
        window.location.href = `mailto:${k.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      };
      if (isSet(k.web3formsKey)) {
        // Straight to the inbox through Web3Forms (free, no backend)
        const btn = form.querySelector('button[type=submit]');
        btn.disabled = true;
        status.textContent = 'Sending…';
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 20000);
          const r = await fetch('https://api.web3forms.com/submit', {
            method: 'POST', signal: ctrl.signal,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              access_key: k.web3formsKey, subject, from_name: 'Jolly website',
              name: data.get('name'), email: data.get('email'), phone: data.get('phone') || '',
              message: data.get('message'),
            }),
          });
          clearTimeout(timer);
          const res = await r.json().catch(() => ({}));
          if (!r.ok || res.success === false) throw new Error(res.message || 'send failed');
          form.reset();
          status.textContent = "Thanks! Your order is in. We'll reply with a confirmed quote.";
        } catch (err) {
          console.warn('[inquiry] send failed:', err);
          if (isSet(k.email)) { openMail(); status.textContent = "Couldn't send from here, so we opened your email app instead. You can also email " + k.email + '.'; }
          else status.textContent = 'That did not go through. Please try again.';
        } finally { btn.disabled = false; }
      } else if (isSet(k.email)) {
        openMail();
        status.textContent = 'Opening your email app…';
      } else {
        status.textContent = 'The inquiry form is not connected yet.';
      }
    });

    // Footer
    $('#year').textContent = new Date().getFullYear();
    $('#copyright').textContent = C.footer.copyrightText;
    if (C.footer.statement) $('#footer-statement').textContent = C.footer.statement;
    const social = $('#footer-social');
    const links = [];
    if (isSet(k.instagram)) links.push(`<a href="${k.instagram}" target="_blank" rel="noopener noreferrer">Instagram</a>`);
    if (isSet(k.facebook)) links.push(`<a href="${k.facebook}" target="_blank" rel="noopener noreferrer">Facebook</a>`);
    // (email already shows in the footer contact list)
    social.innerHTML = links.join('');
    social.hidden = !links.length;

  }

  // ---------------------------------------------------------------------------
  // Entrances as sections scroll in
  // ---------------------------------------------------------------------------
  function initReveal() {
    const targets = document.querySelectorAll('main > section:not(.builder) h2, main > section:not(.builder) p, .price-group, .terms, .lineup-plate, .tabs, .swatches, .cells, .swatch-big, .methods li, .why-photo, .facts li, .coupon, .bulk');
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(t => {
      const sibs = Array.from(t.parentElement.children);
      t.style.setProperty('--d', (sibs.indexOf(t) % 6) * 70 + 'ms');
      t.classList.add('rv');
      io.observe(t);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initRest();
    initBuilder();
    initPrices();
    initLineup();
    initPrints();
    initReveal();
  });
})();
