/**
 * Collection listing — one route per enabled category, plus an "all" mode.
 *
 * A category the developer has not granted is not in `profile.categories`, so
 * this route renders the not-available state rather than a filtered-empty grid.
 */
import { useMemo, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { SlidersHorizontal, X } from 'lucide-react';
import clsx from 'clsx';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { money } from '../lib/format';
import { Reveal, RevealWords } from '../components/Reveal';
import { Button, EmptyState, Input, Select } from '../components/ui';
import { useStore } from './StoreLayout';
import ProductCard, { ProductCardSkeleton, type StoreProduct } from './components/ProductCard';
import { THEMES } from '../theme/ThemeProvider';
import { copy, images } from '@config';

interface ListPayload {
  products: StoreProduct[];
  pagination: { page: number; pages: number; total: number };
  facets: {
    types: string[]; purities: string[]; collections: string[];
    priceRange: { min: number; max: number } | null;
  };
}

/** Banner imagery and copy per collection, both from the shared config. */
const BANNERS: Record<string, { image: string; line: string; sub: string }> = Object.fromEntries(
  (['gold', 'silver', 'diamond'] as const).map((k) => [
    k, { image: images.collectionBanner[k], ...copy.collectionBanner[k] },
  ]),
);

export default function Collection({ mode = 'category' }: { mode?: 'category' | 'all' }) {
  const { profile, slug } = useStore();
  const { category = '' } = useParams();
  const [params, setParams] = useSearchParams();

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [showFilters, setShowFilters] = useState(false);
  const debouncedSearch = useDebounced(search, 350);

  const sort = params.get('sort') ?? 'featured';
  const type = params.get('type') ?? '';
  const purity = params.get('purity') ?? '';
  const stock = params.get('stock') ?? '';
  const maxPrice = params.get('maxPrice') ?? '';

  const isCategoryMode = mode === 'category';
  const available = !isCategoryMode || profile.categories.includes(category);

  const { data, loading } = useAsync<ListPayload>(
    () => api.get(`/store/${slug}/products`, {
      category: isCategoryMode ? category : undefined,
      search: debouncedSearch || undefined,
      sort, type: type || undefined, purity: purity || undefined,
      stock: stock || undefined, maxPrice: maxPrice || undefined,
      perPage: 48,
    }),
    [slug, category, debouncedSearch, sort, type, purity, stock, maxPrice, isCategoryMode],
  );

  const banner = BANNERS[category] ?? { image: images.collectionBanner.all, ...copy.collectionBanner.all };

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  const activeFilters = useMemo(
    () => [type, purity, stock, maxPrice].filter(Boolean).length,
    [type, purity, stock, maxPrice],
  );

  if (isCategoryMode && !['gold', 'silver', 'diamond'].includes(category)) {
    return <Navigate to={`/store/${slug}`} replace />;
  }

  if (!available) {
    return (
      <div className="pt-40">
        <EmptyState
          title="This collection isn't available here"
          body={`${THEMES[category as keyof typeof THEMES]?.label ?? 'That'} jewellery isn't part of what this boutique offers. Explore what is on the tray instead.`}
          action={<Button onClick={() => window.location.assign(`/store/${slug}`)}>Back to the storefront</Button>}
        />
      </div>
    );
  }

  return (
    <>
      {/* ------------------------------------------------------------ banner */}
      <section className="relative h-[62svh] min-h-[380px] overflow-hidden">
        <img src={banner.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'var(--hero-overlay)' }} />

        <div className="shell relative flex h-full flex-col justify-end pb-16">
          <p className="script-accent mb-3 !text-white/80">
            {data ? `${data.pagination.total} pieces` : 'Loading'}
          </p>
          <h1 className="display max-w-[16ch] text-display-md text-white">
            <RevealWords text={banner.line} />
          </h1>
          <p className="mt-4 max-w-[48ch] text-[1rem] leading-relaxed text-white/75">{banner.sub}</p>
        </div>
      </section>

      {/* ------------------------------------------------------------ toolbar */}
      <div className="sticky top-[68px] z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="shell flex items-center gap-3 py-3.5">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search this collection"
            className="h-10 max-w-[16rem] flex-1"
          />

          <button
            onClick={() => setShowFilters((v) => !v)}
            className={clsx(
              'inline-flex h-10 items-center gap-2 rounded-card border px-4 font-ui text-[0.74rem] uppercase tracking-[0.14em] transition-colors',
              activeFilters ? 'border-accent text-accent' : 'border-line text-muted hover:text-ink',
            )}
          >
            <SlidersHorizontal size={14} />
            Filters
            {activeFilters > 0 && <span className="num">({activeFilters})</span>}
          </button>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden font-ui text-micro uppercase tracking-[0.14em] text-faint sm:inline">Sort</span>
            <Select value={sort} onChange={(e) => setParam('sort', e.target.value)} className="h-10 w-[10.5rem]">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price_asc">Price — low to high</option>
              <option value="price_desc">Price — high to low</option>
            </Select>
          </div>
        </div>

        <motion.div
          initial={false}
          animate={{ height: showFilters ? 'auto' : 0, opacity: showFilters ? 1 : 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <div className="shell grid gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-4">
            <Select value={type} onChange={(e) => setParam('type', e.target.value)} className="h-10">
              <option value="">All types</option>
              {data?.facets.types.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select value={purity} onChange={(e) => setParam('purity', e.target.value)} className="h-10">
              <option value="">All purities</option>
              {data?.facets.purities.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
            <Select value={stock} onChange={(e) => setParam('stock', e.target.value)} className="h-10">
              <option value="">Any availability</option>
              <option value="in_stock">Available now</option>
            </Select>
            <div className="flex items-center gap-2">
              <Select value={maxPrice} onChange={(e) => setParam('maxPrice', e.target.value)} className="h-10 flex-1">
                <option value="">Any price</option>
                {[25000, 50000, 100000, 250000, 500000, 1500000].map((v) => (
                  <option key={v} value={v}>Under {money(v)}</option>
                ))}
              </Select>
              {activeFilters > 0 && (
                <button
                  onClick={() => setParams(new URLSearchParams(sort !== 'featured' ? { sort } : {}), { replace: true })}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-card border border-line text-muted transition-colors hover:text-critical"
                  aria-label="Clear filters"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* --------------------------------------------------------------- grid */}
      <section className="shell py-16 sm:py-20">
        {loading ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : data?.products.length ? (
          <>
            <div className="grid grid-cols-2 gap-x-5 gap-y-14 sm:gap-x-8 lg:grid-cols-4">
              {data.products.map((p, i) => (
                <ProductCard key={p.id} product={p} slug={slug} index={i} />
              ))}
            </div>
            <Reveal className="mt-16 text-center">
              <p className="font-ui text-[0.8rem] uppercase tracking-[0.16em] text-faint">
                Showing {data.products.length} of {data.pagination.total} pieces
              </p>
            </Reveal>
          </>
        ) : (
          <EmptyState
            title={copy.empty.search.title}
            body={copy.empty.search.body}
            action={
              <Button variant="outline" onClick={() => { setSearch(''); setParams(new URLSearchParams(), { replace: true }); }}>
                Clear everything
              </Button>
            }
          />
        )}
      </section>
    </>
  );
}
