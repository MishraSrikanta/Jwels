/**
 * The demo backend.
 *
 * Answers the storefront's requests in the browser, from the configured seed
 * data, so the app is fully explorable with no server at all. It is engaged
 * only as a fallback — see `src/lib/api.ts`. The moment a real API answers, or
 * `VITE_API_BASE_URL` is set, none of this runs.
 *
 * Deliberately limited to public storefront reads plus the contact form. The
 * owner and developer consoles hold a real business's books; inventing numbers
 * there would be worse than an honest error, so those calls still go to the
 * API and still fail loudly without one.
 */
import { copy, defaults, images, platform, store as flagship } from '@config';
import { DEMO_RATES, TENANTS, tenantBySlug, type DemoProduct, type DemoTenant } from './data';

export class DemoUnsupported extends Error {}

interface Ctx {
  method: string;
  segments: string[];
  query: Record<string, string>;
  body: any;
}

/* -------------------------------------------------------------- projections */

/** The shape `ProductCard` and the listing pages consume. */
function card(p: DemoProduct) {
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    category: p.category,
    productType: p.productType,
    purity: p.purity,
    material: p.material,
    netWeight: p.netWeight,
    images: p.images,
    featured: p.featured,
    shortDescription: p.shortDescription,
    collectionName: p.collectionName,
    diamondCarat: p.diamondCarat,
    pricing: {
      finalPrice: p.pricing.finalPrice,
      mrp: p.pricing.mrp,
      discount: p.pricing.discount,
      makingCharge: p.pricing.makingCharge,
      metalValue: p.pricing.metalValue,
    },
    stock: p.stock,
  };
}

function detail(p: DemoProduct) {
  return {
    ...card(p),
    description: p.description ?? p.shortDescription ?? '',
    stoneDetails: p.stoneDetails,
    size: p.size,
    grossWeight: p.grossWeight,
    stoneWeight: p.stoneWeight,
    diamondClarity: p.diamondClarity,
    diamondColor: p.diamondColor,
    diamondCut: p.diamondCut,
    hsn: p.hsn,
    pricing: p.pricing,
  };
}

/** Only ever expose products in a collection this tenant is entitled to. */
function visible(t: DemoTenant) {
  return t.products.filter((p) => t.categories.includes(p.category as any) && p.status === 'active');
}

function profileOf(t: DemoTenant) {
  const c = t.config;
  return {
    store: {
      slug: t.slug,
      name: c.name,
      tagline: c.tagline ?? null,
      logoUrl: null,
      phone: c.phone,
      email: c.email,
      website: c.website,
      address: c.address,
      gst: c.gst?.gstin
        ? { gstin: c.gst.gstin, legalName: c.gst.legalName ?? c.legalName, state: c.gst.state ?? c.address?.state }
        : null,
      social: {
        instagram: c.social?.instagram ?? null,
        whatsapp: c.social?.whatsapp ?? null,
      },
    },
    themes: t.themes,
    categories: t.categories,
    defaultTheme: t.themes[0] ?? 'gold',
    hero: {
      videoUrl: images.hero?.[t.themes[0] ?? 'gold']?.video ?? null,
      posterUrl: images.hero?.[t.themes[0] ?? 'gold']?.poster ?? null,
      headline: null,
      subtext: null,
    },
    about: null,
    showPrices: true,
    nav: t.categories,
  };
}

/* ------------------------------------------------------------------ listing */

function listProducts(t: DemoTenant, q: Record<string, string>) {
  let items = visible(t);

  if (q.category) items = items.filter((p) => p.category === q.category);
  if (q.type) items = items.filter((p) => p.productType === q.type);
  if (q.purity) items = items.filter((p) => p.purity === q.purity);
  if (q.stock === 'in_stock') items = items.filter((p) => p.stock.status !== 'out_of_stock');
  if (q.maxPrice) items = items.filter((p) => p.pricing.finalPrice <= Number(q.maxPrice));

  if (q.search) {
    const needle = q.search.toLowerCase();
    items = items.filter((p) => [p.name, p.sku, p.productType, p.collectionName, p.shortDescription]
      .filter(Boolean).some((v) => String(v).toLowerCase().includes(needle)));
  }

  const sorted = [...items];
  switch (q.sort) {
    case 'price_asc': sorted.sort((a, b) => a.pricing.finalPrice - b.pricing.finalPrice); break;
    case 'price_desc': sorted.sort((a, b) => b.pricing.finalPrice - a.pricing.finalPrice); break;
    case 'newest': sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break;
    case 'weight': sorted.sort((a, b) => b.netWeight - a.netWeight); break;
    default: sorted.sort((a, b) => Number(b.featured) - Number(a.featured)
      || a.pricing.finalPrice - b.pricing.finalPrice);
  }

  const perPage = Math.max(1, Number(q.perPage ?? 24));
  const page = Math.max(1, Number(q.page ?? 1));
  const pageItems = sorted.slice((page - 1) * perPage, page * perPage);

  // Facets describe the *unfiltered* catalogue for this collection, so the
  // filter dropdowns do not collapse to whatever is already selected.
  const facetBase = q.category ? visible(t).filter((p) => p.category === q.category) : visible(t);
  const prices = facetBase.map((p) => p.pricing.finalPrice);

  return {
    products: pageItems.map(card),
    pagination: { page, pages: Math.max(1, Math.ceil(sorted.length / perPage)), total: sorted.length },
    facets: {
      types: [...new Set(facetBase.map((p) => p.productType))].sort(),
      purities: [...new Set(facetBase.map((p) => p.purity))].sort(),
      collections: [...new Set(facetBase.map((p) => p.collectionName).filter(Boolean))] as string[],
      priceRange: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
    },
  };
}

function homePayload(t: DemoTenant) {
  const items = visible(t);
  const featured = items.filter((p) => p.featured);

  return {
    featured: (featured.length ? featured : items).slice(0, 8).map(card),
    sections: t.categories.map((cat) => {
      const inCat = items.filter((p) => p.category === cat);
      return { category: cat, count: inCat.length, products: inCat.slice(0, 4).map(card) };
    }).filter((s) => s.count > 0),
    newArrivals: [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map(card),
    stats: {
      pieces: items.length,
      collections: new Set(items.map((p) => p.collectionName).filter(Boolean)).size,
      categories: t.categories.length,
    },
    rates: DEMO_RATES,
  };
}

/* ------------------------------------------------------------------- router */

export function handleDemoRequest(method: string, path: string, query: Record<string, string>, body: any) {
  // `path` arrives as /api/... — drop the prefix and split.
  const clean = path.replace(/^\/api/, '').split('?')[0];
  const segments = clean.split('/').filter(Boolean);
  const ctx: Ctx = { method: method.toUpperCase(), segments, query, body };

  if (segments[0] === 'health') {
    return { status: 'demo', platform: platform.name, tenants: TENANTS.map((t) => t.slug) };
  }

  if (segments[0] === 'store') return storeRoutes(ctx);

  // Anything else — auth, business, developer — is a real backend's job.
  throw new DemoUnsupported(`No demo data for ${ctx.method} ${clean}`);
}

function storeRoutes({ method, segments, query, body }: Ctx) {
  const slug = segments[1];
  if (!slug) throw new DemoUnsupported('No store slug');

  const tenant = tenantBySlug(slug);
  // An unknown slug is a genuine 404 even in demo mode — the storefront should
  // say the boutique is not open, because it isn't.
  if (!tenant) {
    const err: any = new Error('This store does not exist.');
    err.demoStatus = 404;
    throw err;
  }

  const rest = segments.slice(2);

  if (!rest.length && method === 'GET') return profileOf(tenant);

  if (rest[0] === 'home' && method === 'GET') return homePayload(tenant);

  if (rest[0] === 'products' && method === 'GET') {
    if (rest[1]) {
      const product = visible(tenant).find((p) => p.id === rest[1] || p.sku === rest[1]);
      if (!product) {
        const err: any = new Error('This piece is no longer available.');
        err.demoStatus = 404;
        throw err;
      }
      const related = visible(tenant)
        .filter((p) => p.id !== product.id && p.category === product.category)
        .slice(0, 4)
        .map(card);
      return { product: detail(product), related };
    }
    return listProducts(tenant, query);
  }

  if (rest[0] === 'enquiries' && method === 'POST') {
    // Nothing to send it to, but the form deserves an honest success so the
    // visitor sees the confirmation copy rather than a failure.
    return {
      ok: true,
      received: { name: body?.name ?? null, email: body?.email ?? null },
      message: copy.contact.successBody,
    };
  }

  throw new DemoUnsupported(`No demo data for ${method} /store/${slug}/${rest.join('/')}`);
}

export const DEMO_META = {
  flagshipSlug: flagship.slug,
  currency: defaults.currency ?? platform.currency,
};
