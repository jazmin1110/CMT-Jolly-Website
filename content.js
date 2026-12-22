/**
 * ============================================================================
 * JOLLY WEBSITE - EDITABLE CONTENT FILE
 * ============================================================================
 *
 * This file holds ALL the words, prices and choices shown on the website.
 * Edit anything below without touching the other files.
 *
 * RULES:
 * 1. Keep the quotes (" ") around text.
 * 2. Keep the commas (,) at the end of lines.
 * 3. Prices are numbers only, no peso sign: 230, not ₱230.
 * 4. Save, then refresh the browser to see the change.
 *
 * Anything still written like "[THIS]" is a placeholder. The site hides
 * placeholders automatically, so it is safe to leave them until you have
 * the real details.
 *
 * Source for products, prices and colours: the Jolly Google Drive folder
 * (price lists effective October 10, 2026).
 * ============================================================================
 */

const SITE_CONTENT = {

  // ==========================================================================
  // BRAND
  // ==========================================================================
  brand: {
    name: "Jolly",
    // Big line on the first screen
    tagline: "Your everyday, made Jolly.",
    // One sentence under it
    description:
      "Premium cotton tees and polos from the Philippines. Build your order below: shirt, colour, front and back prints, sizes. Add as many items as you need.",
    // Logo file (leave "" to use the word "Jolly")
    logo: "assets/jolly/logo-96.png",
  },

  // ==========================================================================
  // CONTACT
  // ==========================================================================
  contact: {
    phone: "(+63) 917 815 3228",
    email: "apparel.cmt@gmail.com",
    address: "[YOUR BUSINESS ADDRESS]",   // not used now: see places below
    // Where to find us (same as the CMT site). Shown in "Send us your order"
    // and in the footer. Add or remove rows freely.
    places: [
      { label: "Plant & main office", address: "Purok 1, Brgy. Tiaong, Guiguinto, Bulacan" },
      { label: "Satellite store",     address: "158 Bisalao St., Bagbaguin, Valenzuela City" },
      { label: "Satellite store",     address: "Ground Floor, Century Park Hotel, P. Ocampo St., Malate, Manila 1004" },
    ],
    businessHours: "[YOUR BUSINESS HOURS]",
    facebook: "https://facebook.com/[YOUR-PAGE]",
    instagram: "https://instagram.com/[YOUR-HANDLE]",
    // Web3Forms access key for the email above (free at web3forms.com).
    // With a key, the inquiry form sends straight to the inbox.
    // Without one, it opens the customer's email app instead.
    web3formsKey: "b419163b-1f8b-4510-856c-e549118c9562",
  },

  // ==========================================================================
  // PRODUCTS
  // ==========================================================================
  // Each size has a price for WHITE shirts and a price for COLOURED shirts.
  // width and length are in inches.
  products: [
    {
      id: "tee",
      name: "Round Neck Tubular Tee",
      shortName: "Round neck tee",
      line: "Classics",
      shape: "tee",          // the drawing to use: "tee" or "polo"
      // Real photos of the blank shirt in every colour (front_<colour>.webp and
      // back_<colour>.webp, colour names written like "turtle-dove"). Leave ""
      // to use the drawing instead.
      photos: "assets/tee",
      // Where the photo's sizes sit, so the inch readout matches size M
      // (21 in wide, 27 in long): body 234 units across, 304 units from the
      // shoulder top (HPS) to the hem. The side view photo is drawn bigger
      // (376 units for the same length).
      scale: { hps: 28, downUnits: 304, acrossUnits: 234, sideDownUnits: 376 },
      // Which sides can be decorated: "side" adds the Side step (left sleeve)
      // and a side view (side_<colour>.webp photos)
      views: ["front", "back", "side"],
      gsm: 195,
      fabric: "100% premium compact siro cotton, single jersey, seamless tubular body",
      features: [
        "Semi-mercerized for colour vibrancy and colour fastness",
        "Ribbed collar with high-density stitching that holds its shape",
        "Shoulder-to-shoulder taping",
        "Double-needle stitching on sleeves and hem",
        "Pre-shrunk, smooth and soft to the touch",
      ],
      photo: "assets/jolly/tee-catalogue.jpg",
      // Bulk discount from this shirt's price list: pesos off per piece,
      // counted on all pieces of this shirt in the order
      bulkDiscounts: [
        { min: 6,    max: 119,  off: 10 },
        { min: 120,  max: 599,  off: 15 },
        { min: 600,  max: 1199, off: 20 },
        { min: 1200, max: null, off: 25 },
      ],
      effectivityDate: "October 10, 2026",
      sizes: [
        { size: "XS",  width: 19, length: 25, white: 230, colored: 260 },
        { size: "S",   width: 20, length: 26, white: 235, colored: 265 },
        { size: "M",   width: 21, length: 27, white: 240, colored: 270 },
        { size: "L",   width: 22, length: 28, white: 245, colored: 275 },
        { size: "XL",  width: 23, length: 29, white: 255, colored: 285 },
        { size: "2XL", width: 24, length: 30, white: 275, colored: 315 },
        { size: "3XL", width: 25, length: 32, white: 295, colored: 335 },
      ],
      // Colour names from the list below. Leave [] to offer every colour.
      colors: [],
    },
    {
      id: "oversized",
      name: "Round Neck Oversized Tee",
      shortName: "Oversized tee",
      line: "Classics",
      // Its own outline in shirt.js (wide body, dropped shoulders)
      shape: "oversized",
      // Front and back photos only (no side view yet)
      photos: "assets/oversized",
      views: ["front", "back"],
      // Where the photo's sizes sit, so the inch readout matches size M
      // (22 in wide, 28 in long): body 250 units across, 319 units from the
      // shoulder top (HPS) to the hem
      scale: { hps: 28, downUnits: 319, acrossUnits: 250 },
      gsm: 220,
      fabric: "100% pure cotton, single jersey, oversized fit",
      features: [
        "Heavier 220 GSM cotton for a thick, boxy drape",
        "Dropped shoulders and wider body for a relaxed fit",
        "Ribbed round collar",
      ],
      photo: "assets/jolly/oversized-price-list.jpg",
      // From the Oversized price list (effective December 21, 2026)
      bulkDiscounts: [
        { min: 6,    max: 119,  off: 10 },
        { min: 120,  max: 599,  off: 15 },
        { min: 600,  max: 1199, off: 20 },
        { min: 1200, max: null, off: 25 },
      ],
      effectivityDate: "December 21, 2026",
      sizes: [
        { size: "S",   width: 21, length: 27, white: 240, colored: 270 },
        { size: "M",   width: 22, length: 28, white: 245, colored: 275 },
        { size: "L",   width: 23, length: 28, white: 250, colored: 280 },
        { size: "XL",  width: 24, length: 29, white: 260, colored: 290 },
        { size: "2XL", width: 25, length: 29, white: 280, colored: 320 },
      ],
      colors: [],
    },
    {
      id: "polo",
      name: "Pique Polo Shirt",
      shortName: "Pique polo",
      line: "Classics",
      shape: "polo",
      photos: "assets/polo",
      views: ["front", "back", "side"],
      // How the polo photos are framed, for the measurements (you should not
      // need to change this): shoulder top at y 44.7, 326 units to the hem,
      // 225 units across the chest
      scale: { hps: 44.7, downUnits: 326, acrossUnits: 225 },
      // The polo sleeve sits in a different spot on its side photo
      placements: { side: [{ id: "polo-sleeve", name: "Left sleeve" }], right: [{ id: "polo-sleeve-r", name: "Right sleeve" }] },
      gsm: 235,
      fabric: "100% premium compact siro cotton pique",
      features: [
        "Flat-knit collar and cuffs",
        "3-button placket, tightly stitched for durability",
        "Shoulder-to-shoulder taping",
        "Semi-mercerized for colour vibrancy and colour fastness",
        "Double-needle stitching on sleeves and hem, pre-shrunk",
      ],
      photo: "assets/jolly/polo-catalogue.jpg",
      // Bulk discount from this shirt's price list: pesos off per piece,
      // counted on all pieces of this shirt in the order
      bulkDiscounts: [
        { min: 6,    max: 119,  off: 10 },
        { min: 120,  max: 599,  off: 15 },
        { min: 600,  max: 1199, off: 20 },
        { min: 1200, max: null, off: 25 },
      ],
      effectivityDate: "October 10, 2026",
      sizes: [
        { size: "XS",  width: 19, length: 28, white: 300, colored: 335 },
        { size: "S",   width: 20, length: 29, white: 310, colored: 340 },
        { size: "M",   width: 21, length: 30, white: 315, colored: 345 },
        { size: "L",   width: 22, length: 31, white: 320, colored: 350 },
        { size: "XL",  width: 24, length: 32, white: 335, colored: 365 },
        { size: "2XL", width: 26, length: 33, white: 360, colored: 390 },
      ],
      // The Drive price list only says "white" and "coloured" for the polo.
      // List the polo's colours here when there is a polo colour card. [] = every colour.
      colors: [],
    },
    {
      // A plain cap like the Ducks cap, for embroidery.
      // PRICE NOT SET YET: white/colored null = "price on request" (quoted).
      // Put the peso prices in when they are set.
      id: "cap",
      name: "Plain Dad Cap",
      shortName: "Cap",
      line: "Accessories",
      shape: "cap",
      photos: "assets/cap",
      views: ["front", "back", "side"],
      sideLabel: "left side of the cap",
      fabric: "plain cotton twill dad cap, 6 panels, curved brim, adjustable strap",
      features: [
        "Embroidery on the front, the back (above the strap) or the side",
        "Low profile, soft crown, curved brim",
        "Adjustable strap with a metal buckle, one size fits most",
      ],
      photo: "",
      // About 7.5 in across the front of the cap on the photo (for the
      // measurements under the cap; approximate)
      scale: { inPerUnit: 0.0288 },
      methods: ["embroidery"],
      placements: {
        front: [{ id: "cap-front", name: "Front panel" }],
        back: [{ id: "cap-back", name: "Back, above the strap" }],
        side: [{ id: "cap-side", name: "Left side" }],
        right: [{ id: "cap-side-r", name: "Right side" }],
      },
      sizes: [
        { size: "One size", note: "Adjustable strap", white: null, colored: null },
      ],
      // Colours for now (more later); names from the colour lists below
      colors: ["White", "Black", "Navy", "Dark Green", "Dark Red"],
    },
    {
      // A canvas boat tote like the Ducks tote: natural canvas body, with the
      // handles and the base in a colour. The colour picked = the handles + base.
      // PRICE NOT SET YET (null = "price on request").
      id: "tote",
      name: "Canvas Boat Tote",
      shortName: "Tote bag",
      line: "Accessories",
      shape: "tote",
      photos: "assets/tote",
      views: ["front", "back"],
      fabric: "natural cotton canvas tote with coloured handles and base",
      features: [
        "Natural canvas body with a front pocket between the handles; and base in the colour you pick",
        "Print or embroider the front, the back, or both",
      ],
      colorQuestion: "Pick the handle and base colour",
      bodyColor: "#EEE6D3",   // the natural canvas the prints sit on
      colorWord: "handles and base",   // the email says e.g. "Navy handles and base"
      colorHint: "The bag itself stays natural canvas; the handles and the base come in this colour.",
      photo: "",
      // The bag is taken as about 15 in wide on the photo (approximate;
      // change when the real size is known). Measured down from the top edge.
      scale: { inPerUnit: 0.0517, top: 167, from: "the top of the bag" },
      placements: {
        front: [{ id: "tote-front", name: "Front pocket, between the handles" }],
        back: [{ id: "tote-back", name: "Centre back, between the handles" }],
      },
      sizes: [
        { size: "One size", note: "Standard tote", white: null, colored: null },
      ],
      colors: ["White", "Black", "Navy", "Dark Green", "Dark Red"],
    },
  ],

  // Payment terms are not on the Drive price lists yet. Add them here when
  // they are set (e.g. "30% downpayment, full payment upon delivery."), and
  // set downpayment to the percentage (e.g. 30) to show it on the order slip.
  paymentTerms: "",
  downpayment: 0,
  priceNote: "All prices are subject to change without prior notice.",

  // ==========================================================================
  // COLOURS (the Jolly Color Collection)
  // ==========================================================================
  // name = what customers see, hex = the colour of the drawing.
  // name = our Jolly colour name (also used in photo file names, keep it).
  // plain = the everyday name customers know. The site shows "Plain (Jolly)",
  // e.g. "Cream (Turtle Dove)". White and Black need no plain name.
  // Shown beside the colour picker, the swatches and every mockup.
  colorNote: "Colours may vary slightly from photos due to lighting and screen settings. Mockups are for reference.",
  colors: [
    { name: "White",         hex: "#F4F2EE" },
    { name: "Turtle Dove", plain: "Cream",   hex: "#E2D3B8" },
    { name: "Gargoyle", plain: "Charcoal Gray",      hex: "#58534F" },
    { name: "Cork", plain: "Brown",          hex: "#5E3F2D" },
    { name: "Estate Blue", plain: "Navy Blue",   hex: "#18204F" },
    { name: "Snorkel Blue", plain: "Royal Blue",  hex: "#0C3DB4" },
    { name: "Pastel Yellow", plain: "Light Yellow", hex: "#F5DF66" },
    { name: "First Blush", plain: "Pink",   hex: "#F5A2AD" },
    { name: "True Red", plain: "Red",      hex: "#B0121F" },
    { name: "Jolly Green", plain: "Green",   hex: "#0B6B2C" },
    { name: "Black",         hex: "#161517" },
  ],
  // Extra colours that only some items come in (caps and totes for now).
  // An item lists the colours it has in its own "colors".
  extraColors: [
    { name: "Navy",       hex: "#212842" },
    { name: "Dark Green", hex: "#1E3E2C" },
    { name: "Dark Red",   hex: "#681A22" },
  ],

  // ==========================================================================
  // CUSTOM PRINTS & EMBROIDERY
  // ==========================================================================
  // The front and the back are decorated separately, so methods can be
  // mixed: DTF on the front and embroidery on the back, for example.
  customServices: {
    title: "Custom prints & embroidery",
    description:
      "Decorate the front and the back separately, and mix the methods: a DTF print on the front with an embroidered logo on the back, or DTG on both. Send us the artwork and we quote the decoration per piece.",
    // id must stay "dtf", "dtg" or "embroidery" (it picks the drawing)
    methods: [
      { id: "dtf",        name: "DTF",        long: "Direct-to-film print", note: "Bright full colour on any shirt colour, light or dark" },
      { id: "dtg",        name: "DTG",        long: "Direct-to-garment print", note: "Photo detail printed straight into the cotton, soft to the touch" },
      { id: "embroidery", name: "Embroidery", long: "Embroidery", note: "Stitched logos that last, best for uniforms and polos" },
    ],
    // Where a decoration can sit on each side
    placements: {
      front: [
        { id: "chest", name: "Left chest" },
        { id: "front", name: "Full front" },
      ],
      back: [
        { id: "nape", name: "Upper back" },
        { id: "back", name: "Full back" },
      ],
      side: [
        { id: "sleeve", name: "Left sleeve" },
      ],
      right: [
        { id: "sleeve-r", name: "Right sleeve" },
      ],
    },
  },

  // ==========================================================================
  // MADE WITH JOLLY (real orders, shown under the order builder)
  // ==========================================================================
  // One card per past order. Photo goes in assets/work/. NEVER put player or
  // staff names here: the client only allowed the team name.
  madeWithJolly: {
    title: "Made with Jolly",
    description: "Real orders, printed on our tees. Yours could be next.",
    items: [
      {
        photo: "assets/work/rise-team.webp",
        alt: "A basketball team in white Jolly tees with a full-colour 4-peat champion print, posing in their office",
        client: "Absolute Sales Corp's Basketball Team",
        what: "35 white Jolly round-neck tees · full-colour DTG print, front and back",
        note: "Made for their 4-peat championship party.",
      },
    ],
  },

  // ==========================================================================
  // WHY JOLLY
  // ==========================================================================
  about: {
    title: "Why Jolly",
    description:
      "Everyday shirts, made properly: premium compact siro cotton, finished the way good shirts should be, in eleven colours.",
    highlights: [
      {
        figure: "11",
        title: "colours",
        description: "From White and Cream (Turtle Dove) to Red (True Red) and Green (Jolly Green).",
      },
      {
        figure: "195",
        title: "GSM single jersey tee",
        description: "A seamless tubular body. The pique polo is a heavier 235 GSM.",
      },
      {
        figure: "100%",
        title: "premium compact siro cotton",
        description: "Semi-mercerized for colour that stays bright, and pre-shrunk.",
      },
      {
        figure: "₱25",
        title: "off every piece at 1,200+",
        description: "Bulk discounts start at just 6 pieces.",
      },
    ],
  },

  // ==========================================================================
  // CUSTOM EMBROIDERED TEXT (the "Your text" tab in Pick a ready design)
  // ==========================================================================
  // One line of text in one thread colour. Fonts are Google Fonts (family =
  // the exact Google Fonts name, weight = the weight to use).
  embroideryText: {
    maxChars: 24,
    note: "Embroidered in one thread colour. Extra lines or colours: tell us in the message and we include them in the quote.",
    printNote: "Printed in one ink colour. Extra lines or colours: tell us in the message and we include them in the quote.",
    fonts: [
      { name: "Block",      family: "Archivo Black",    weight: 400 },
      { name: "Varsity",    family: "Graduate",         weight: 400 },
      { name: "Script",     family: "Pacifico",         weight: 400 },
      { name: "Handwritten", family: "Dancing Script",  weight: 700 },
      { name: "Serif",      family: "DM Serif Display", weight: 400 },
      { name: "Rounded",    family: "Fredoka",          weight: 600 },
      { name: "Retro",      family: "Bungee",           weight: 400 },
      { name: "Typewriter", family: "Courier Prime",    weight: 700 },
    ],
    // Thread colours on offer (names are what the email says)
    threads: [
      { name: "White",      hex: "#F7F7F5" },
      { name: "Black",      hex: "#161616" },
      { name: "Jolly Red",  hex: "#D8022A" },
      { name: "Maroon",     hex: "#6B1A22" },
      { name: "Orange",     hex: "#F07A1A" },
      { name: "Yellow",     hex: "#F8C81C" },
      { name: "Gold",       hex: "#C9A227" },
      { name: "Cream",      hex: "#F1E4C3" },
      { name: "Pink",       hex: "#F29BB5" },
      { name: "Purple",     hex: "#6A3FA0" },
      { name: "Sky Blue",   hex: "#7EC8E3" },
      { name: "Royal Blue", hex: "#1F4FBF" },
      { name: "Navy",       hex: "#1C2541" },
      { name: "Kelly Green", hex: "#1E8C45" },
      { name: "Forest Green", hex: "#1E3E2C" },
      { name: "Grey",       hex: "#9A9A9A" },
    ],
  },

  // ==========================================================================
  // EMBROIDERY ICONS (the "Embroidery icons" tab of the ready catalogue)
  // Small stitched icons, Jolly's own art. They always go on as embroidery.
  //   code / name / file: same as the ready designs (pictures in assets/embroidery/)
  //   widthMm / heightMm: the stitched size (about 2.5 in)
  // To add an icon: put its picture in assets/embroidery/ and copy a line.
  // ==========================================================================
  embroideryIcons: [
    { code: "EI-01", name: "Smiling sun", file: "assets/embroidery/ei-01.webp", widthMm: 63, heightMm: 64 },
    { code: "EI-02", name: "Palm tree", file: "assets/embroidery/ei-02.webp", widthMm: 62, heightMm: 64 },
    { code: "EI-03", name: "Mango", file: "assets/embroidery/ei-03.webp", widthMm: 63, heightMm: 64 },
    { code: "EI-04", name: "Heart", file: "assets/embroidery/ei-04.webp", widthMm: 64, heightMm: 58 },
    { code: "EI-05", name: "Star", file: "assets/embroidery/ei-05.webp", widthMm: 64, heightMm: 62 },
    { code: "EI-06", name: "Coffee", file: "assets/embroidery/ei-06.webp", widthMm: 50, heightMm: 64 },
    { code: "EI-07", name: "Cat", file: "assets/embroidery/ei-07.webp", widthMm: 64, heightMm: 55 },
    { code: "EI-08", name: "Wave", file: "assets/embroidery/ei-08.webp", widthMm: 64, heightMm: 51 },
    { code: "EI-09", name: "Mountains", file: "assets/embroidery/ei-09.webp", widthMm: 64, heightMm: 53 },
    { code: "EI-10", name: "Sampaguita", file: "assets/embroidery/ei-10.webp", widthMm: 64, heightMm: 59 },
    { code: "EI-11", name: "Peace sign", file: "assets/embroidery/ei-11.webp", widthMm: 41, heightMm: 64 },
    { code: "EI-12", name: "Lightning", file: "assets/embroidery/ei-12.webp", widthMm: 40, heightMm: 64 },
  ],

  // ==========================================================================
  // READY DESIGNS (the "Pick a ready design" catalogue in the builder)
  // For customers who don't have their own artwork yet.
  //   code:  the Jolly design code (shows in the order email)
  //   name:  the name customers see
  //   file:  the picture in assets/designs/ (transparent WEBP)
  //   widthMm / heightMm: the real print size
  //   tag:   which filter it shows under (must match one in readyTags)
  //   bestOn: "light" (dark ink, for light shirts), "dark" (light ink, for
  //           dark shirts) or "any"
  // To add a design: put its picture in assets/designs/ and copy a line.
  // ==========================================================================
  readyTags: ["Funny", "Pinoy", "Graphic"],
  readyDesigns: [
    { code: "JP-7",  name: "Adulting",                          file: "assets/designs/jp-7.webp",  widthMm: 230, heightMm: 297, tag: "Graphic", bestOn: "light" },
    { code: "JP-33", name: "Beergetarian",                      file: "assets/designs/jp-33.webp", widthMm: 270, heightMm: 150, tag: "Graphic", bestOn: "dark" },
    { code: "JP-35", name: "Snooze",                            file: "assets/designs/jp-35.webp", widthMm: 239, heightMm: 107, tag: "Graphic", bestOn: "any" },
    { code: "JP-29", name: "Smoke",                             file: "assets/designs/jp-29.webp", widthMm: 224, heightMm: 147, tag: "Graphic", bestOn: "any" },
    { code: "JP-30", name: "Break",                             file: "assets/designs/jp-30.webp", widthMm: 240, heightMm: 127, tag: "Graphic", bestOn: "any" },
    { code: "JP-12", name: "Certified overthinker",             file: "assets/designs/jp-12.webp", widthMm: 260, heightMm: 113, tag: "Funny",   bestOn: "light" },
    { code: "JP-43", name: "Overstimulated",                    file: "assets/designs/jp-43.webp", widthMm: 250, heightMm: 36,  tag: "Funny",   bestOn: "light" },
    { code: "JP-22", name: "If you think I'm short (patience)", file: "assets/designs/jp-22.webp", widthMm: 250, heightMm: 126, tag: "Funny",   bestOn: "light" },
    { code: "JP-18", name: "Undiagnosed (vibes)",               file: "assets/designs/jp-18.webp", widthMm: 250, heightMm: 56,  tag: "Funny",   bestOn: "light" },
    { code: "JP-20", name: "Undiagnosed (ain't right)",         file: "assets/designs/jp-20.webp", widthMm: 250, heightMm: 83,  tag: "Funny",   bestOn: "light" },
    { code: "JP-21", name: "Undiagnosed (the signs)",           file: "assets/designs/jp-21.webp", widthMm: 260, heightMm: 61,  tag: "Funny",   bestOn: "light" },
    { code: "JP-11", name: "Sinigang is always the answer",     file: "assets/designs/jp-11.webp", widthMm: 260, heightMm: 105, tag: "Pinoy",   bestOn: "light" },
    { code: "JP-19", name: "If you think I'm short (sweldo)",   file: "assets/designs/jp-19.webp", widthMm: 250, heightMm: 128, tag: "Pinoy",   bestOn: "light" },
    { code: "JP-17", name: "Undiagnosed (pero may kutob)",      file: "assets/designs/jp-17.webp", widthMm: 250, heightMm: 59,  tag: "Pinoy",   bestOn: "light" },
  ],

  // ==========================================================================
  // FOOTER
  // ==========================================================================
  footer: {
    statement: "Premium cotton tees and polos, from six pieces to thousands.",
    copyrightText: "Jolly Philippines. All rights reserved.",
  },
};
