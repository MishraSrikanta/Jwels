/**
 * ============================================================================
 *  SINGLE SOURCE OF TRUTH
 * ============================================================================
 *
 *  Every name, link, image and line of copy in the product lives in this file.
 *  Components reach it through the `@config` alias, so an edit here propagates
 *  everywhere — no other file needs to be touched to rebrand.
 *
 *  START AT "THE CONTROL PANEL" BELOW. Those consts are the only things you
 *  normally change: the project name, the shop name, the owner, the contact
 *  details and every image link. Everything further down is assembled from
 *  them, so setting PROJECT_NAME and SHOP_NAME renames the entire app — page
 *  titles, invoices, generated login addresses, the storefront URL and the
 *  demo shop all follow.
 *
 *  Kept as plain JS on purpose: it should stay editable by anyone rebranding
 *  the product without a TypeScript toolchain. `src/types/config.d.ts` gives
 *  the client full type safety over it anyway.
 *
 *  ---------------------------------------------------------------------------
 *  IMAGES: LOCAL FILES OR REMOTE URLS
 *  ---------------------------------------------------------------------------
 *  Every image const accepts any of these forms:
 *
 *    Remote URL   'https://images.example.com/necklace.jpg'
 *    Local file   'media/hero-gold.jpg'   ->  public/media/hero-gold.jpg
 *    Root-local   '/media/hero-gold.jpg'  ->  same thing, explicit
 *    Uploaded     '/uploads/<id>/abc.jpg' ->  files uploaded through the app
 *    Inline       'data:image/png;base64,…'
 *
 *  To use your own photography: drop the files into `public/media/` and write
 *  the plain filename, e.g. `'media/royal-heritage-1.jpg'`. Set MEDIA_BASE_PATH
 *  if you serve assets from a CDN instead.
 *
 *  Anything that already looks absolute (http, //, data:, /uploads) is passed
 *  through untouched, so you can mix local and remote freely.
 * ============================================================================
 */

/**
 * Turn any name into a URL-safe slug. Defined first because the control panel
 * below derives values from it.
 */
export const slugify = (value) => String(value)
  .normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/* ========================================================================== */
/*  0. THE CONTROL PANEL — change these                                        */
/* ========================================================================== */

/* -------------------------------------------------------------- 0a. identity */

/** The software product itself. Shown in page titles and the platform console. */
export const PROJECT_NAME = 'Kamala';

/** The company that publishes the software. Used on legal lines. */
export const PROJECT_LEGAL_NAME = `${PROJECT_NAME} Technologies`;

/** One line describing the product. */
export const PROJECT_TAGLINE = 'Fine jewellery, end to end.';

/** Bare domain. Drives support mail, the website link and generated logins. */
export const PROJECT_DOMAIN = 'Kamala.io';

/* ---------------------------------------------------------- 0b. the shop */

/** The jewellery business itself — the name above the door. */
export const SHOP_NAME = 'Kamala Maison';

/** The person who owns it. */
export const OWNER_NAME = 'Ananya Raghunathan';

/** Registered entity name, for invoices and GST. */
export const SHOP_LEGAL_NAME = 'Kamala Fine Jewellery Private Limited';

/** Shown under the shop name across the storefront. */
export const SHOP_TAGLINE = 'Hand-made in Chennai since 1974';

export const SHOP_FOUNDED_YEAR = 1974;

/**
 * URL segment for the storefront: /store/<SHOP_SLUG>. Set it blank to derive
 * from SHOP_NAME instead ('Meenakshi Jewellers' → 'meenakshi-jewellers'), so a
 * rename moves the address with it. Pin it, as here, to keep a short URL or to
 * match a slug your API already seeded.
 */
export const SHOP_SLUG = 'Kamala';

/** Wordmark on the full-screen loading splash, and on the first-paint shell. */
export const SHOP_LOADING_NAME = 'KAMALA';

/** Browser tab title. Also used as the og/social title. */
export const APP_TITLE = `${PROJECT_NAME} · Fine Jewellery`;

/**
 * Namespace for anything this app stores in the browser — the session token,
 * dismissed notices. Keyed off the project so two builds served from the same
 * origin never read each other's session.
 *
 * Changing it signs everyone out, because the old token is left behind under
 * the previous key.
 */
export const STORAGE_PREFIX = slugify(PROJECT_NAME);

/* -------------------------------------------------------------- 0c. contact */

export const SHOP_PHONE = '+91 98400 21188';
export const SHOP_EMAIL = `owner@${PROJECT_DOMAIN}`;
export const SHOP_WEBSITE = 'https://aurevia.example';
export const SHOP_INSTAGRAM = 'aurevia.maison';
export const SHOP_WHATSAPP = '+919840021188';

export const SHOP_ADDRESS = {
  line1: '18 Cathedral Road',
  line2: 'Gopalapuram',
  city: 'Chennai',
  district: 'Chennai',
  state: 'Tamil Nadu',
  country: 'India',
  pincode: '600086',
};

/* ------------------------------------------------------------------ 0d. tax */

export const SHOP_GSTIN = '33AAGCA1234K1ZP';
export const SHOP_GST_REGISTERED = true;
/** Decides CGST/SGST vs IGST. Must match the state above. */
export const SHOP_STATE_CODE = '33';
/** Jewellery is normally 3%. */
export const GST_RATE = 3;
export const HSN_CODE = '7113';

/* -------------------------------------------------------------- 0e. billing */

/** Invoice series prefix, e.g. AUR-2026-27-000123. Derived from the project. */
export const INVOICE_PREFIX = PROJECT_NAME.slice(0, 3).toUpperCase();

export const CURRENCY = 'INR';
export const CURRENCY_SYMBOL = '₹';
export const LOCALE = 'en-IN';
export const CURRENCY_WORD = 'Rupees';
export const CURRENCY_FRACTION_WORD = 'Paise';

/* --------------------------------------------- 0f. the second demo shop --- */
/*  A second tenant exists only to demonstrate the entitlement system: it is    */
/*  gold-only, so you can see a locked collection disappear from the nav and     */
/*  the catalogue. Rename it freely, or ignore it entirely.                      */

export const SECOND_SHOP_NAME = 'Kalyani Jewels';
export const SECOND_SHOP_OWNER = 'Ramesh Kalyani';
export const SECOND_SHOP_DOMAIN = 'kalyani.io';
export const SECOND_SHOP_TAGLINE = 'Trusted gold since 1998';

/* ------------------------------------------------- 0g. opening metal rates */

/** Per gram. The owner can change these in Settings once running. */
export const METAL_RATES = {
  gold: { '24K': 15589, '22K': 14290, '18K': 11692 },
  silver: { 999: 270, 925: 255 },
  platinum: { 950: 5367 },
};

/* ---------------------------------------------------------------- 0h. media */

/**
 * Prefix applied to relative image paths. Leave empty to serve from `public/`.
 * Set to e.g. 'https://cdn.yourbrand.com' to move every local asset to a CDN
 * in one edit.
 */
export const MEDIA_BASE_PATH = '';

/** Default query appended to the Unsplash demo photos. Ignores your own files. */
export const UNSPLASH_PARAMS = 'auto=format&fit=crop&w=1600&q=80';

/* ---------------------------------------------------------------- 0i. video */
/*
 *  FILMS — paste any custom video link here.
 *
 *  Each const below accepts three forms:
 *
 *    Custom link   'https://cdn.example.com/film.mp4'
 *                  Any direct https link to an .mp4 or .webm — CloudFront, S3,
 *                  Bunny, Cloudinary, your own server. Must be the file itself,
 *                  not a player page: a YouTube or Vimeo *watch* URL will not
 *                  work, because these are plain <video> elements.
 *
 *    Local file    'media/showcase.mp4'  ->  public/media/showcase.mp4
 *
 *    null          No film. The poster image is shown on its own, which is a
 *                  perfectly good result — never leave a broken link here.
 *
 *  Whatever you set, keep the matching poster image set too. The poster paints
 *  first and is what visitors see on phones, on reduced-motion settings, under
 *  Save-Data, and while the film buffers.
 */

/** The full-screen film section on the homepage. */
export const VIDEO_SHOWCASE = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260802_081931_d0adfc37-7ace-4c83-939e-4a6e0e9d9763.mp4';

/** Optional film behind each collection's hero. null = poster only. */
export const VIDEO_HERO_GOLD = null;
export const VIDEO_HERO_SILVER = null;
export const VIDEO_HERO_DIAMOND = null;

/* ========================================================================== */
/*  1. MEDIA RESOLUTION                                                        */
/* ========================================================================== */

export const media = {
  basePath: MEDIA_BASE_PATH,
  unsplashParams: UNSPLASH_PARAMS,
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
  name: PROJECT_NAME,
  shortName: PROJECT_NAME.toUpperCase(),
  legalName: PROJECT_LEGAL_NAME,
  tagline: PROJECT_TAGLINE,
  description:
    `${PROJECT_NAME} — fine jewellery, crafted by hand. Gold, silver and diamond collections, `
    + 'with a complete inventory and billing platform for the atelier behind them.',
  supportEmail: `support@${PROJECT_DOMAIN}`,
  website: `https://${PROJECT_DOMAIN}`,

  currency: CURRENCY,
  currencySymbol: CURRENCY_SYMBOL,
  locale: LOCALE,
  currencyWord: CURRENCY_WORD,
  currencyFractionWord: CURRENCY_FRACTION_WORD,
};

/* ========================================================================== */
/*  3. THE FLAGSHIP STORE (demo tenant)                                        */
/* ========================================================================== */
/*  This is the business the seed creates and the homepage redirects to.       */

export const store = {
  name: SHOP_NAME,
  /** Blank SHOP_SLUG derives the address from the name, so a rename moves it. */
  slug: SHOP_SLUG || slugify(SHOP_NAME),
  legalName: SHOP_LEGAL_NAME,
  ownerName: OWNER_NAME,
  tagline: SHOP_TAGLINE,
  foundedYear: SHOP_FOUNDED_YEAR,

  phone: SHOP_PHONE,
  email: SHOP_EMAIL,
  website: SHOP_WEBSITE,

  address: SHOP_ADDRESS,

  gst: {
    registered: SHOP_GST_REGISTERED,
    gstin: SHOP_GSTIN,
    legalName: SHOP_LEGAL_NAME,
    tradeName: SHOP_NAME,
    state: SHOP_ADDRESS.state,
    stateCode: SHOP_STATE_CODE,
    defaultRate: GST_RATE,
    compositionScheme: false,
  },

  billing: {
    invoicePrefix: INVOICE_PREFIX,
    invoiceStartNumber: 1,
    paymentMethods: ['cash', 'upi', 'card', 'bank_transfer', 'cheque'],
    roundOff: true,
    terms:
      'Goods once sold may be exchanged within 30 days against the original invoice, subject to a 2% '
      + `handling deduction on making charges. Hallmarking charges are included above. Subject to ${SHOP_ADDRESS.city} jurisdiction.`,
  },

  social: {
    instagram: SHOP_INSTAGRAM,
    whatsapp: SHOP_WHATSAPP,
  },

  rates: METAL_RATES,
};

/* ========================================================================== */
/*  4. IMAGERY                                                                 */
/* ========================================================================== */
/*  Replace any value with a local path (e.g. 'media/hero-gold.jpg') or your    */
/*  own URL. Videos accept the same forms; set to null to use the poster only.  */

/* -------------------------------------------------- every image, by name --- */
/*  Replace any const with your own path or URL — 'media/hero-gold.jpg' for a   */
/*  file in public/media/, or a full https:// link. Nothing else needs editing. */

/* Hero backgrounds. Set the VIDEO consts to a file or URL to play film behind
   the hero; leave null to use the poster alone. */
export const IMG_HERO_GOLD_VIDEO = VIDEO_HERO_GOLD;
export const IMG_HERO_GOLD_POSTER = unsplash('1611652022419-a9419f74343d', 2000);
export const IMG_HERO_SILVER_VIDEO = VIDEO_HERO_SILVER;
/* Silver imagery is chosen to actually read as silver, not reused gold shots. */
export const IMG_HERO_SILVER_POSTER = unsplash('1625627796701-e3c0911b89f3', 2000); // silver beaded necklace on black
export const IMG_HERO_DIAMOND_VIDEO = VIDEO_HERO_DIAMOND;
export const IMG_HERO_DIAMOND_POSTER = unsplash('1515562141207-7a88fb7ce338', 2000);

/* Full-width banner at the top of each collection page.
   Keep these distinct from the hero posters above — the gold banner used to
   reuse the gold hero shot, so the homepage and the gold collection opened on
   the identical photograph. */
export const IMG_BANNER_GOLD = unsplash('1640183298005-3a4497cc6a37', 2000); // gold necklace + earring set, display case
export const IMG_BANNER_SILVER = unsplash('1550368566-f9cc32d7392d', 2000); // silver-coloured rings
export const IMG_BANNER_DIAMOND = unsplash('1515562141207-7a88fb7ce338', 2000);
export const IMG_BANNER_ALL = unsplash('1601121141461-9d6647bca1ed', 2000);

/* Portrait card on the Collections index — the cover for each section. */
export const IMG_CARD_GOLD = unsplash('1721103418312-b0057a8c31c2'); // gold necklace with pearls
export const IMG_CARD_SILVER = unsplash('1588444968576-f8fe92ce56fd'); // silver necklace, heart pendant
export const IMG_CARD_DIAMOND = unsplash('1515562141207-7a88fb7ce338');

/* Editorial block beside each collection's story on the homepage. */
export const IMG_EDITORIAL_GOLD = unsplash('1600862754152-80a263dd564f', 1400); // gold and red beaded necklace
export const IMG_EDITORIAL_SILVER = unsplash('1535632066927-ab7c9ab60908', 1400); // silver earrings, blue stone
export const IMG_EDITORIAL_DIAMOND = unsplash('1515562141207-7a88fb7ce338', 1400);

/**
 * Full-screen film section on the homepage. Set the link in VIDEO_SHOWCASE up
 * in the control panel — a custom https link or the bundled 'media/showcase.mp4'.
 * The poster shows first, on mobile, on slow connections and while the film
 * buffers, so keep it set even when the video is.
 */
export const IMG_SHOWCASE_VIDEO = VIDEO_SHOWCASE;
export const IMG_SHOWCASE_POSTER = unsplash('1573408301185-9146fe634ad0', 2000);

/* Standalone page imagery. */
export const IMG_SHOWROOM = unsplash('1531995811006-35cb42e1a022', 2000);
export const IMG_ABOUT_BENCH = unsplash('1617038220319-276d3cfab638', 2000);
export const IMG_LOGIN_PANEL = unsplash('1601121141461-9d6647bca1ed', 1600);

/**
 * Product photography. Each const is a gallery and the first image is the
 * cover. Products in the catalogue below pick one by `imageKey`. Swap in your
 * own files, e.g. `['media/royal-1.jpg', 'media/royal-2.jpg']`.
 */
export const IMG_GOLD_NECKLACE = ['1599643478518-a784e5dc4c8f', '1611652022419-a9419f74343d', '1601121141461-9d6647bca1ed'].map((i) => unsplash(i, 1400));
export const IMG_GOLD_BANGLE = ['1602173574767-37ac01994b2a', '1610694955371-d4a3e0f4182c', '1596944924616-7b38e7cfac36'].map((i) => unsplash(i, 1400));
export const IMG_GOLD_EARRING = ['1635767798638-3e25273a8236', '1573408301185-9146fe634ad0', '1617038220319-276d3cfab638'].map((i) => unsplash(i, 1400));
export const IMG_GOLD_RING = ['1605100804763-247f67b3557e', '1596944946066-ad1d7c8b3ae1', '1515562141207-7a88fb7ce338'].map((i) => unsplash(i, 1400));
export const IMG_SILVER_CHAIN = ['1611591437281-460bfbe1220a', '1599643478518-a784e5dc4c8f', '1606760227091-3dd870d97f1d'].map((i) => unsplash(i, 1400));
export const IMG_SILVER_BRACELET = ['1611085583191-a3b181a88401', '1602173574767-37ac01994b2a', '1610694955371-d4a3e0f4182c'].map((i) => unsplash(i, 1400));
export const IMG_SILVER_RING = ['1608042314453-ae338d80c427', '1605100804763-247f67b3557e', '1515562141207-7a88fb7ce338'].map((i) => unsplash(i, 1400));
export const IMG_DIAMOND_RING = ['1605100804763-247f67b3557e', '1567696911980-2eed69a46042', '1515562141207-7a88fb7ce338'].map((i) => unsplash(i, 1400));
export const IMG_DIAMOND_NECKLACE = ['1573408301185-9146fe634ad0', '1611652022419-a9419f74343d', '1599643478518-a784e5dc4c8f'].map((i) => unsplash(i, 1400));
export const IMG_DIAMOND_EARRING = ['1635767798638-3e25273a8236', '1617038220319-276d3cfab638', '1596944924616-7b38e7cfac36'].map((i) => unsplash(i, 1400));

/* ------------------------------------------ assembled from the consts above */

const rawImages = {
  hero: {
    gold: { video: IMG_HERO_GOLD_VIDEO, poster: IMG_HERO_GOLD_POSTER },
    silver: { video: IMG_HERO_SILVER_VIDEO, poster: IMG_HERO_SILVER_POSTER },
    diamond: { video: IMG_HERO_DIAMOND_VIDEO, poster: IMG_HERO_DIAMOND_POSTER },
  },

  collectionBanner: {
    gold: IMG_BANNER_GOLD,
    silver: IMG_BANNER_SILVER,
    diamond: IMG_BANNER_DIAMOND,
    all: IMG_BANNER_ALL,
  },

  collectionCard: {
    gold: IMG_CARD_GOLD,
    silver: IMG_CARD_SILVER,
    diamond: IMG_CARD_DIAMOND,
  },

  editorial: {
    gold: IMG_EDITORIAL_GOLD,
    silver: IMG_EDITORIAL_SILVER,
    diamond: IMG_EDITORIAL_DIAMOND,
  },

  showcase: { video: IMG_SHOWCASE_VIDEO, poster: IMG_SHOWCASE_POSTER },

  showroom: IMG_SHOWROOM,
  aboutBench: IMG_ABOUT_BENCH,
  loginPanel: IMG_LOGIN_PANEL,

  products: {
    goldNecklace: IMG_GOLD_NECKLACE,
    goldBangle: IMG_GOLD_BANGLE,
    goldEarring: IMG_GOLD_EARRING,
    goldRing: IMG_GOLD_RING,
    silverChain: IMG_SILVER_CHAIN,
    silverBracelet: IMG_SILVER_BRACELET,
    silverRing: IMG_SILVER_RING,
    diamondRing: IMG_DIAMOND_RING,
    diamondNecklace: IMG_DIAMOND_NECKLACE,
    diamondEarring: IMG_DIAMOND_EARRING,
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
      label: 'Platform developer', email: `dev@${PROJECT_DOMAIN}`, password: 'developer123',
      note: 'Full super-admin', role: 'developer', name: 'Platform Developer',
    },
    {
      label: 'Owner — Enterprise', email: `owner@${PROJECT_DOMAIN}`, password: 'owner123',
      note: 'Gold + Silver + Diamond', role: 'owner', name: OWNER_NAME, tenant: 'primary',
    },
    {
      label: 'Owner — Starter', email: `owner@${SECOND_SHOP_DOMAIN}`, password: 'owner123',
      note: 'Gold only, no GST or PDF', role: 'owner', name: SECOND_SHOP_OWNER, tenant: 'secondary',
    },
    {
      label: 'Staff', email: `staff@${PROJECT_DOMAIN}`, password: 'staff123',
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
  name: SECOND_SHOP_NAME,
  slug: slugify(SECOND_SHOP_NAME),
  legalName: SECOND_SHOP_NAME,
  ownerName: SECOND_SHOP_OWNER,
  tagline: SECOND_SHOP_TAGLINE,
  phone: '+91 90035 44210',
  email: `owner@${SECOND_SHOP_DOMAIN}`,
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
  gstRate: GST_RATE,
  hsnCode: HSN_CODE,
  minStockLevel: 2,
  paymentMethods: ['cash', 'upi', 'card', 'bank_transfer'],
  invoicePrefix: 'INV',
  country: SHOP_ADDRESS.country,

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
/*  11. DUMMY DATA (re-exported)                                               */
/* ========================================================================== */
/*  The demo catalogue lives in its own file — `src/config/demo.data.js` — so    */
/*  the pieces, their photographs and the customers can be edited without        */
/*  wading through branding and copy. It is re-exported here so every existing   */
/*  import of `seedCatalogue` keeps working.                                     */
/*                                                                              */
/*  Edit the dummy shop in demo.data.js, not here.                              */

export {
  seedCatalogue,
  DEMO_GALLERIES,
  DEMO_PRODUCTS,
  DEMO_SECOND_SHOP_PRODUCTS,
  DEMO_CUSTOMERS,
  DEMO_STOCK,
  DEMO_SALES_HISTORY_DAYS,
} from './demo.data.js';

import { seedCatalogue as seedCatalogueValue } from './demo.data.js';

export default {
  platform, store, secondaryStore, collections, copy, images, media, asset,
  demoAccounts, plans, defaults, seedCatalogue: seedCatalogueValue,
};
