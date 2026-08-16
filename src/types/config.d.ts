/**
 * Types for the shared branding/config module.
 *
 * `shared/site.config.js` is plain JS on purpose — the server imports it too,
 * and it should stay editable by anyone rebranding the product without a
 * TypeScript toolchain. This declaration gives the client full type safety
 * over it anyway.
 */
declare module '@config' {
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
  export const seedCatalogue: Record<string, any>;
}
