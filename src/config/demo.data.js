/**
 * ============================================================================
 *  DUMMY DATA — the shop the app shows when there is no API
 * ============================================================================
 *
 *  This file is not attached to any API. Nothing here is fetched, seeded or
 *  synchronised: it is plain data, compiled into the app, used only when a
 *  request to the backend does not come back. The moment a real API answers,
 *  every value below is ignored.
 *
 *  So this is the file to edit when you want the demo shop to look like your
 *  shop — the pieces, their prices, their photographs.
 *
 *  ---------------------------------------------------------------------------
 *  HOW THE APP CHOOSES
 *  ---------------------------------------------------------------------------
 *    1. Ask the API.
 *    2. Got an answer?          use it, ignore this file.
 *    3. Nothing came back?      serve the data below.
 *
 *  Set VITE_API_BASE_URL and a real backend always wins. With no backend the
 *  storefront runs entirely on this file, and a small "Demo data" badge appears
 *  bottom-left so you can tell the two apart at a glance.
 *
 *  ---------------------------------------------------------------------------
 *  IMAGES — LOCAL FILES OR REMOTE LINKS
 *  ---------------------------------------------------------------------------
 *  Every image value accepts either form, and you can mix them freely:
 *
 *    Local file    'media/royal-necklace-1.jpg'   ->  public/media/royal-necklace-1.jpg
 *    Root-local    '/media/royal-necklace-1.jpg'  ->  the same thing, explicit
 *    Remote link   'https://cdn.example.com/royal.jpg'
 *    Inline        'data:image/png;base64,...'
 *
 *  TO USE YOUR OWN PHOTOGRAPHS
 *    1. Drop the files into  public/media/
 *    2. Point a gallery below at them, first image is the cover:
 *
 *         export const IMAGES_GOLD_NECKLACE = [
 *           'media/royal-necklace-1.jpg',
 *           'media/royal-necklace-2.jpg',
 *         ];
 *
 *  Relative paths are resolved through MEDIA_BASE_PATH in site.config.js, so
 *  moving everything to a CDN later is still a one-line change.
 * ============================================================================
 */

/* ========================================================================== */
/*  1. PHOTOGRAPHY                                                             */
/* ========================================================================== */
/*  Each const is one gallery. The first image is the cover shown on cards.     */
/*  Products in section 3 pick a gallery by name via `imageKey`.                */

const unsplash = (id, w = 1400) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const IMAGES_GOLD_NECKLACE = [
  unsplash('1599643478518-a784e5dc4c8f'),
  unsplash('1611652022419-a9419f74343d'),
  unsplash('1601121141461-9d6647bca1ed'),
];

export const IMAGES_GOLD_BANGLE = [
  unsplash('1602173574767-37ac01994b2a'),
  unsplash('1610694955371-d4a3e0f4182c'),
  unsplash('1596944924616-7b38e7cfac36'),
];

export const IMAGES_GOLD_EARRING = [
  unsplash('1635767798638-3e25273a8236'),
  unsplash('1573408301185-9146fe634ad0'),
  unsplash('1617038220319-276d3cfab638'),
];

export const IMAGES_GOLD_RING = [
  unsplash('1605100804763-247f67b3557e'),
  unsplash('1596944946066-ad1d7c8b3ae1'),
  unsplash('1515562141207-7a88fb7ce338'),
];

/* The silver galleries below are photographs Unsplash describes as silver
   pieces, so the silver collection actually reads as silver rather than
   borrowing the gold shots. */

export const IMAGES_SILVER_CHAIN = [
  unsplash('1588444968576-f8fe92ce56fd'),   // silver necklace with heart pendant
  unsplash('1625627796701-e3c0911b89f3'),   // silver beaded necklace on black textile
  unsplash('1636103952204-0b738c225264'),   // silver tree-of-life pendant on a chain
];

export const IMAGES_SILVER_BRACELET = [
  unsplash('1605884878538-6468614df578'),   // silver chain-link bracelet on white
  unsplash('1651395835317-d2868e8ebcac'),   // bracelet, close up
  unsplash('1639065643006-e217c4fee12e'),   // diamond-set bracelet on black
];

export const IMAGES_SILVER_RING = [
  unsplash('1550368566-f9cc32d7392d'),      // silver-coloured rings
  unsplash('1620968867360-5cda83d2bffd'),   // silver ring on wood
  unsplash('1583937443566-6fe1a1c6e400'),   // silver diamond-studded ring on black
];

export const IMAGES_DIAMOND_RING = [
  unsplash('1605100804763-247f67b3557e'),
  unsplash('1567696911980-2eed69a46042'),
  unsplash('1515562141207-7a88fb7ce338'),
];

export const IMAGES_DIAMOND_NECKLACE = [
  unsplash('1573408301185-9146fe634ad0'),
  unsplash('1611652022419-a9419f74343d'),
  unsplash('1599643478518-a784e5dc4c8f'),
];

export const IMAGES_DIAMOND_EARRING = [
  unsplash('1635767798638-3e25273a8236'),
  unsplash('1617038220319-276d3cfab638'),
  unsplash('1596944924616-7b38e7cfac36'),
];

/**
 * The lookup a product's `imageKey` resolves against. Add your own keys here
 * and reference them from the catalogue below.
 */
export const DEMO_GALLERIES = {
  goldNecklace: IMAGES_GOLD_NECKLACE,
  goldBangle: IMAGES_GOLD_BANGLE,
  goldEarring: IMAGES_GOLD_EARRING,
  goldRing: IMAGES_GOLD_RING,
  silverChain: IMAGES_SILVER_CHAIN,
  silverBracelet: IMAGES_SILVER_BRACELET,
  silverRing: IMAGES_SILVER_RING,
  diamondRing: IMAGES_DIAMOND_RING,
  diamondNecklace: IMAGES_DIAMOND_NECKLACE,
  diamondEarring: IMAGES_DIAMOND_EARRING,
};

/* ========================================================================== */
/*  2. STOCK                                                                   */
/* ========================================================================== */

/** Opening quantities. One-of-a-kind pieces get a much smaller ceiling. */
export const DEMO_STOCK = { uniquePiece: 10, standard: 16 };

/** How many days of sales history the console fabricates. */
export const DEMO_SALES_HISTORY_DAYS = 45;

/* ========================================================================== */
/*  3. THE CATALOGUE                                                           */
/* ========================================================================== */
/*  Add, remove or rewrite these freely. Every field is optional except name,    */
/*  sku, category, material, purity and netWeight — prices are computed from      */
/*  weight and the metal rates, exactly as the real pricing engine does, so       */
/*  you never type a total by hand.                                              */
/*                                                                              */
/*    category      'gold' | 'silver' | 'diamond'   (drives the storefront theme) */
/*    imageKey      a key from DEMO_GALLERIES above                              */
/*    makingCharge  Method: 'fixed' | 'per_gram' | 'percentage'                   */
/*    discount      Method: 'percentage' | 'fixed' | 'making_percentage'          */
/*    featured      true  -> appears in the featured rows on the homepage         */
/*    uniquePieces  true  -> treated as one-of-a-kind, stock stays at 1–2         */

export const DEMO_PRODUCTS = [
    {
      name: 'Royal Heritage Necklace', sku: 'AU-NK-1001', category: 'gold', productType: 'Necklace',
      collectionName: 'Heritage', material: 'gold', purity: '22K', imageKey: 'goldNecklace',
      grossWeight: 19.8, netWeight: 18.42, stoneWeight: 1.38,
      stoneDetails: 'Uncut polki accents, 0.42 ct total',
      makingChargeMethod: 'fixed', makingChargeValue: 18500, stoneCharge: 24000, hallmarkCharge: 45,
      discountEnabled: true, discountMethod: 'fixed', discountValue: 5000,
      gstRate: 3, costPrice: 96000, minStockLevel: 2, featured: true, uniquePieces: true, size: '16 in',
      shortDescription: 'A ceremonial bridal necklace in hand-drawn 22K gold.',
      description: 'Seventy hours at the bench. The Royal Heritage necklace revives a Thanjavur temple motif in hand-drawn 22K gold, each floret raised from a single sheet and set with uncut polki. The clasp is hidden beneath the final motif so the line of the piece is never broken.',
    },
    {
      name: 'Meenakari Peacock Bangle', sku: 'AU-BG-1002', category: 'gold', productType: 'Bangle',
      collectionName: 'Heritage', material: 'gold', purity: '22K', imageKey: 'goldBangle',
      grossWeight: 12.6, netWeight: 12.6, stoneWeight: 0,
      makingChargeMethod: 'per_gram', makingChargeValue: 640, hallmarkCharge: 45,
      discountEnabled: true, discountMethod: 'making_percentage', discountValue: 40,
      gstRate: 3, costPrice: 68000, minStockLevel: 3, featured: true, size: '2.6 in',
      shortDescription: 'Enamelled peacock bangle finished in jewel-tone meenakari.',
      description: 'Fired five times to build the meenakari enamel, this bangle carries a peacock in full display around its circumference. The reverse is left plain and polished so it sits comfortably against the wrist.',
    },
    {
      name: 'Kundan Drop Earrings', sku: 'AU-ER-1003', category: 'gold', productType: 'Earrings',
      collectionName: 'Heritage', material: 'gold', purity: '22K', imageKey: 'goldEarring',
      grossWeight: 8.9, netWeight: 7.8, stoneWeight: 1.1,
      stoneDetails: 'Kundan polki, pearl drops',
      makingChargeMethod: 'percentage', makingChargeValue: 12, stoneCharge: 14500, hallmarkCharge: 45,
      gstRate: 3, costPrice: 52000, minStockLevel: 4, featured: false,
      shortDescription: 'Kundan chandbali with freshwater pearl drops.',
      description: 'The chandbali silhouette, softened. Kundan stones are set in lac behind hand-cut gold foils, and the pearl fringe is knotted individually so each drop moves on its own.',
    },
    {
      name: 'Solitaire Halo Ring', sku: 'AU-DR-2001', category: 'diamond', productType: 'Ring',
      collectionName: 'Brilliance', material: 'gold', purity: '18K', imageKey: 'diamondRing',
      grossWeight: 4.2, netWeight: 3.6, stoneWeight: 0.6,
      diamondCarat: 1.05, diamondClarity: 'VS1', diamondColor: 'F', diamondCut: 'Round Brilliant',
      stoneDetails: '1.05 ct centre, F/VS1, IGI certified · 0.32 ct halo',
      makingChargeMethod: 'fixed', makingChargeValue: 22000, stoneCharge: 385000, hallmarkCharge: 45,
      discountEnabled: true, discountMethod: 'percentage', discountValue: 5,
      gstRate: 3, costPrice: 348000, minStockLevel: 1, featured: true, uniquePieces: true, size: 'US 6',
      shortDescription: 'A 1.05 ct F/VS1 round brilliant in a knife-edge halo.',
      description: 'An IGI-certified 1.05 ct round brilliant, F colour and VS1 clarity, held in six claws above a knife-edge shank. The halo is set with 0.32 ct of matched melee, each stone individually bright-cut so light re-enters the centre stone from below.',
    },
    {
      name: 'Riviera Line Necklace', sku: 'AU-DN-2002', category: 'diamond', productType: 'Necklace',
      collectionName: 'Brilliance', material: 'gold', purity: '18K', imageKey: 'diamondNecklace',
      grossWeight: 16.4, netWeight: 12.9, stoneWeight: 3.5,
      diamondCarat: 3.5, diamondClarity: 'VVS2', diamondColor: 'E', diamondCut: 'Round Brilliant',
      stoneDetails: '48 graduated round brilliants, 3.50 ct total, E/VVS2',
      makingChargeMethod: 'fixed', makingChargeValue: 48000, stoneCharge: 1250000, hallmarkCharge: 45,
      gstRate: 3, costPrice: 1180000, minStockLevel: 1, featured: true, uniquePieces: true, size: '15.5 in',
      shortDescription: 'Forty-eight graduated brilliants in a continuous river of light.',
      description: 'A riviera in the truest sense — forty-eight round brilliants graduated from 0.12 ct at the clasp to 0.28 ct at the centre, each in its own four-claw collet, linked so the necklace lies flat and moves as one continuous line of light.',
    },
    {
      name: 'Aurora Stud Earrings', sku: 'AU-DE-2003', category: 'diamond', productType: 'Earrings',
      collectionName: 'Brilliance', material: 'gold', purity: '18K', imageKey: 'diamondEarring',
      grossWeight: 2.4, netWeight: 1.9, stoneWeight: 0.5,
      diamondCarat: 0.5, diamondClarity: 'VS2', diamondColor: 'G', diamondCut: 'Round Brilliant',
      stoneDetails: '2 × 0.25 ct, G/VS2',
      makingChargeMethod: 'fixed', makingChargeValue: 9500, stoneCharge: 168000,
      discountEnabled: true, discountMethod: 'percentage', discountValue: 8,
      gstRate: 3, costPrice: 152000, minStockLevel: 2, featured: false,
      shortDescription: 'Matched quarter-carat studs on secure screw-backs.',
      description: 'A matched pair of quarter-carat brilliants in four-claw martini settings, which sit close to the lobe and let light through from behind. Screw-backs as standard.',
    },
    {
      name: 'Lumen Chain Bracelet', sku: 'AU-SB-3001', category: 'silver', productType: 'Bracelet',
      collectionName: 'Lumen', material: 'silver', purity: '925', imageKey: 'silverBracelet',
      grossWeight: 22.4, netWeight: 22.4,
      makingChargeMethod: 'per_gram', makingChargeValue: 48,
      discountEnabled: true, discountMethod: 'percentage', discountValue: 10,
      gstRate: 3, costPrice: 2400, minStockLevel: 6, featured: true, size: '7.5 in',
      shortDescription: 'A flat curb chain in rhodium-finished sterling.',
      description: 'Sterling curb links, flattened and diamond-cut on both faces so the bracelet reads as a continuous ribbon rather than a chain. Rhodium finished to resist tarnish.',
    },
    {
      name: 'Meridian Rope Chain', sku: 'AU-SC-3002', category: 'silver', productType: 'Chain',
      collectionName: 'Lumen', material: 'silver', purity: '925', imageKey: 'silverChain',
      grossWeight: 18.2, netWeight: 18.2,
      makingChargeMethod: 'per_gram', makingChargeValue: 42,
      gstRate: 3, costPrice: 1900, minStockLevel: 8, featured: false, size: '20 in',
      shortDescription: 'Classic rope chain, twenty inches.',
      description: 'A double-helix rope in 925 silver, twisted tightly enough to hold its shape without a core. Lobster clasp with a soldered jump ring.',
    },
    {
      name: 'Axis Signet Ring', sku: 'AU-SR-3003', category: 'silver', productType: 'Ring',
      collectionName: 'Axis', material: 'silver', purity: '925', imageKey: 'silverRing',
      grossWeight: 9.6, netWeight: 9.6,
      makingChargeMethod: 'fixed', makingChargeValue: 850,
      gstRate: 3, costPrice: 980, minStockLevel: 5, featured: true, size: 'US 9',
      shortDescription: 'A weighted signet with a brushed face.',
      description: 'Cast in solid 925 with a deliberately heavy shank, the Axis signet carries a brushed oval face against a high-polish body. Engraving available in store.',
    },
    {
      name: 'Temple Coin Pendant', sku: 'AU-GP-1004', category: 'gold', productType: 'Pendant',
      collectionName: 'Heritage', material: 'gold', purity: '24K', imageKey: 'goldRing',
      grossWeight: 5.2, netWeight: 5.2,
      makingChargeMethod: 'percentage', makingChargeValue: 8, hallmarkCharge: 45,
      gstRate: 3, costPrice: 36000, minStockLevel: 5, featured: false,
      shortDescription: 'A struck 24K coin pendant with a soldered bail.',
      description: 'Struck from 999.9 fine gold and finished with a soldered bail, this coin pendant is bought as much for its metal as its motif. Comes with an assay card.',
    },
    {
      name: 'Vine Ear Cuff', sku: 'AU-GE-1005', category: 'gold', productType: 'Earrings',
      collectionName: 'Modern Gold', material: 'gold', purity: '18K', imageKey: 'goldEarring',
      grossWeight: 3.1, netWeight: 3.1,
      makingChargeMethod: 'per_gram', makingChargeValue: 720,
      discountEnabled: true, discountMethod: 'making_percentage', discountValue: 50,
      gstRate: 3, costPrice: 16500, minStockLevel: 4, featured: false,
      shortDescription: 'A no-pierce cuff that climbs the ear in 18K.',
      description: 'Hand-formed 18K wire, tapered from 1.4 mm to 0.7 mm so the cuff grips without pressure. Wears on the upper ear with no piercing.',
    },
    {
      name: 'Eterna Wedding Band', sku: 'AU-DB-2004', category: 'diamond', productType: 'Band',
      collectionName: 'Brilliance', material: 'platinum', purity: '950', imageKey: 'diamondRing',
      grossWeight: 6.4, netWeight: 5.8, stoneWeight: 0.6,
      diamondCarat: 0.6, diamondClarity: 'VS1', diamondColor: 'F', diamondCut: 'Round Brilliant',
      stoneDetails: '18 × 0.033 ct channel-set, F/VS1',
      makingChargeMethod: 'fixed', makingChargeValue: 16000, stoneCharge: 138000,
      gstRate: 3, costPrice: 158000, minStockLevel: 2, featured: false, size: 'US 7',
      shortDescription: 'Eighteen channel-set brilliants in 950 platinum.',
      description: 'A half-eternity in 950 platinum, with eighteen brilliants channel-set below the surface so nothing catches. The band is comfort-fit with a domed interior.',
    },
  ];

/**
 * A second shop, used to demonstrate the entitlement system: it is licensed for
 * gold only, so its silver and diamond collections are absent from the nav and
 * the catalogue rather than merely hidden.
 */
export const DEMO_SECOND_SHOP_PRODUCTS = [
    {
      name: 'Classic Mangalsutra', sku: 'KJ-MS-101', category: 'gold', productType: 'Mangalsutra',
      collectionName: 'Everyday', material: 'gold', purity: '22K', imageKey: 'goldNecklace',
      grossWeight: 14.2, netWeight: 13.4, stoneWeight: 0.8,
      makingChargeMethod: 'per_gram', makingChargeValue: 520, hallmarkCharge: 45,
      gstRate: 3, costPrice: 72000, minStockLevel: 3, featured: true,
      shortDescription: 'A traditional black-bead mangalsutra in 22K.',
      description: 'Double-line black beads with a hand-finished 22K pendant, strung on a doubled thread for security.',
    },
    {
      name: 'Daily Wear Gold Bangles (Pair)', sku: 'KJ-BG-102', category: 'gold', productType: 'Bangle',
      collectionName: 'Everyday', material: 'gold', purity: '22K', imageKey: 'goldBangle',
      grossWeight: 16.8, netWeight: 16.8,
      makingChargeMethod: 'per_gram', makingChargeValue: 380, hallmarkCharge: 90,
      gstRate: 3, costPrice: 88000, minStockLevel: 4, featured: true, size: '2.4 in',
      shortDescription: 'A comfortable everyday pair, hallmarked.',
      description: 'Round-section bangles with a machine-turned finish, light enough for daily wear and BIS hallmarked at 916.',
    },
    {
      name: 'Jhumka Earrings', sku: 'KJ-ER-103', category: 'gold', productType: 'Earrings',
      collectionName: 'Everyday', material: 'gold', purity: '22K', imageKey: 'goldEarring',
      grossWeight: 6.4, netWeight: 6.4,
      makingChargeMethod: 'fixed', makingChargeValue: 4200, hallmarkCharge: 45,
      gstRate: 3, costPrice: 34000, minStockLevel: 5, featured: false,
      shortDescription: 'Bell-shaped jhumkas with a beaded rim.',
      description: 'A classic jhumka with a beaded rim and a light dome, finished with a push-back post.',
    },
  ];

/* ========================================================================== */
/*  4. CUSTOMERS                                                               */
/* ========================================================================== */

export const DEMO_CUSTOMERS = [
    {
      name: 'Lakshmi Narayanan', phone: '+91 98410 77220', email: 'lakshmi.n@example.com',
      address: { line1: '7 Boat Club Road', city: 'Chennai', state: 'Tamil Nadu', stateCode: '33', pincode: '600028', country: 'India' },
      tags: ['vip'], notes: 'Prefers 22K. Anniversary in November.',
    },
    {
      name: 'Rohan Mehta', phone: '+91 99201 44567', email: 'rohan.mehta@example.com',
      gstin: '27AABCM4567L1Z9',
      address: { line1: '12 Peddar Road', city: 'Mumbai', state: 'Maharashtra', stateCode: '27', pincode: '400026', country: 'India' },
      tags: ['b2b'], notes: 'Corporate gifting — bills to company GSTIN, inter-state.',
    },
    {
      name: 'Sneha Iyer', phone: '+91 90031 22114', email: 'sneha.iyer@example.com',
      address: { line1: '55 Anna Nagar', city: 'Chennai', state: 'Tamil Nadu', stateCode: '33', pincode: '600040', country: 'India' },
      tags: [], notes: '',
    },
  ];

/* ========================================================================== */
/*  5. ASSEMBLED                                                               */
/* ========================================================================== */
/*  Kept in the original shape so a future API can seed itself from this file.   */

export const seedCatalogue = {
  stock: DEMO_STOCK,
  salesHistoryDays: DEMO_SALES_HISTORY_DAYS,
  primary: DEMO_PRODUCTS,
  secondary: DEMO_SECOND_SHOP_PRODUCTS,
  customers: DEMO_CUSTOMERS,
};

export default seedCatalogue;
