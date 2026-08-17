/**
 * The dummy shop.
 *
 * Everything here is derived from `src/config/site.config.js` — the same
 * `seedCatalogue` the server would have seeded a real database from. So the
 * demo storefront is not a mockup with placeholder text: it is the configured
 * shop, priced by the real formula, and it rebrands with the config like the
 * rest of the app.
 */
import {
  asset, collections, defaults, images, secondaryStore, store,
  DEMO_GALLERIES, DEMO_PRODUCTS, DEMO_SECOND_SHOP_PRODUCTS, DEMO_CUSTOMERS as RAW_CUSTOMERS,
  DEMO_STOCK,
} from '@config';
import { priceOf, type PriceBreakdown, type Rates } from './pricing';

export type CategoryKey = 'gold' | 'silver' | 'diamond';

export interface DemoProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  productType: string;
  collectionName?: string;
  material: string;
  purity: string;
  images: string[];
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  stoneDetails?: string;
  size?: string;
  hsn: string;
  shortDescription?: string;
  description?: string;
  featured: boolean;
  uniquePieces: boolean;
  diamondCarat?: number;
  diamondClarity?: string;
  diamondColor?: string;
  diamondCut?: string;
  gstRate: number;
  status: string;
  createdAt: string;
  pricing: PriceBreakdown;
  stock: { status: string; available: number };
}

/** A fixed clock so the demo never renders "in 0 seconds" or drifts per reload. */
const EPOCH = Date.parse('2026-08-01T09:00:00.000Z');

const RATES: Rates = (store.rates ?? defaults.rates) as Rates;

/**
 * Deterministic pseudo-randomness. Real `Math.random()` would reshuffle stock
 * counts and dates on every reload, which reads as a bug rather than a demo.
 */
function seeded(seed: number) {
  let s = seed * 2654435761 % 4294967296;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function imagesFor(imageKey: string | undefined, category: string): string[] {
  // Galleries come from demo.data.js — the one file that owns the dummy shop's
  // photography. `images.products` is the fallback for older config shapes.
  const pool = (DEMO_GALLERIES as Record<string, string[]>)[imageKey ?? '']
    ?? (images.products as Record<string, string[]>)[imageKey ?? '']
    ?? [];
  if (pool.length) return pool.map((u) => asset(u));
  // Fall back to the collection card so a product never renders a broken frame.
  const fallback = (images.collectionCard as Record<string, string>)[category];
  return fallback ? [asset(fallback)] : [];
}

function buildProducts(seeds: any[], prefix: string): DemoProduct[] {
  return seeds.map((seed, i) => {
    const rand = seeded(i + 1);
    const unique = Boolean(seed.uniquePieces);
    const cap = unique ? (DEMO_STOCK?.uniquePiece ?? 10) : (DEMO_STOCK?.standard ?? 16);
    const available = unique ? 1 + Math.floor(rand() * 2) : Math.floor(rand() * cap);
    const minStock = seed.minStockLevel ?? defaults.minStockLevel ?? 2;

    return {
      id: `${prefix}-p${String(i + 1).padStart(3, '0')}`,
      name: seed.name,
      sku: seed.sku,
      category: seed.category,
      productType: seed.productType,
      collectionName: seed.collectionName,
      material: seed.material,
      purity: seed.purity,
      images: imagesFor(seed.imageKey, seed.category),
      grossWeight: seed.grossWeight ?? 0,
      netWeight: seed.netWeight ?? 0,
      stoneWeight: seed.stoneWeight ?? 0,
      stoneDetails: seed.stoneDetails,
      size: seed.size,
      hsn: seed.hsn ?? defaults.hsnCode ?? '7113',
      shortDescription: seed.shortDescription,
      description: seed.description,
      featured: Boolean(seed.featured),
      uniquePieces: unique,
      diamondCarat: seed.diamondCarat,
      diamondClarity: seed.diamondClarity,
      diamondColor: seed.diamondColor,
      diamondCut: seed.diamondCut,
      gstRate: seed.gstRate ?? defaults.gstRate ?? 3,
      status: 'active',
      // Spread creation dates backwards so "new arrivals" has a real ordering.
      createdAt: new Date(EPOCH - i * 36 * 3600 * 1000).toISOString(),
      pricing: priceOf(seed, RATES),
      stock: {
        available,
        status: available === 0 ? 'out_of_stock' : available <= minStock ? 'low_stock' : 'in_stock',
      },
    };
  });
}

/* ------------------------------------------------------------------ tenants */

export interface DemoTenant {
  slug: string;
  name: string;
  config: any;
  products: DemoProduct[];
  categories: CategoryKey[];
  themes: CategoryKey[];
}

const ALL: CategoryKey[] = ['gold', 'silver', 'diamond'];

/** The flagship: every collection enabled. */
const primary: DemoTenant = {
  slug: store.slug,
  name: store.name,
  config: store,
  products: buildProducts(DEMO_PRODUCTS ?? [], 'aur'),
  categories: ALL,
  themes: ALL,
};

/**
 * The second tenant exists to demonstrate the entitlement system: gold only, so
 * a visitor can see that a locked collection has no nav link and no products —
 * it is absent from the payload, not hidden with CSS.
 */
const secondary: DemoTenant | null = secondaryStore?.slug ? {
  slug: secondaryStore.slug,
  name: secondaryStore.name,
  config: secondaryStore,
  products: buildProducts(DEMO_SECOND_SHOP_PRODUCTS ?? [], 'kal'),
  categories: ['gold'],
  themes: ['gold'],
} : null;

export const TENANTS: DemoTenant[] = [primary, ...(secondary ? [secondary] : [])];

export function tenantBySlug(slug: string): DemoTenant | null {
  return TENANTS.find((t) => t.slug === slug) ?? null;
}

/* ---------------------------------------------------------------- customers */

export const DEMO_CUSTOMERS = (RAW_CUSTOMERS ?? []).map((c: any, i: number) => ({
  id: `cus-${String(i + 1).padStart(3, '0')}`,
  ...c,
  totalOrders: 3 - i,
  totalSpent: [412000, 168000, 96000][i] ?? 50000,
  createdAt: new Date(EPOCH - (i + 1) * 30 * 86400000).toISOString(),
}));

export const DEMO_RATES = RATES;

export const COLLECTION_META = collections;
