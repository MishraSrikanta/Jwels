/**
 * ============================================================================
 *  AUREVIA — SINGLE SOURCE OF TRUTH
 * ============================================================================
 *
 *  Change the platform's name, contact details, imagery and every line of
 *  storefront copy from this one file. Both the API server and the React client
 *  import it, so an edit here propagates everywhere — no other file needs to be
 *  touched to rebrand the product.
 *
 *  ---------------------------------------------------------------------------
 *  IMAGES: LOCAL FILES OR REMOTE URLS
 *  ---------------------------------------------------------------------------
 *  Every image value below accepts either form:
 *
 *    Remote URL   'https://images.example.com/necklace.jpg'
 *    Local file   'media/hero-gold.jpg'   ->  client/public/media/hero-gold.jpg
 *    Root-local   '/media/hero-gold.jpg'  ->  same thing, explicit
 *    Uploaded     '/uploads/<id>/abc.jpg' ->  files uploaded through the app
 *    Inline       'data:image/png;base64,…'
 *
 *  To use your own photography: drop the files into `client/public/media/` and
 *  write the plain filename, e.g. `'media/royal-heritage-1.jpg'`. Set
 *  `media.basePath` below if you serve assets from a CDN instead.
 *
 *  Anything that already looks absolute (http, //, data:, /uploads) is passed
 *  through untouched, so you can mix local and remote freely.
 * ============================================================================
 */

/* ========================================================================== */
/*  1. MEDIA RESOLUTION                                                        */
/* ========================================================================== */

export const media = {
  /**
   * Prefix applied to relative image paths. Leave empty to serve from the site
   * root (`client/public/`). Set to e.g. 'https://cdn.yourbrand.com' to move
   * every local asset to a CDN in one edit.
   */
  basePath: '',

  /** Default query appended to Unsplash demo photos. Ignored for your own files. */
  unsplashParams: 'auto=format&fit=crop&w=1600&q=80',
};

const ABSOLUTE = /^(https?:)?\/\//i;

/** Turn any of the accepted image forms into a usable URL. */
export function asset(value) {
  if (!value) return '';
  if (ABSOLUTE.test(value) || value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (value.startsWith('/uploads/')) return value;
  const path = value.startsWith('/') ? value : `/${value}`;
  return `${media.basePath}${path}`;
}

/** Convenience for the demo photography. Replace these with your own paths. */
const unsplash = (id, w) =>
  `https://images.unsplash.com/photo-${id}?${w ? media.unsplashParams.replace(/w=\d+/, `w=${w}`) : media.unsplashParams}`;

/** Recursively run every string in a tree through `asset()`. */
function resolveTree(node) {
  if (typeof node === 'string') return asset(node);
  if (Array.isArray(node)) return node.map(resolveTree);
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, resolveTree(v)]));
  }
  return node;
}

/* ========================================================================== */
/*  2. PLATFORM IDENTITY                                                       */
/* ========================================================================== */

export const platform = {
  /** The SaaS product itself — shown in the developer console and page titles. */
  name: 'Aurevia',
  shortName: 'AUREVIA',
  legalName: 'Aurevia Technologies',
  tagline: 'Fine jewellery, end to end.',
  description:
    'Aurevia — fine jewellery, crafted by hand. Gold, silver and diamond collections, '
    + 'with a complete inventory and billing platform for the atelier behind them.',
  supportEmail: 'support@aurevia.io',
  website: 'https://aurevia.io',

  /** Currency and locale used for every figure the app formats. */
  currency: 'INR',
  currencySymbol: '₹',
  locale: 'en-IN',

  /** Words used on invoices for the amount-in-words line. */
  currencyWord: 'Rupees',
  currencyFractionWord: 'Paise',
};

/* ========================================================================== */
/*  3. THE FLAGSHIP STORE (demo tenant)                                        */
/* ========================================================================== */
/*  This is the business the seed creates and the homepage redirects to.       */

export const store = {
  name: 'Aurevia Maison',
  slug: 'aurevia',
  legalName: 'Aurevia Fine Jewellery Private Limited',
  ownerName: 'Ananya Raghunathan',
  tagline: 'Hand-made in Chennai since 1974',
  foundedYear: 1974,

  phone: '+91 98400 21188',
  email: 'owner@aurevia.io',
  website: 'https://aurevia.example',

  address: {
    line1: '18 Cathedral Road',
    line2: 'Gopalapuram',
    city: 'Chennai',
    district: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    pincode: '600086',
  },

  gst: {
    registered: true,
    gstin: '33AAGCA1234K1ZP',
    legalName: 'Aurevia Fine Jewellery Private Limited',
    tradeName: 'Aurevia Maison',
    state: 'Tamil Nadu',
    stateCode: '33',
    defaultRate: 3,
    compositionScheme: false,
  },

  billing: {
    invoicePrefix: 'AUR',
    invoiceStartNumber: 1,
    paymentMethods: ['cash', 'upi', 'card', 'bank_transfer', 'cheque'],
    roundOff: true,
    terms:
      'Goods once sold may be exchanged within 30 days against the original invoice, subject to a 2% '
      + 'handling deduction on making charges. Hallmarking charges are included above. Subject to Chennai jurisdiction.',
  },

  social: {
    instagram: 'aurevia.maison',
    whatsapp: '+919840021188',
  },

  /** Opening metal rates, per gram. The owner can change these in Settings. */
  rates: {
    gold: { '24K': 7480, '22K': 6855, '18K': 5610 },
    silver: { 999: 96, 925: 89 },
    platinum: { 950: 3240 },
  },
};

/* ========================================================================== */
/*  4. IMAGERY                                                                 */
/* ========================================================================== */
/*  Replace any value with a local path (e.g. 'media/hero-gold.jpg') or your    */
/*  own URL. Videos accept the same forms; set to null to use the poster only.  */

const rawImages = {
  /** Hero background per collection. `video` is optional. */
  hero: {
    gold: {
      video: null, // e.g. 'media/hero-gold.mp4'
      poster: unsplash('1611652022419-a9419f74343d', 2000),
    },
    silver: {
      video: null,
      poster: unsplash('1611591437281-460bfbe1220a', 2000),
    },
    diamond: {
      video: null,
      poster: unsplash('1515562141207-7a88fb7ce338', 2000),
    },
  },

  /** Full-width banner at the top of each collection page. */
  collectionBanner: {
    gold: unsplash('1611652022419-a9419f74343d', 2000),
    silver: unsplash('1611591437281-460bfbe1220a', 2000),
    diamond: unsplash('1515562141207-7a88fb7ce338', 2000),
    all: unsplash('1601121141461-9d6647bca1ed', 2000),
  },

  /** Portrait card on the Collections index. */
  collectionCard: {
    gold: unsplash('1601121141461-9d6647bca1ed'),
    silver: unsplash('1611591437281-460bfbe1220a'),
    diamond: unsplash('1515562141207-7a88fb7ce338'),
  },

  /** Editorial block beside each collection's story on the homepage. */
  editorial: {
    gold: unsplash('1601121141461-9d6647bca1ed', 1400),
    silver: unsplash('1611591437281-460bfbe1220a', 1400),
    diamond: unsplash('1515562141207-7a88fb7ce338', 1400),
  },

  /**
   * Full-screen film section on the homepage (third block from the top).
   *
   * `video` accepts a local file (`'media/showcase.mp4'` -> put it in
   * client/public/media/) or any direct URL to an .mp4 / .webm. The poster is
   * shown first, on mobile, on slow connections, and while the film buffers —
   * so leave it set even when the video is.
   */
  showcase: {
    // Ships as a local file so the section works offline and nothing depends on
    // a third-party CDN's hotlinking policy. Replace with your own footage.
    video: 'media/showcase.mp4',
    poster: unsplash('1573408301185-9146fe634ad0', 2000),
  },

  /** Standalone page imagery. */
  showroom: unsplash('1531995811006-35cb42e1a022', 2000),
  aboutBench: unsplash('1617038220319-276d3cfab638', 2000),
  loginPanel: unsplash('1601121141461-9d6647bca1ed', 1600),

  /**
   * Product photography used by the demo seed. Each key is a gallery: the first
   * image is the cover. Swap in your own files, e.g.:
   *   goldNecklace: ['media/royal-1.jpg', 'media/royal-2.jpg']
   */
  products: {
    goldNecklace: ['1599643478518-a784e5dc4c8f', '1611652022419-a9419f74343d', '1601121141461-9d6647bca1ed'].map((i) => unsplash(i, 1400)),
    goldBangle: ['1602173574767-37ac01994b2a', '1610694955371-d4a3e0f4182c', '1596944924616-7b38e7cfac36'].map((i) => unsplash(i, 1400)),
    goldEarring: ['1635767798638-3e25273a8236', '1573408301185-9146fe634ad0', '1617038220319-276d3cfab638'].map((i) => unsplash(i, 1400)),
    goldRing: ['1605100804763-247f67b3557e', '1596944946066-ad1d7c8b3ae1', '1515562141207-7a88fb7ce338'].map((i) => unsplash(i, 1400)),
    silverChain: ['1611591437281-460bfbe1220a', '1599643478518-a784e5dc4c8f', '1606760227091-3dd870d97f1d'].map((i) => unsplash(i, 1400)),
    silverBracelet: ['1611085583191-a3b181a88401', '1602173574767-37ac01994b2a', '1610694955371-d4a3e0f4182c'].map((i) => unsplash(i, 1400)),
    silverRing: ['1608042314453-ae338d80c427', '1605100804763-247f67b3557e', '1515562141207-7a88fb7ce338'].map((i) => unsplash(i, 1400)),
    diamondRing: ['1605100804763-247f67b3557e', '1567696911980-2eed69a46042', '1515562141207-7a88fb7ce338'].map((i) => unsplash(i, 1400)),
    diamondNecklace: ['1573408301185-9146fe634ad0', '1611652022419-a9419f74343d', '1599643478518-a784e5dc4c8f'].map((i) => unsplash(i, 1400)),
    diamondEarring: ['1635767798638-3e25273a8236', '1617038220319-276d3cfab638', '1596944924616-7b38e7cfac36'].map((i) => unsplash(i, 1400)),
  },
};

/** Ready-to-use URLs — every path already run through `asset()`. */
export const images = resolveTree(rawImages);

/* ========================================================================== */
/*  5. COLLECTIONS                                                             */
/* ========================================================================== */
/*  The three storefront identities. `label` and `tagline` appear in navigation, */
/*  the theme switcher and the developer permission matrix.                     */

export const collections = {
  gold: {
    label: 'Gold',
    tagline: 'Warm Luxury',
    swatch: 'linear-gradient(135deg,#f6e7c6,#c9a24a 45%,#8a6a2f)',
    metaColor: '#faf6ee',
  },
  silver: {
    label: 'Silver',
    tagline: 'Modern Minimalism',
    swatch: 'linear-gradient(135deg,#ffffff,#c8d2dc 45%,#8a97a5)',
    metaColor: '#f4f6f8',
  },
  diamond: {
    label: 'Diamond',
    tagline: 'Crystal Elegance',
    swatch: 'linear-gradient(135deg,#ffffff,#dbe9fb 40%,#8fb6e4)',
    metaColor: '#fcfdff',
  },
};

/* ========================================================================== */
/*  6. STOREFRONT COPY                                                         */
/* ========================================================================== */
/*  Every word the public site says. Nothing here is hard-coded in a component. */

export const copy = {
  /** Hero block, one per collection. */
  hero: {
    gold: {
      eyebrow: 'The Heritage Collection',
      headline: 'Timeless Gold. Designed for You.',
      subtext: 'Discover a collection crafted to celebrate every moment.',
      primaryCta: 'Explore Collection',
      secondaryCta: 'View Gold Jewellery',
    },
    silver: {
      eyebrow: 'The Lumen Collection',
      headline: 'Silver, Reduced to What Matters.',
      subtext: 'Clean lines in sterling — made for the everyday, finished for the occasion.',
      primaryCta: 'Explore Collection',
      secondaryCta: 'View Silver Jewellery',
    },
    diamond: {
      eyebrow: 'The Brilliance Collection',
      headline: 'Light, Held Still.',
      subtext: 'Certified stones, cut for fire and set by hand in our atelier.',
      primaryCta: 'Explore Collection',
      secondaryCta: 'View Diamond Jewellery',
    },
  },

  /** Editorial block for each collection on the homepage. */
  editorial: {
    gold: {
      eyebrow: 'Collection I — Heritage',
      title: 'Gold, worked the long way.',
      body:
        'Every gold piece here begins as a cast ingot and is drawn, raised and chased by hand at our '
        + 'Chennai bench. It is slower than casting, and it is the reason the metal holds its life under '
        + 'light. Hallmarked 916 and 750, always.',
      note: '22K · 18K · 24K',
    },
    silver: {
      eyebrow: 'Collection II — Lumen',
      title: 'Sterling, without the ornament.',
      body:
        'The silver line is an exercise in subtraction. Solid 925, rhodium finished against tarnish, and '
        + 'shaped so the only decoration is the way the surface turns. Made to be worn daily and to look '
        + 'better for it.',
      note: '925 Sterling · Rhodium finished',
    },
    diamond: {
      eyebrow: 'Collection III — Brilliance',
      title: 'Cut for fire, not for weight.',
      body:
        'We buy stones on light return, not on the certificate alone. Every centre stone above half a '
        + 'carat arrives with an IGI or GIA report, and every setting is closed by hand so the pavilion '
        + 'stays open to the light beneath it.',
      note: 'IGI / GIA certified',
    },
  },

  /** Collection listing page banners. */
  collectionBanner: {
    gold: { line: 'The Gold Collection', sub: 'Hand-drawn 22K and 18K, hallmarked and weighed in front of you.' },
    silver: { line: 'The Silver Collection', sub: 'Solid 925 sterling, rhodium finished, built for daily wear.' },
    diamond: { line: 'The Diamond Collection', sub: 'Certified stones, closed settings, cut for light return.' },
    all: { line: 'Every Collection', sub: 'The complete catalogue, across every metal we work in.' },
  },

  featured: {
    eyebrow: 'Featured',
    title: 'The pieces we would show you first',
    action: 'All collections',
  },

  newArrivals: { eyebrow: 'Latest', title: 'Newly at the bench' },

  /** The full-screen film block. */
  showcase: {
    eyebrow: 'The Film',
    title: 'Worn, not photographed.',
    body:
      'Gold behaves differently in motion than it does in a lightbox. This is the Heritage collection '
      + 'as it actually reads — on skin, under ordinary light.',
    cta: 'Explore the collection',
  },

  craftsmanship: {
    eyebrow: 'Craftsmanship',
    title: 'Four stages, none of them shortened',
    body:
      'What separates a piece that photographs well from a piece that wears well is entirely in the '
      + 'process. Ours has not changed much since 1974.',
    steps: [
      { n: '01', title: 'Sourcing', body: 'Metal from BIS-accredited refiners; stones bought on light return and certificate together.' },
      { n: '02', title: 'The Bench', body: 'Drawn, raised, chased and set by hand. A bridal necklace takes seventy hours before it is polished.' },
      { n: '03', title: 'Assay', body: 'Every piece is hallmarked and weighed twice — once as gross, once net of stone — before it reaches the tray.' },
      { n: '04', title: 'Finishing', body: 'Hand-burnished rather than machine-buffed, so edges stay crisp and the surface keeps depth.' },
    ],
  },

  whyChooseUs: {
    eyebrow: 'Why the house',
    title: 'What you are actually paying for',
    pillars: [
      { icon: 'shield', title: 'Authenticity', body: 'BIS hallmarked metal and IGI/GIA certified stones. The assay card travels with the piece.' },
      { icon: 'gem', title: 'Quality', body: 'Hand-set, hand-finished, and inspected under 10× before it leaves the bench.' },
      { icon: 'award', title: 'Craftsmanship', body: 'Three generations at the same bench in Chennai. Techniques taught, not automated.' },
      { icon: 'scale', title: 'Transparency', body: 'Metal value, making charges, stone charges and GST shown separately on every bill. No blended pricing.' },
    ],
  },

  showroom: {
    eyebrow: 'The showroom',
    title: 'Come and hold it in the light.',
    body:
      'Photographs flatten metal. Our Cathedral Road showroom is lit at 4000K so pieces read the way they '
      + 'will on the day you wear them. Private appointments available.',
    stats: [
      { key: 'pieces', label: 'Pieces in the tray' },
      { key: 'years', label: 'Years at the bench', value: 52 },
      { key: 'hours', label: 'Hours on a bridal set', value: 70, suffix: '+' },
    ],
  },

  closingCta: {
    eyebrow: 'Begin',
    title: 'Discover Your Signature Piece',
    body: 'Book a private viewing, or tell us what you have in mind and we will draw it before we cut anything.',
    primary: 'Book an appointment',
    secondary: 'Browse everything',
  },

  collectionsPage: {
    eyebrow: 'The House',
    title: 'Every collection, in one place.',
    body:
      'Three distinct houses of work under one roof. Each is made by the same hands, to the same '
      + 'standard, in a different material and a different register.',
    listTitle: 'Currently available',
    listEyebrow: 'The full tray',
  },

  about: {
    eyebrow: `Since ${store.foundedYear}`,
    title: 'A workshop that happens to have a shop.',
    lead: `${store.name} began as a two-bench workshop and has stayed one, even as the shop in front of it grew.`,
    paragraphs: [
      'We make rather than resell. That distinction decides everything else: the weights are ours to '
      + 'control, the making charge is what the work actually cost, and if a stone is not right for a '
      + 'setting we say so before it is set rather than after.',
      'Every bill we issue separates metal value, making charges, stone charges and tax. You should be '
      + 'able to reconstruct the price from the day’s rate and the weight on the tag. If you cannot, '
      + 'something is being hidden — here or anywhere else.',
    ],
    stats: [
      { value: String(store.foundedYear), label: 'The first bench' },
      { value: '3', label: 'Generations' },
      { value: '100%', label: 'Hallmarked metal' },
    ],
  },

  contact: {
    eyebrow: 'Visit or write',
    title: 'Come and see it in person.',
    body:
      'Private viewings are held by appointment, outside shop hours if you prefer. Tell us roughly what '
      + 'you are looking for and we will have the tray ready.',
    formTitle: 'Request an appointment',
    hours: ['Monday – Saturday, 10:30 – 20:00', 'Sunday by appointment'],
    privacyNote: 'We never share your details. No marketing without your say-so.',
    successTitle: 'Your note is with the atelier',
    successBody: 'We answer every enquiry personally, usually within one working day.',
    placeholder: 'A bridal set for November, budget around ₹3L…',
  },

  /** Product-page assurances shown under the enquiry buttons. */
  productAssurances: [
    'BIS hallmarked, assay card supplied',
    'Lifetime cleaning and re-polishing at the workshop',
    'Exchange within 30 days against the original invoice',
  ],

  /** Footer link groups. `to` is appended to the store path where relative. */
  footer: {
    columns: {
      house: [
        { label: 'About', to: 'about' },
        { label: 'Contact & Appointments', to: 'contact' },
        { label: 'Store Sign In', to: '/login', absolute: true },
      ],
    },
    legal: ['Privacy', 'Terms', 'Hallmarking'],
  },

  /** Elegant empty states — never "Nothing here." */
  empty: {
    collection: {
      title: 'No pieces in this collection yet',
      body: 'The atelier is preparing its first selection. Please check back shortly.',
    },
    search: {
      title: 'No pieces match that search',
      body: 'Try widening the filters, or let us know what you’re looking for — much of what we make never reaches the tray.',
    },
    storeClosed: {
      title: 'This boutique isn’t open',
      body: 'The store you’re looking for doesn’t exist, or its storefront has been switched off by the platform.',
    },
    productGone: {
      title: 'This piece is no longer on the tray',
      body: 'It may have found a home, or been withdrawn for reworking.',
    },
  },

  /** Sign-in page. */
  login: {
    title: 'The workshop behind the window.',
    body:
      'Catalogue, stock, weights, making charges, GST and invoicing — in one place, priced from today’s '
      + 'metal rate.',
    formTitle: 'Welcome back',
    formBody: 'Owner, staff and platform accounts sign in here.',
  },
};

/* ========================================================================== */
/*  7. DEMO ACCOUNTS                                                           */
/* ========================================================================== */
/*  Used by the seed AND shown as quick-login buttons on the sign-in page.      */
/*  Set `showOnLogin: false` (or empty the array) before any real deployment.   */

export const demoAccounts = {
  showOnLogin: true,
  accounts: [
    {
      label: 'Platform developer', email: 'dev@aurevia.io', password: 'developer123',
      note: 'Full super-admin', role: 'developer', name: 'Platform Developer',
    },
    {
      label: 'Owner — Enterprise', email: 'owner@aurevia.io', password: 'owner123',
      note: 'Gold + Silver + Diamond', role: 'owner', name: store.ownerName, tenant: 'primary',
    },
    {
      label: 'Owner — Starter', email: 'owner@kalyani.io', password: 'owner123',
      note: 'Gold only, no GST or PDF', role: 'owner', name: 'Ramesh Kalyani', tenant: 'secondary',
    },
    {
      label: 'Staff', email: 'staff@aurevia.io', password: 'staff123',
      note: 'Can bill, cannot configure', role: 'staff', name: 'Vikram Shetty', tenant: 'primary',
    },
  ],
};

/* ========================================================================== */
/*  8. SUBSCRIPTION PLANS                                                      */
/* ========================================================================== */
/*  Seeded once; after that the developer console is the source of truth.       */

export const plans = [
  {
    name: 'Starter', tier: 'starter',
    description: 'A single gold storefront with inventory and counter billing.',
    priceMonthly: 1499, priceYearly: 14990,
    limits: { products: 60, users: 1, stores: 1, invoicesPerMonth: 250 },
    features: [
      'theme.gold', 'catalog.gold',
      'module.storefront', 'module.inventory', 'module.billing',
      'dashboard.stock_alerts', 'billing.making_charges',
    ],
  },
  {
    name: 'Professional', tier: 'professional',
    description: 'Gold and silver, GST, PDF invoicing, customers and reporting.',
    priceMonthly: 3999, priceYearly: 39990,
    limits: { products: 500, users: 5, stores: 2, invoicesPerMonth: 2000 },
    features: [
      'theme.gold', 'catalog.gold', 'theme.silver', 'catalog.silver',
      'module.storefront', 'module.inventory', 'module.billing',
      'module.gst', 'module.pdf_invoice', 'module.customers', 'module.reports_basic',
      'dashboard.stock_alerts', 'dashboard.profit', 'dashboard.gst_summary',
      'billing.making_charges', 'billing.discounts', 'billing.custom_invoice_prefix',
      'brand.custom_branding',
    ],
  },
  {
    name: 'Enterprise', tier: 'enterprise',
    description: 'Every collection including Diamond, advanced analytics and unlimited catalogue.',
    priceMonthly: 8999, priceYearly: 89990,
    limits: { products: -1, users: -1, stores: -1, invoicesPerMonth: -1 },
    // `'*'` expands to the full feature catalogue at seed time.
    features: ['*'],
  },
];

/* ========================================================================== */
/*  9. SECOND DEMO TENANT                                                      */
/* ========================================================================== */
/*  Exists to make entitlement gating visible: gold only, no GST, no PDF.       */

export const secondaryStore = {
  name: 'Kalyani Jewels',
  slug: 'kalyani',
  legalName: 'Kalyani Jewels',
  ownerName: 'Ramesh Kalyani',
  tagline: 'Trusted gold since 1998',
  phone: '+91 90035 44210',
  email: 'owner@kalyani.io',
  planTier: 'starter',
  status: 'trial',
  trialDays: 14,
  address: {
    line1: '42 Ranganathan Street', city: 'Chennai', district: 'Chennai',
    state: 'Tamil Nadu', country: 'India', pincode: '600017',
  },
  gst: { registered: false, defaultRate: 3, state: 'Tamil Nadu', stateCode: '33' },
  billing: { invoicePrefix: 'INV', invoiceStartNumber: 1, paymentMethods: ['cash', 'upi'], roundOff: true },
  storefront: {
    defaultTheme: 'gold', showPrices: true,
    heroHeadline: 'Gold you can trust.',
    heroSubtext: 'BIS hallmarked jewellery for every occasion.',
  },
  rates: { gold: { '24K': 7480, '22K': 6855, '18K': 5610 } },
};

/* ========================================================================== */
/*  10. BUSINESS DEFAULTS                                                      */
/* ========================================================================== */

export const defaults = {
  /** Applied to every newly created business. */
  gstRate: 3,
  hsnCode: '7113',
  minStockLevel: 2,
  paymentMethods: ['cash', 'upi', 'card', 'bank_transfer'],
  invoicePrefix: 'INV',
  country: 'India',

  /** Opening rate card handed to a brand-new tenant. */
  rates: {
    gold: { '24K': 7450, '22K': 6830, '18K': 5590 },
    silver: { 999: 95, 925: 88 },
    platinum: { 950: 3200 },
  },

  invoiceTerms:
    'Goods once sold will be taken back or exchanged as per store policy within 15 days against the '
    + 'original invoice. Hallmarking charges, where applicable, are included above. Subject to local jurisdiction.',
};

/* ========================================================================== */
/*  11. SEED CATALOGUE                                                         */
/* ========================================================================== */
/*  The demo pieces. `imageKey` points at `images.products.<key>` above.        */
/*  Delete or replace freely — this only runs when the database is empty.       */

export const seedCatalogue = {
  /** Opening stock quantities for the demo. */
  stock: { uniquePiece: 10, standard: 16 },

  /** How many days of sales history to fabricate. */
  salesHistoryDays: 45,

  primary: [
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
  ],

  secondary: [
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
  ],

  /** Demo customers. Note the Mumbai one drives the inter-state IGST example. */
  customers: [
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
  ],
};

export default {
  platform, store, secondaryStore, collections, copy, images, media, asset,
  demoAccounts, plans, defaults, seedCatalogue,
};
