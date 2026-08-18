/**
 * Types for the branding/config module at `src/config/site.config.js`, reached
 * everywhere through the `@config` alias.
 *
 * That file is plain JS on purpose — it should stay editable by anyone
 * rebranding the product without a TypeScript toolchain. This declaration gives
 * the client full type safety over it anyway.
 */
declare module '@config' {
  /* ---------------------------------------------- the control panel consts */
  /* Section 0 of site.config.js. Change these to rebrand; everything below
     is assembled from them. */

  export const PROJECT_NAME: string;
  export const PROJECT_LEGAL_NAME: string;
  export const PROJECT_TAGLINE: string;
  export const PROJECT_DOMAIN: string;

  export const SHOP_NAME: string;
  export const OWNER_NAME: string;
  export const SHOP_LEGAL_NAME: string;
  export const SHOP_TAGLINE: string;
  export const SHOP_FOUNDED_YEAR: number;
  export const SHOP_SLUG: string;
  /** Wordmark shown on the full-screen loading splash. */
  export const SHOP_LOADING_NAME: string;
  /** Namespace for browser storage keys — session token, dismissed notices. */
  export const STORAGE_PREFIX: string;

  export const SHOP_PHONE: string;
  export const SHOP_EMAIL: string;
  export const SHOP_WEBSITE: string;
  export const SHOP_INSTAGRAM: string;
  export const SHOP_WHATSAPP: string;
  export const SHOP_ADDRESS: Record<string, string>;

  export const SHOP_GSTIN: string;
  export const SHOP_GST_REGISTERED: boolean;
  export const SHOP_STATE_CODE: string;
  export const GST_RATE: number;
  export const HSN_CODE: string;

  export const INVOICE_PREFIX: string;
  export const CURRENCY: string;
  export const CURRENCY_SYMBOL: string;
  export const LOCALE: string;
  export const CURRENCY_WORD: string;
  export const CURRENCY_FRACTION_WORD: string;

  export const SECOND_SHOP_NAME: string;
  export const SECOND_SHOP_OWNER: string;
  export const SECOND_SHOP_DOMAIN: string;
  export const SECOND_SHOP_TAGLINE: string;

  export const METAL_RATES: Record<string, Record<string, number>>;
  export const MEDIA_BASE_PATH: string;
  export const UNSPLASH_PARAMS: string;

  /* Films. A direct .mp4/.webm link, a local 'media/…' path, or null. */
  export const VIDEO_SHOWCASE: string | null;
  export const VIDEO_HERO_GOLD: string | null;
  export const VIDEO_HERO_SILVER: string | null;
  export const VIDEO_HERO_DIAMOND: string | null;

  /** Turn any name into a URL-safe slug — how SHOP_SLUG is derived. */
  export function slugify(value: string): string;

  /* Every image, by name. Galleries are arrays; VIDEO consts may be null. */
  export const IMG_HERO_GOLD_VIDEO: string | null;
  export const IMG_HERO_GOLD_POSTER: string;
  export const IMG_HERO_SILVER_VIDEO: string | null;
  export const IMG_HERO_SILVER_POSTER: string;
  export const IMG_HERO_DIAMOND_VIDEO: string | null;
  export const IMG_HERO_DIAMOND_POSTER: string;
  export const IMG_BANNER_GOLD: string;
  export const IMG_BANNER_SILVER: string;
  export const IMG_BANNER_DIAMOND: string;
  export const IMG_BANNER_ALL: string;
  export const IMG_CARD_GOLD: string;
  export const IMG_CARD_SILVER: string;
  export const IMG_CARD_DIAMOND: string;
  export const IMG_EDITORIAL_GOLD: string;
  export const IMG_EDITORIAL_SILVER: string;
  export const IMG_EDITORIAL_DIAMOND: string;
  export const IMG_SHOWCASE_VIDEO: string | null;
  export const IMG_SHOWCASE_POSTER: string;
  export const IMG_SHOWROOM: string;
  export const IMG_ABOUT_BENCH: string;
  export const IMG_LOGIN_PANEL: string;
  export const IMG_GOLD_NECKLACE: string[];
  export const IMG_GOLD_BANGLE: string[];
  export const IMG_GOLD_EARRING: string[];
  export const IMG_GOLD_RING: string[];
  export const IMG_SILVER_CHAIN: string[];
  export const IMG_SILVER_BRACELET: string[];
  export const IMG_SILVER_RING: string[];
  export const IMG_DIAMOND_RING: string[];
  export const IMG_DIAMOND_NECKLACE: string[];
  export const IMG_DIAMOND_EARRING: string[];

  /* --------------------------------------------------- assembled from above */

  export interface HeroCopy {
    eyebrow: string;
    headline: string;
    subtext: string;
    primaryCta: string;
    secondaryCta: string;
  }

  export interface EditorialCopy {
    eyebrow: string;
    title: string;
    body: string;
    note: string;
  }

  export interface CollectionMeta {
    label: string;
    tagline: string;
    swatch: string;
    metaColor: string;
  }

  export type CollectionKey = 'gold' | 'silver' | 'diamond';

  export const platform: {
    name: string;
    shortName: string;
    legalName: string;
    tagline: string;
    description: string;
    supportEmail: string;
    website: string;
    currency: string;
    currencySymbol: string;
    locale: string;
    currencyWord: string;
    currencyFractionWord: string;
  };

  export const store: {
    name: string;
    slug: string;
    legalName: string;
    ownerName: string;
    tagline: string;
    foundedYear: number;
    phone: string;
    email: string;
    website: string;
    address: Record<string, string>;
    gst: Record<string, any>;
    billing: Record<string, any>;
    social: { instagram: string; whatsapp: string };
    rates: Record<string, Record<string, number>>;
  };

  export const secondaryStore: Record<string, any>;

  export const collections: Record<CollectionKey, CollectionMeta>;

  export const media: { basePath: string; unsplashParams: string };
  export function asset(value?: string | null): string;

  export const images: {
    hero: Record<CollectionKey, { video: string | null; poster: string }>;
    collectionBanner: Record<CollectionKey | 'all', string>;
    collectionCard: Record<CollectionKey, string>;
    editorial: Record<CollectionKey, string>;
    showcase: { video: string | null; poster: string };
    showroom: string;
    aboutBench: string;
    loginPanel: string;
    products: Record<string, string[]>;
  };

  export const copy: {
    hero: Record<CollectionKey, HeroCopy>;
    editorial: Record<CollectionKey, EditorialCopy>;
    collectionBanner: Record<CollectionKey | 'all', { line: string; sub: string }>;
    featured: { eyebrow: string; title: string; action: string };
    newArrivals: { eyebrow: string; title: string };
    showcase: { eyebrow: string; title: string; body: string; cta: string };
    craftsmanship: {
      eyebrow: string; title: string; body: string;
      steps: { n: string; title: string; body: string }[];
    };
    whyChooseUs: {
      eyebrow: string; title: string;
      pillars: { icon: string; title: string; body: string }[];
    };
    showroom: {
      eyebrow: string; title: string; body: string;
      stats: { key: string; label: string; value?: number; suffix?: string }[];
    };
    closingCta: { eyebrow: string; title: string; body: string; primary: string; secondary: string };
    collectionsPage: { eyebrow: string; title: string; body: string; listTitle: string; listEyebrow: string };
    about: {
      eyebrow: string; title: string; lead: string;
      paragraphs: string[]; stats: { value: string; label: string }[];
    };
    contact: {
      eyebrow: string; title: string; body: string; formTitle: string;
      hours: string[]; privacyNote: string;
      successTitle: string; successBody: string; placeholder: string;
    };
    productAssurances: string[];
    footer: {
      columns: { house: { label: string; to: string; absolute?: boolean }[] };
      legal: string[];
    };
    empty: Record<'collection' | 'search' | 'storeClosed' | 'productGone', { title: string; body: string }>;
    login: { title: string; body: string; formTitle: string; formBody: string };
  };

  export const demoAccounts: {
    showOnLogin: boolean;
    accounts: {
      label: string; email: string; password: string; note: string;
      role: string; name: string; tenant?: string;
    }[];
  };

  export const plans: {
    name: string; tier: string; description: string;
    priceMonthly: number; priceYearly: number;
    limits: Record<string, number>; features: string[];
  }[];

  export const defaults: Record<string, any>;

  /* ------------------------------------------ dummy data (demo.data.js) --- */
  /* The shop shown when no API answers. Re-exported through @config so there
     is a single import surface, but edited in src/config/demo.data.js. */

  export const seedCatalogue: Record<string, any>;
  /** Product photography, keyed by a product's `imageKey`. */
  export const DEMO_GALLERIES: Record<string, string[]>;
  export const DEMO_PRODUCTS: Record<string, any>[];
  export const DEMO_SECOND_SHOP_PRODUCTS: Record<string, any>[];
  export const DEMO_CUSTOMERS: Record<string, any>[];
  export const DEMO_STOCK: { uniquePiece: number; standard: number };
  export const DEMO_SALES_HISTORY_DAYS: number;
}
