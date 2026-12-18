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
  const peso = n => '₱' + Math.round(n).toLocaleString('en-PH');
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

  function colorsFor(p) {
    if (!p || !p.colors || !p.colors.length) return C.colors;
    return C.colors.filter(c => p.colors.includes(c.name));
  }
  const isWhite = c => c && c.name.toLowerCase() === 'white';
  // How to draw a shirt: the real photo for this colour when the product has
  // photos (content.js "photos"), otherwise the drawing in that colour
  const slug = name => name.toLowerCase().trim().replace(/\s+/g, '-');
  function look(p, color, side) {
    const o = { shape: p.shape, color: color.hex, side: side || 'front' };
    if (p.photos) {
      o.photo = `${p.photos}/${o.side}_${slug(color.name)}.webp`;
      o.shade = `${p.photos}/shade_${o.side}.webp`;
    }
    return o;
  }
  const unitPrice = (size, color) => (isWhite(color) ? size.white : size.colored);
  const lowest = p => Math.min.apply(null, p.sizes.map(s => s.white));

  // A side holds a LIST of prints (empty list = plain). Each print is
  //   { key: 'dtf:chest', method, place, art?, spot? }
  // place is a preset zone from content.js, or CUSTOM: a spot the customer
  // drags anywhere on the shirt (spot = { cx, cy, w } in shirt units).
  const PLAIN = { key: 'plain' };
  const CUSTOM = { id: 'custom', name: 'Your own spot' };
  const MAX_PRINTS = 4;   // most prints allowed on one side
  function decoOptions(side) {
    const list = [PLAIN];
    places[side].concat([CUSTOM]).forEach(pl => methods.forEach(m => {
      list.push({ key: m.id + ':' + pl.id, method: m, place: pl });
    }));
    return list;
  }
  const FRONT_OPTIONS = decoOptions('front');
  const BACK_OPTIONS = decoOptions('back');
  const optionsFor = side => (side === 'front' ? FRONT_OPTIONS : BACK_OPTIONS);
  const isCustom = d => d && d.place && d.place.id === 'custom';

  // Where a new custom spot starts: free places on the shirt, in order
  const SPOT_STARTS = [
    { cx: 200, cy: 300 }, { cx: 150, cy: 150 }, { cx: 250, cy: 150 },
    { cx: 200, cy: 360 }, { cx: 70, cy: 120 }, { cx: 330, cy: 120 },
  ];
  function freeSpot(list) {
    const taken = (list || []).filter(isCustom).map(d => d.spot);
    const at = SPOT_STARTS.find(p => taken.every(t => Math.hypot(t.cx - p.cx, t.cy - p.cy) > 40)) || SPOT_STARTS[0];
    return { cx: at.cx, cy: at.cy, w: 60 };
  }

  // A print made from an option, keeping the artwork (and spot) of the
  // print it replaces. A preset zone turned custom starts where it was.
  function makePrint(opt, prev, list) {
    const p = { key: opt.key, method: opt.method, place: opt.place, art: prev && prev.art ? prev.art : null };
    if (isCustom(opt)) {
      if (prev && prev.spot) p.spot = Object.assign({}, prev.spot);
      else if (prev && Shirt.zones[prev.place.id]) {
        const z = Shirt.zones[prev.place.id];
        p.spot = { cx: z.x + z.w / 2, cy: z.y + z.h / 2, w: Math.min(z.w * 0.8, 110) };
      } else p.spot = freeSpot(list);
    }
    return p;
  }

  // ---- Measurements (approximate, on a size M) ------------------------------
  // Across: the shirt body is 200 units wide on the drawing and 225 on the
  // photos, for the M width. Down: 376 units from the shoulder top (HPS, the
  // highest point of the shoulder by the collar, where factories measure
  // from) at y 28 to the hem, for the M length.
  const HPS_Y = 28, CENTRE_X = 200;
  const sizeM = prod => { const p = prod || products[0]; return p.sizes.find(z => z.size === 'M') || p.sizes[0]; };
  const perUnit = prod => sizeM(prod).width / ((prod || products[0]).photos ? 225 : 200);
  const perUnitDown = prod => sizeM(prod).length / 376;
  // The box the ink fills: a custom spot, the customer's picture inside a
  // preset zone, or the whole preset zone (the most it can be)
  function inkBox(d) {
    if (isCustom(d)) return Shirt.spotBox(d.spot, d.art);
    const z = Shirt.zones[d.place.id];
    return d.art ? Shirt.artBox(z, d.art) : z;
  }
  function measure(d, side, prod) {
    const b = inkBox(d), k = perUnit(prod);
    const cx = b.x + b.w / 2;
    const wearerLeft = side === 'back' ? cx < CENTRE_X : cx > CENTRE_X; // front: wearer's left is on the viewer's right
    return {
      w: b.w * k, h: b.h * k,
      top: Math.max(0, (b.y - HPS_Y) * perUnitDown(prod)),
      off: Math.abs(cx - CENTRE_X) * k,
      side: wearerLeft ? "wearer's left" : "wearer's right",
      sleeve: cx < 100 || cx > 300,
      upTo: !isCustom(d) && !d.art,   // a preset zone with no picture yet: the print area
    };
  }
  const in1 = n => n.toFixed(1);
  const cm1 = n => (n * 2.54).toFixed(1);
  const ratioText = m => (m.w / m.h >= 1 ? `${(m.w / m.h).toFixed(2)} : 1` : `1 : ${(m.h / m.w).toFixed(2)}`);
  // Where it sits, in words: "top 3.5 in below HPS, centred" / "on the wearer's left sleeve"
  function whereText(m) {
    if (m.sleeve) return `on the ${m.side} sleeve`;
    return `top ${in1(m.top)} in below HPS, ` + (m.off < 0.4 ? 'centred' : `centre ${in1(m.off)} in to the ${m.side}`);
  }
  // For the email and mockup legend: size, ratio and position
  function spotText(d, side, prod) {
    const m = measure(d, side, prod);
    return `${isCustom(d) ? 'own spot, ' : ''}${m.upTo ? 'print area up to ' : ''}${in1(m.w)} × ${in1(m.h)} in (${cm1(m.w)} × ${cm1(m.h)} cm), ${whereText(m)}`;
  }
  const printText = (d, long, side, prod) =>
    `${d.method.name}, ${isCustom(d) ? (long ? spotText(d, side, prod) : 'own spot') : d.place.name.toLowerCase() + (long ? ', ' + spotText(d, side, prod) : '')}` +
    `${d.art ? (d.art.ready ? (long ? ` (Jolly ready design ${d.art.name})` : ` + ${d.art.ready}`)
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
  const designKey = it => sideKey(it.front) + '|' + sideKey(it.back);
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
    sizes: {},
  });
  let draft = blankDraft();
  const order = [];
  let nextId = 1;
  let stepIndex = 0;
  let flipped = false;
  let notice = '';
  let editingId = null;   // the order item being changed, if any
  // Which print on each side is being changed (front and back lists)
  const active = { front: 0, back: 0 };
  const resetActive = () => { active.front = 0; active.back = 0; };
  const activeIndex = side => Math.max(0, Math.min(active[side], (draft[side] || []).length - 1));
  const activePrint = side => (draft[side] && draft[side].length ? draft[side][activeIndex(side)] : null);

  const draftProduct = () => draft.product || products[0];
  const draftColor = () => draft.color || colorsFor(draftProduct())[0];
  const piecesOf = it => Object.values(it.sizes).reduce((a, b) => a + (b || 0), 0);
  const retailOf = it => it.product.sizes.reduce((sum, s) => sum + (it.sizes[s.size] || 0) * unitPrice(s, it.color), 0);
  const draftItem = () => ({
    id: editingId || 'draft', product: draftProduct(), color: draftColor(),
    front: draft.front || [], back: draft.back || [], sizes: draft.sizes,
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
  }

  const STEPS = [
    {
      key: 'product',
      label: 'Shirt',
      question: 'Pick a shirt',
      hint: 'Both are 100% cotton. Prices are per piece.',
      items: () => products.map((p, i) => ({
        value: p,
        plate: Shirt.draw(Object.assign(look(p, colorsFor(p).includes(draftColor()) ? draftColor() : colorsFor(p)[0]), { front: decoDraw(draft.front) })),
        name: p.shortName || p.name,
        price: 'from ' + peso(lowest(p)),
      })),
    },
    {
      key: 'color',
      label: 'Colour',
      question: 'Pick a colour',
      hint: 'Coloured shirts cost a little more than white.',
      items: () => colorsFor(draftProduct()).map(c => ({
        value: c,
        plate: Shirt.draw(Object.assign(look(draftProduct(), c), { front: decoDraw(draft.front) })),
        name: c.name,
        price: '',
      })),
    },
    {
      key: 'front',
      label: 'Front',
      question: 'What goes on the front?',
      hint: 'DTF, DTG or embroidery: on the left chest, the full front, or your own spot that you drag anywhere. You can add more than one print.',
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
    const label = side === 'front' ? 'front' : 'back';
    return optionsFor(side).map(d => {
      const preview = d.key === 'plain' ? [] : list.slice();
      if (d.key !== 'plain') preview[list.length ? i : 0] = makePrint(d, list[i], list);
      return {
        value: d,
        plate: Shirt.draw(Object.assign(look(draftProduct(), draftColor(), side), { [side]: decoDraw(preview) })),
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
    if (key === 'front' || key === 'back') {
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
    showFront: $('#show-front'),
    showBack: $('#show-back'),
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
          : { name: d.art.name, data: d.art.data, w: d.art.w, h: d.art.h };
        return { key: d.key, spot: d.spot || null, art: d.art ? { id: d.art.id, scale: d.art.scale, dx: d.art.dx, dy: d.art.dy } : null };
      });
    };
    const ser = x => ({ id: x.id, product: x.product ? x.product.id : null, color: x.color ? x.color.name : null, front: deco(x.front), back: deco(x.back), sizes: x.sizes });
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
      return { id: a.id, name: src.name, data: src.data, href: hrefs[a.id], w: src.w, h: src.h, scale: a.scale, dx: a.dx, dy: a.dy };
    };
    // A side was saved as a list of prints (older saves: one print or plain)
    const deco = (saved, side) => {
      if (!saved) return null;
      const list = Array.isArray(saved) ? saved : saved.key === 'plain' ? [] : [saved];
      return list.map(d => {
        const opt = optionsFor(side).find(o => o.key === d.key);
        if (!opt || opt.key === 'plain') return null;
        const p = { key: opt.key, method: opt.method, place: opt.place, art: d.art ? art(d.art) : null };
        if (isCustom(opt)) p.spot = Shirt.clampSpot(d.spot && isFinite(d.spot.cx) ? Object.assign({ cx: +d.spot.cx, cy: +d.spot.cy, w: +d.spot.w || 60 }, +d.spot.h > 0 ? { h: +d.spot.h } : {}) : freeSpot());
        return p;
      }).filter(Boolean).slice(0, MAX_PRINTS);
    };
    const item = x => {
      const product = products.find(p => p.id === x.product) || null;
      const color = C.colors.find(c => c.name === x.color) || null;
      const sizes = {};
      Object.keys(x.sizes || {}).forEach(k => {
        const q = Math.floor(Number(x.sizes[k]));
        if (q > 0 && (!product || product.sizes.some(z => z.size === k))) sizes[k] = q;
      });
      return { id: x.id, product, color, front: deco(x.front, 'front'), back: deco(x.back, 'back'), sizes };
    };
    // Skip anything the price list no longer has
    s.order.map(item)
      .filter(it => it.product && it.color && colorsFor(it.product).includes(it.color) && piecesOf(it) > 0)
      .forEach(it => { it.front = it.front || []; it.back = it.back || []; order.push(it); });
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
    if (side !== 'front' && side !== 'back') { box.hidden = true; box.innerHTML = ''; return; }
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
    flipped = side === 'back';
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
    const opt = optionsFor(side).find(o => o.key === (cur ? cur.method.id : 'dtf') + ':custom');
    list.push(makePrint(opt, null, list));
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
      `<div class="ss-head"><span>${esc(p.shortName || p.name)} · ${esc(color.name)}</span><span>${isWhite(color) ? 'White price' : 'Coloured price'}</span></div>` +
      `<ul class="ss-rows">` +
      p.sizes.map(s => {
        const q = draft.sizes[s.size] || 0;
        return `<li class="ss-row${q ? ' has' : ''}" data-size="${esc(s.size)}">` +
          `<span class="ss-size">${esc(s.size)}</span>` +
          `<span class="ss-dim">${s.width}×${s.length} in</span>` +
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
    if (foot) foot.textContent = n ? `${pcs(n)} pcs in this item · ${peso(retailOf(Object.assign({}, draft, { product: draftProduct(), color: draftColor() })))} before discount` : 'Type a number or use + and −.';
    renderShirt(false);
    renderSlip();
    renderStepCard();
  }

  // ---------------------------------------------------------------------------
  // The step tabs, the question and Back / Next
  // ---------------------------------------------------------------------------
  function stepValue(key) {
    if (key === 'product') return draft.product ? (draft.product.shortName || draft.product.name) : '';
    if (key === 'color') return draft.color ? draft.color.name : '';
    if (key === 'front' || key === 'back') {
      const list = draft[key];
      if (!list) return '';
      if (!list.length) return 'Plain';
      return list.length === 1 ? list[0].method.name : list.length + ' prints';
    }
    const n = piecesOf(draft);
    return n ? pcs(n) + ' pcs' : '';
  }

  function renderStepCard() {
    const step = STEPS[stepIndex];
    const showNotice = notice && stepIndex === 0;
    el.question.textContent = step.question;
    el.hint.textContent = showNotice ? notice : step.hint;
    el.hint.classList.toggle('notice', !!showNotice);
    el.steps.innerHTML = STEPS.map((s, i) => {
      const v = stepValue(s.key);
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
      el.next.textContent = 'Next: ' + STEPS[stepIndex + 1].label;
      el.next.disabled = false;
      el.next.classList.add('btn-ink');
      el.next.classList.remove('btn-red');
    }
  }

  function goTo(i, scroll) {
    if (i < 0 || i >= STEPS.length) return;
    stepIndex = i;
    if (STEPS[i].key === 'back') flipped = true;
    if (STEPS[i].key === 'front' || STEPS[i].key === 'color') flipped = false;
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
    if (step.key === 'front' || step.key === 'back') {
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
    if (step.key === 'back') flipped = true;
    if (step.key === 'front') flipped = false;

    renderShirt(true);
    renderSlip(step.key);
    renderStepCard();
    // A new shirt changes the colours on offer; otherwise just move the tick
    // (Front / Back: redraw too, the other cards preview the new print)
    if (step.key === 'product' || step.key === 'front' || step.key === 'back') renderOptions();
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
      ` The next shirt keeps the same prints (front: ${decoText(item.front)}; back: ${decoText(item.back)}). Change them at the Front and Back steps.`;
    flipped = false;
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
    draft = { product: it.product, color: it.color, front: clonePrints(it.front), back: clonePrints(it.back), sizes: Object.assign({}, it.sizes) };
    resetActive();
    notice = '';
    flipped = false;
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
    flipped = false;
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
    const opts = { front: decoDraw(draft.front), back: decoDraw(draft.back), handles: true };
    // the size tag on the custom spot being changed, e.g. "5.6 × 4.5 in"
    const tag = side => (_, i) => { const d = (draft[side] || [])[i]; if (!d) return ''; const m = measure(d, side, p); return `${in1(m.w)} × ${in1(m.h)} in`; };
    el.faceFront.innerHTML = Shirt.draw(Object.assign(look(p, draftColor(), 'front'), { active: activeIndex('front'), sizeText: tag('front') }, opts));
    el.faceBack.innerHTML = Shirt.draw(Object.assign(look(p, draftColor(), 'back'), { active: activeIndex('back'), sizeText: tag('back') }, opts));
  }

  function renderShirt(pop) {
    const p = draftProduct();
    const color = draftColor().hex;
    drawFaces();

    // A calm backdrop: a pale Jolly-blue tint behind light shirts, warm cream behind dark ones
    const stageColor = Shirt.isLight(color) ? '#E6EBF8' : '#F6ECDF';
    el.drop.parentElement.style.setProperty('--stage', stageColor);

    el.flipper.classList.toggle('flipped', flipped);
    el.showFront.setAttribute('aria-pressed', flipped ? 'false' : 'true');
    el.showBack.setAttribute('aria-pressed', flipped ? 'true' : 'false');
    renderArtBar();

    const bits = [p.shortName || p.name];
    if (draft.color) bits.push(draft.color.name);
    const side = flipped ? draft.back : draft.front;
    if (side) bits.push((flipped ? 'Back: ' : 'Front: ') + decoText(side, false, flipped ? 'back' : 'front'));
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
      if (!map.has(k)) map.set(k, { front: it.front, back: it.back, items: [] });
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
      ['product', 'Shirt', ...pick(draft.product, draft.product && (draft.product.shortName || draft.product.name), draftProduct().shortName || draftProduct().name)],
      ['color', 'Colour', ...pick(draft.color, draft.color && draft.color.name, draftColor().name)],
      ['front', 'Front', ...pick(draft.front, draft.front && decoText(draft.front, false, 'front'), 'Plain')],
      ['back', 'Back', ...pick(draft.back, draft.back && decoText(draft.back, false, 'back'), 'Plain')],
      ['sizes', 'Sizes', n ? sizeLine(Object.assign({}, draft, { product: draftProduct() })) : null, false],
    ];
    el.draftBox.innerHTML =
      (editingId
        ? `<p class="slip-label">Changing an item <button type="button" class="slip-cancel" data-cancel>Cancel</button></p>`
        : `<p class="slip-label">${order.length ? 'Next item' : 'Item 1'} <span>in progress</span></p>`) +
      `<dl class="slip-lines">` +
      rows.map(([k, label, val, dflt]) =>
        `<div class="line${val ? (dflt ? ' default' : ' filled') : ''}${k === justSet ? ' just' : ''}">` +
        `<dt><button type="button" data-step="${k}">${label}</button></dt><dd>${val ? esc(val) : '—'}</dd></div>`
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
      `<h3 class="design-head"><span>${designName(gi)}</span><span class="design-deco">Front: ${esc(decoText(g.front, true, 'front', g.items[0].product))}<br>Back: ${esc(decoText(g.back, true, 'back', g.items[0].product))}</span></h3>` +
      `<ul>` + g.items.map(it =>
        `<li class="oi${it.id === editingId ? ' editing' : ''}">` +
        `<span class="oi-dot" style="--sw:${it.color.hex}" aria-hidden="true"></span>` +
        `<span class="oi-main"><strong>${esc(it.product.shortName || it.product.name)}, ${esc(it.color.name)}</strong>` +
        `<span class="oi-sizes">${esc(sizeLine(it))}</span>` +
        `<span class="oi-acts">${it.id === editingId ? '<em>Being changed above</em>' : `<button type="button" data-edit="${it.id}">Edit</button>`}<button type="button" data-remove="${it.id}">Remove</button></span></span>` +
        `<span class="oi-num"><strong>${pcs(piecesOf(it))}</strong> pcs<br>${peso(retailOf(it))}</span>` +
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
    const decorated = all.some(it => it.front.length || it.back.length);
    const firstMin = Math.min.apply(null, products.map(p => (p.bulkDiscounts && p.bulkDiscounts.length ? p.bulkDiscounts[0].min : Infinity)));
    el.items.closest('.slip').classList.toggle('is-empty', total === 0);
    el.sumPcs.textContent = total ? pcs(total) : '—';
    el.sumRetail.textContent = total ? peso(retail) : '—';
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
    el.sumTotal.textContent = peso(retail - disc);
    el.sumDown.parentElement.hidden = !C.downpayment;
    el.sumDownLabel.textContent = `${C.downpayment}% downpayment`;
    el.sumDown.textContent = total && C.downpayment ? peso((retail - disc) * C.downpayment / 100) : '—';

    const dates = Array.from(new Set(order.concat([{ product: draftProduct() }]).map(it => it.product.effectivityDate).filter(Boolean)));
    let fine = dates.length ? `Prices effective ${dates.join(', ')}. ` : '';
    if (C.paymentTerms) fine += C.paymentTerms + ' ';
    if (decorated || (draft.front && draft.front.length) || (draft.back && draft.back.length)) fine += 'Prints and embroidery are quoted per design. ';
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
      if (g.front.length || g.back.length) out.push(`  Mockup with the placements: ${mockupLink(prod, g.items[0].color, g.front, g.back)}`);
      g.items.forEach(it => {
        out.push(`  - ${it.product.name}, ${it.color.name}: ${sizeLine(it)} (${pcs(piecesOf(it))} pcs, ${peso(retailOf(it))})`);
      });
      out.push('');
    });
    const total = order.reduce((a, it) => a + piecesOf(it), 0);
    const retail = order.reduce((a, it) => a + retailOf(it), 0);
    const ds = discounts(order).filter(d => d.tier);
    const disc = ds.reduce((a, d) => a + d.amount, 0);
    out.push(`Total: ${pcs(total)} pcs, ${peso(retail)} before discount`);
    ds.forEach(d => out.push(`Bulk discount, ${d.product.name}: ${peso(d.tier.off)} off each on ${pcs(d.pcs)} pcs (${tierText(d.tier)})`));
    if (disc) out.push(`Estimated total after discount: ${peso(retail - disc)}`);
    if (order.some(it => it.front.concat(it.back).some(isCustom))) {
      out.push('Own spots are measured on a size M and are approximate. I can send the mockup picture for the exact look.');
    }
    const names = [], ready = [];
    order.forEach(it => it.front.concat(it.back).forEach(d => {
      if (!d.art) return;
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
  const DEFAULT_PLACE = { front: 'dtf:front', back: 'dtf:back' };
  let artId = 1;
  const visibleSide = () => (flipped ? 'back' : 'front');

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
      list = [makePrint(optionsFor(side).find(o => o.key === DEFAULT_PLACE[side]) || optionsFor(side)[1], null, list)];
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
      : (art ? `Replace the ${side} design` : `Upload a ${side} design`);
    const sized = !!d && (isCustom(d) || !!art);
    $('#art-tools').hidden = !sized;
    $('#art-remove').hidden = !art;
    if (sized) $('#art-size').value = Math.round(isCustom(d) ? d.spot.w / SPOT_UNITS : art.scale * 100);
    // "Lock ratio" only matters for an own spot (corners can then stretch it)
    $('#art-lock-wrap').hidden = !(d && isCustom(d));
    if (d && isCustom(d)) $('#art-lock').checked = !d.spot.h;
    const step = side === 'front' ? 'Front' : 'Back';
    $('#art-hint').textContent = !d ? 'PNG with a clear background works best. Your file stays on your device.'
      : isCustom(d) ? `Drag the dashed box to put it anywhere, sleeves included. Drag a corner to resize it (untick Lock ratio to stretch it). ${d.method.name}: change the method at the ${step} step.`
      : art ? `Drag it on the shirt to move it. ${d.method.name}, ${d.place.name.toLowerCase()}: change the method or spot at the ${step} step.`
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
        if (!Shirt.onShirt(cx, cy)) { if (m.d.spot.h) m.d.spot.h = m.hPrev; return; }   // the middle must stay on the shirt
        m.hPrev = h;
        m.d.spot.w = w; m.d.spot.cx = cx; m.d.spot.cy = cy;
        drawFaces();
        $('#art-size').value = Math.round(w / SPOT_UNITS);
        renderMeasure();
        return;
      }
      if (isCustom(m.d)) {
        // off the shirt: the spot stays where it last was on it
        if (!Shirt.onShirt(m.start.cx + ux, m.start.cy + uy)) return;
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
    const face = side === 'front' ? el.faceFront : el.faceBack;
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
  const READY = C.readyDesigns || [];
  const BEST_ON = { light: 'Best on light shirts', dark: 'Best on dark shirts', any: 'Any shirt colour' };
  function openReadyCatalogue() {
    if (!READY.length) return;
    const tags = ['All'].concat(C.readyTags || []);
    const box = document.createElement('div');
    box.className = 'mock-view ready-view';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Ready designs');
    const card = d => `<li data-tag="${esc(d.tag)}"><button type="button" class="ready-card" data-code="${esc(d.code)}">` +
      `<span class="ready-art ready-${esc(d.bestOn)}"><img src="${esc(d.file)}" alt="" loading="lazy"></span>` +
      `<span class="ready-name">${esc(d.name)}</span>` +
      `<span class="ready-meta">${esc(d.code)} · ${(d.widthMm / 25.4).toFixed(1)} × ${(d.heightMm / 25.4).toFixed(1)} in · ${BEST_ON[d.bestOn] || ''}</span>` +
      `</button></li>`;
    box.innerHTML =
      `<div class="mock-card"><div class="mock-head"><h2>Pick a ready design</h2>` +
      `<button type="button" class="btn btn-paper" data-close>Close</button></div>` +
      `<p class="ready-sub">No artwork yet? Tap a design to put it on your ${visibleSide()}. You can still move and resize it.</p>` +
      `<div class="ready-tags" role="group" aria-label="Filter">${tags.map((t, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>` +
      `<ul class="ready-grid">${READY.map(card).join('')}</ul></div>`;
    document.body.appendChild(box);
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    box.addEventListener('click', e => {
      if (e.target === box || e.target.closest('[data-close]')) { close(); return; }
      const t = e.target.closest('.ready-tags [data-tag]');
      if (t) {
        box.querySelectorAll('.ready-tags .chip').forEach(c => c.classList.toggle('on', c === t));
        box.querySelectorAll('.ready-grid li').forEach(li => { li.hidden = t.dataset.tag !== 'All' && li.dataset.tag !== t.dataset.tag; });
        return;
      }
      const c = e.target.closest('.ready-card');
      if (c) { close(); pickReady(READY.find(r => r.code === c.dataset.code)); }
    });
    box.querySelector('[data-close]').focus();
  }

  async function pickReady(dz) {
    if (!dz) return;
    const side = visibleSide();
    const status = $('#art-status');
    let data = null;
    try { data = await dataUrl(dz.file); } catch (e) { /* the picture still shows from its file */ }
    const art = { id: artId++, name: `${dz.code} ${dz.name}`, ready: dz.code, src: dz.file, href: dz.file, data,
      w: dz.widthMm, h: dz.heightMm, scale: 1, dx: 0, dy: 0 };
    // Its real size on a size M, in shirt units (capped to the biggest spot)
    const prod = draftProduct();
    const wU = Math.min(100 * SPOT_UNITS, dz.widthMm / 25.4 / perUnit(prod));
    const hU = wU * dz.heightMm / dz.widthMm;
    let list = (draft[side] || []).slice();
    if (!list.length) {
      // nothing on this side yet: a DTG print in its own spot, centred.
      // Top: about 3 in under the front neckline (6 in below HPS), or
      // 3.5 in below HPS on the back (just under the back collar)
      const opt = optionsFor(side).find(o => o.key === 'dtg:custom') || optionsFor(side).find(isCustom);
      const p = makePrint(opt, null, list);
      p.spot = { cx: CENTRE_X, cy: HPS_Y + (side === 'front' ? 6 : 3.5) / perUnitDown(prod) + hU / 2, w: wU };
      list = [p];
      active[side] = 0;
      draft[side] = list;
    } else {
      const d = list[Math.max(0, Math.min(active[side], list.length - 1))];
      if (isCustom(d)) { d.spot = { cx: d.spot.cx, cy: d.spot.cy, w: wU }; Shirt.clampSpot(d.spot); }
    }
    setArt(side, art);
    // a gentle tip when the design and the shirt colour don't go together
    const light = Shirt.isLight(draftColor().hex);
    status.textContent = dz.bestOn === 'light' && !light ? `Tip: ${dz.name} is made for light shirts.`
      : dz.bestOn === 'dark' && light ? `Tip: ${dz.name} is made for dark shirts.` : '';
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
    const opts = { front: embed(draft.front), back: embed(draft.back), outline: true };
    const W = 1800, H = 1100;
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
    Promise.all([side('front'), side('back')])
      .then(([f, b]) => {
        ctx.drawImage(f, 80, 140, 800, 840);
        ctx.drawImage(b, 920, 140, 800, 840);
        ctx.fillStyle = '#D8022A';
        ctx.font = '900 64px Archivo, sans-serif';
        ctx.fillText('jolly', 80, 100);
        ctx.fillStyle = '#1E1E1E';
        ctx.font = '700 32px Archivo, sans-serif';
        ctx.fillText(`${p.name} · ${color.name}`, 260, 96);
        // A numbered list under each side, matching the tags on the prints
        ctx.font = '600 22px Archivo, sans-serif';
        [['front', 80], ['back', 920]].forEach(([s, x]) => {
          const list = draft[s] || [];
          if (!list.length) { ctx.fillText((s === 'front' ? 'Front' : 'Back') + ': plain', x, 1010); return; }
          list.forEach((d, i) => ctx.fillText(`${i + 1}. ${printText(d, false, s, p)}`, x, 1000 + i * 26, 800));
        });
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

  function mockupLink(product, color, front, back) {
    const side = list => (list || []).map(d => [
      d.key,
      d.spot ? [Math.round(d.spot.cx), Math.round(d.spot.cy), Math.round(d.spot.w)].concat(d.spot.h ? [Math.round(d.spot.h)] : []) : 0,
      d.art ? [r2(d.art.w / d.art.h), r2(d.art.scale), r2(d.art.dx), r2(d.art.dy), String(d.art.name).slice(0, 40)].concat(d.art.ready ? [d.art.ready] : []) : 0,
    ]);
    const code = b64(JSON.stringify({ p: product.id, c: color.name, f: side(front), b: side(back) }));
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
    const color = C.colors.find(c => c.name === m.c);
    if (!product || !color) return null;
    const side = (list, s) => (Array.isArray(list) ? list : []).slice(0, MAX_PRINTS).map(x => {
      const opt = optionsFor(s).find(o => o.key === x[0]);
      if (!opt || opt.key === 'plain') return null;
      const p = { key: opt.key, method: opt.method, place: opt.place, art: null };
      if (Array.isArray(x[2])) {
        const ratio = Math.max(0.1, Math.min(10, +x[2][0] || 1));
        p.art = { id: -1, name: String(x[2][4] || 'design'), href: DESIGN_BOX, data: DESIGN_BOX, w: ratio * 100, h: 100, scale: +x[2][1] || 1, dx: +x[2][2] || 0, dy: +x[2][3] || 0 };
        // a ready design from the catalogue: show the real picture
        const rd = x[2][5] && READY.find(r => r.code === x[2][5]);
        if (rd) Object.assign(p.art, { ready: rd.code, src: rd.file, href: rd.file, data: rd.file });
      }
      if (isCustom(opt)) p.spot = Shirt.clampSpot(Array.isArray(x[1]) ? Object.assign({ cx: +x[1][0], cy: +x[1][1], w: +x[1][2] || 60 }, +x[1][3] > 0 ? { h: +x[1][3] } : {}) : freeSpot());
      return p;
    }).filter(Boolean);
    return { product, color, front: side(m.f, 'front'), back: side(m.b, 'back') };
  }

  // The mockup page: both sides with numbered prints and a legend
  function showMockup(m) {
    const face = s => Shirt.labels(Shirt.draw(Object.assign(look(m.product, m.color, s), { front: decoDraw(m.front), back: decoDraw(m.back) })), decoDraw(m[s]));
    const legend = s => (m[s].length
      ? '<ol>' + m[s].map(d => `<li>${esc(printText(d, true, s, m.product))}</li>`).join('') + '</ol>'
      : '<p>Plain</p>');
    const box = document.createElement('div');
    box.className = 'mock-view';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Order mockup');
    box.innerHTML =
      `<div class="mock-card"><div class="mock-head"><h2>${esc(m.product.name)} · ${esc(m.color.name)}</h2>` +
      `<button type="button" class="btn btn-paper" data-close>Close</button></div>` +
      `<div class="mock-sides"><figure>${face('front')}<figcaption><strong>Front</strong>${legend('front')}</figcaption></figure>` +
      `<figure>${face('back')}<figcaption><strong>Back</strong>${legend('back')}</figcaption></figure></div>` +
      `<p class="mock-note">Placements as picked in the order builder. Own spots are measured on a size M. ` +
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
    el.back.addEventListener('click', () => goTo(stepIndex - 1));
    el.next.addEventListener('click', () => {
      if (STEPS[stepIndex].sheet) addToOrder();
      else goTo(stepIndex + 1, true);
    });
    el.showFront.addEventListener('click', () => { flipped = false; renderShirt(false); });
    el.showBack.addEventListener('click', () => { flipped = true; renderShirt(false); });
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
      $('#price-sub').textContent = `${prod.name}. ${prod.gsm} GSM, ${prod.fabric}. Retail price per piece.`;
      $('#price-groups').innerHTML =
        `<div class="pt-head" aria-hidden="true"><span>Size</span><span>Chest × length</span><span>White</span><span>Coloured</span></div>` +
        prod.sizes.map(s =>
          `<button type="button" class="price-row" data-size="${esc(s.size)}" aria-label="Size ${esc(s.size)}, ${s.width} by ${s.length} inches, ${peso(s.white)} white, ${peso(s.colored)} coloured. Build this shirt.">` +
          `<span class="pr-name">${esc(s.size)}</span><span class="pr-desc">${s.width} × ${s.length} in</span>` +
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
      $('#lineup-name').textContent = `${prod.name} · ${prod.line} · ${prod.gsm} GSM`;
      $('#lineup-desc').textContent = `${prod.fabric.charAt(0).toUpperCase() + prod.fabric.slice(1)}. Sizes ${prod.sizes[0].size} to ${prod.sizes[prod.sizes.length - 1].size}, from ${peso(lowest(prod))} a piece.`;
      $('#lineup-features').innerHTML = prod.features.map(f => `<li>${esc(f)}</li>`).join('');
      $('#swatch-name').textContent = color.name;
      $('#lineup-spec').setAttribute('href', prod.photo);
      tabs.querySelectorAll('[role=tab]').forEach(t => t.setAttribute('aria-selected', t.dataset.id === prod.id ? 'true' : 'false'));
      $('#swatches').innerHTML = list.map(c =>
        `<button type="button" role="radio" data-name="${esc(c.name)}" style="--sw:${c.hex}" aria-label="${esc(c.name)}" aria-checked="${c === color ? 'true' : 'false'}"></button>`
      ).join('');
      $('#swatches').querySelectorAll('[role=radio]').forEach(r => {
        r.addEventListener('click', () => { color = C.colors.find(c => c.name === r.dataset.name); draw(); });
        r.addEventListener('mouseenter', () => { $('#swatch-name').textContent = r.dataset.name; });
        r.addEventListener('mouseleave', () => { $('#swatch-name').textContent = color.name; });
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

    // Why
    $('#why-title').textContent = C.about.title;
    $('#why-desc').textContent = C.about.description;
    $('#facts').innerHTML = C.about.highlights.map(h =>
      `<li><span class="fig">${h.figure || ''}</span><span class="fig-title">${h.title}</span><span class="fig-desc">${h.description}</span></li>`
    ).join('');

    // Contact details (placeholders are hidden)
    const k = C.contact;
    const rows = [];
    if (isSet(k.phone)) rows.push(`<li><span>Phone</span><a href="tel:${k.phone.replace(/[^\d+]/g, '')}">${k.phone}</a></li>`);
    if (isSet(k.email)) rows.push(`<li><span>Email</span><a href="mailto:${k.email}">${k.email}</a></li>`);
    if (isSet(k.address)) rows.push(`<li><span>Address</span>${k.address}</li>`);
    if (isSet(k.businessHours)) rows.push(`<li><span>Hours</span>${k.businessHours}</li>`);
    $('#contact-list').innerHTML = rows.join('');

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
    if (isSet(k.email)) links.push(`<a href="mailto:${k.email}">${k.email}</a>`);
    social.innerHTML = links.length
      ? links.join('')
      : `<a href="#contact">Send us your order</a>`;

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
