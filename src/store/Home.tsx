/**
 * Storefront homepage.
 *
 * Section order follows the brief: hero, featured, one editorial block per
 * *enabled* collection, craftsmanship, why-choose-us, featured grid, store
 * experience, CTA. Collections the developer has not granted never render —
 * they are absent from the API response, not hidden with CSS.
 */
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Award, Gem, Scale, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import { api } from '../lib/api';
import { useAsync, useCountUp } from '../lib/hooks';
import { money, number } from '../lib/format';
import { Reveal, RevealGroup, RevealItem, RevealWords, Parallax } from '../components/Reveal';
import { EmptyState, JewelGlyph } from '../components/ui';
import { useStore } from './StoreLayout';
import Hero from './components/Hero';
import ProductCard, { ProductCardSkeleton, type StoreProduct } from './components/ProductCard';
import FilmShowcase from './components/FilmShowcase';
import { THEMES } from '../theme/ThemeProvider';
import { copy, images } from '@config';

interface HomePayload {
  featured: StoreProduct[];
  sections: { category: string; products: StoreProduct[]; count: number }[];
  newArrivals: StoreProduct[];
  stats: { pieces: number; collections: number; categories: number };
  rates: Record<string, Record<string, number>>;
}

/**
 * Editorial copy and imagery for each collection come from the shared config,
 * so a rebrand never requires touching this component.
 */
const EDITORIAL = Object.fromEntries(
  (['gold', 'silver', 'diamond'] as const).map((k) => [k, { ...copy.editorial[k], image: images.editorial[k] }]),
) as Record<string, { eyebrow: string; title: string; body: string; note: string; image: string }>;

const STEPS = copy.craftsmanship.steps;

const PILLAR_ICONS: Record<string, typeof Gem> = {
  shield: ShieldCheck, gem: Gem, award: Award, scale: Scale,
};
const PILLARS = copy.whyChooseUs.pillars.map((p) => ({ ...p, Icon: PILLAR_ICONS[p.icon] ?? Gem }));

export default function Home() {
  const { profile, slug } = useStore();
  const { data, loading } = useAsync<HomePayload>(() => api.get(`/store/${slug}/home`), [slug]);

  const theme = (profile.defaultTheme ?? profile.themes[0] ?? 'gold') as 'gold' | 'silver' | 'diamond';

  return (
    <>
      <Hero
        theme={theme}
        slug={slug}
        storeName={profile.store.name}
        headline={profile.hero.headline}
        subtext={profile.hero.subtext}
        videoUrl={profile.hero.videoUrl}
        posterUrl={profile.hero.posterUrl}
      />

      <RateTicker rates={data?.rates ?? {}} />

      {/* ------------------------------------------------- featured selection */}
      <section className="shell pt-28 sm:pt-36">
        <SectionHead
          eyebrow={copy.featured.eyebrow}
          title={copy.featured.title}
          action={{ to: `/store/${slug}/collections`, label: copy.featured.action }}
        />

        <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : data?.featured.slice(0, 4).map((p, i) => (
                <ProductCard key={p.id} product={p} slug={slug} index={i} />
              ))}
        </div>

        {!loading && !data?.featured.length && (
          <EmptyState
            title={copy.empty.collection.title}
            body={copy.empty.collection.body}
          />
        )}
      </section>

      {/* Third block from the top: the full-screen film. */}
      <FilmShowcase slug={slug} category={theme} />

      {/* ------------------------------------ one editorial block per collection */}
      {data?.sections.map((section, i) => (
        <CollectionEditorial
          key={section.category}
          slug={slug}
          category={section.category}
          products={section.products}
          count={section.count}
          flip={i % 2 === 1}
        />
      ))}

      <Craftsmanship />
      <WhyChooseUs />

      {/* -------------------------------------------------------- new arrivals */}
      {Boolean(data?.newArrivals.length) && (
        <section className="shell pt-28 sm:pt-36">
          <SectionHead eyebrow={copy.newArrivals.eyebrow} title={copy.newArrivals.title} />
          <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
            {data!.newArrivals.slice(0, 4).map((p, i) => (
              <ProductCard key={p.id} product={p} slug={slug} index={i} />
            ))}
          </div>
        </section>
      )}

      <StoreExperience stats={data?.stats} />
      <ClosingCta slug={slug} />
    </>
  );
}

/* ------------------------------------------------------------ section head */

export function SectionHead({
  eyebrow, title, body, action, align = 'left',
}: {
  eyebrow: string; title: string; body?: string;
  action?: { to: string; label: string }; align?: 'left' | 'center';
}) {
  return (
    <Reveal className={clsx(
      'flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between',
      align === 'center' && 'sm:flex-col sm:items-center sm:text-center',
    )}>
      <div className={clsx('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
        <p className="script-accent">{eyebrow}</p>
        <h2 className="display mt-4 text-display-sm text-ink">{title}</h2>
        {body && <p className="mt-4 max-w-[52ch] text-[1rem] leading-relaxed text-muted">{body}</p>}
      </div>
      {action && (
        <Link
          to={action.to}
          className="group inline-flex shrink-0 items-center gap-2 font-ui text-[0.76rem] uppercase tracking-[0.18em] text-accent"
        >
          {action.label}
          <ArrowRight size={14} className="transition-transform duration-500 ease-luxe group-hover:translate-x-1.5" />
        </Link>
      )}
    </Reveal>
  );
}

/* -------------------------------------------------------------- rate ticker */

function RateTicker({ rates }: { rates: Record<string, Record<string, number>> }) {
  const entries = Object.entries(rates).flatMap(([material, table]) =>
    Object.entries(table)
      .filter(([, v]) => v > 0)
      .map(([purity, value]) => ({ material, purity, value })));

  if (!entries.length) return null;

  return (
    <div className="border-y border-line bg-surface/60">
      <div className="shell flex flex-wrap items-center gap-x-10 gap-y-3 py-4">
        <span className="font-ui text-micro uppercase tracking-[0.2em] text-accent">
          Today's Rates
        </span>
        {entries.map(({ material, purity, value }) => (
          <span key={`${material}-${purity}`} className="font-ui text-[0.82rem] text-muted">
            <span className="uppercase tracking-[0.1em]">{material} {purity}</span>
            <span className="num ml-2 text-ink">{money(value)}</span>
            <span className="text-faint">/g</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------- collection editorial row */

function CollectionEditorial({
  slug, category, products, count, flip,
}: { slug: string; category: string; products: StoreProduct[]; count: number; flip: boolean }) {
  const block = EDITORIAL[category];
  const meta = THEMES[category as keyof typeof THEMES];
  if (!block) return null;

  return (
    <section className="relative pt-32 sm:pt-40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[60%]" style={{ background: 'var(--section-wash)' }} />

      <div className="shell relative">
        <div className={clsx(
          'grid items-center gap-12 lg:grid-cols-2 lg:gap-20',
          flip && 'lg:[&>*:first-child]:order-2',
        )}>
          <Parallax strength={50} className="overflow-hidden rounded-card">
            <div className="zoom-frame aspect-[4/5] rounded-card sm:aspect-[3/4]">
              <img src={block.image} alt={`${meta?.label} collection`} loading="lazy"
                className="h-full w-full object-cover" />
            </div>
          </Parallax>

          <div>
            <Reveal>
              <p className="script-accent">{block.eyebrow}</p>
              <h2 className="display mt-5 text-display-sm text-ink">
                <RevealWords text={block.title} />
              </h2>
              <p className="mt-6 max-w-[46ch] text-[1rem] leading-[1.85] text-muted">{block.body}</p>

              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-line pt-6">
                <Stat label="Pieces" value={number(count)} />
                <Stat label="Purity" value={block.note} />
              </div>

              <Link
                to={`/store/${slug}/c/${category}`}
                className="group mt-9 inline-flex items-center gap-3 border-b border-ink/25 pb-2 font-ui text-[0.78rem] uppercase tracking-[0.2em] text-ink transition-colors duration-500 hover:border-accent hover:text-accent"
              >
                Explore {meta?.label ?? category}
                <ArrowRight size={15} className="transition-transform duration-500 ease-luxe group-hover:translate-x-1.5" />
              </Link>
            </Reveal>
          </div>
        </div>

        {Boolean(products.length) && (
          <RevealGroup className="mt-16 grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
            {products.slice(0, 4).map((p, i) => (
              <RevealItem key={p.id}>
                <ProductCard product={p} slug={slug} index={i} size="compact" />
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-ui text-micro uppercase tracking-[0.16em] text-faint">{label}</p>
      <p className="num mt-1 font-display text-[1.4rem] font-light text-ink">{value}</p>
    </div>
  );
}

/* ------------------------------------------------------------ craftsmanship */

function Craftsmanship() {
  return (
    <section className="mt-32 border-y border-line bg-raised/30 py-24 sm:mt-40 sm:py-32">
      <div className="shell">
        <SectionHead
          eyebrow={copy.craftsmanship.eyebrow}
          title={copy.craftsmanship.title}
          body={copy.craftsmanship.body}
        />

        <RevealGroup className="mt-16 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <RevealItem key={s.n}>
              <div className="border-t border-accent/40 pt-6">
                <span className="num font-display text-[2.6rem] font-light leading-none text-accent/45">{s.n}</span>
                <h3 className="mt-4 font-display text-[1.45rem] font-light tracking-tight text-ink">{s.title}</h3>
                <p className="mt-3 text-[0.9rem] leading-relaxed text-muted">{s.body}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ why choose us */

function WhyChooseUs() {
  return (
    <section className="shell pt-28 sm:pt-36">
      <SectionHead eyebrow={copy.whyChooseUs.eyebrow} title={copy.whyChooseUs.title} align="center" />

      <RevealGroup className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map(({ Icon, title, body }) => (
          <RevealItem key={title}>
            <div className="glass h-full rounded-card p-8 transition-transform duration-700 ease-luxe hover:-translate-y-1.5">
              <Icon size={26} strokeWidth={1.1} className="text-accent" />
              <h3 className="mt-6 font-display text-[1.4rem] font-light tracking-tight text-ink">{title}</h3>
              <p className="mt-3 text-[0.88rem] leading-relaxed text-muted">{body}</p>
            </div>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  );
}

/* ---------------------------------------------------------- store experience */

function StoreExperience({ stats }: { stats?: { pieces: number; collections: number; categories: number } }) {
  const pieces = useCountUp(stats?.pieces ?? 0);
  const years = useCountUp(52);
  const hours = useCountUp(70);

  return (
    <section className="relative mt-32 sm:mt-40">
      <div className="relative h-[70vh] min-h-[440px] overflow-hidden">
        <Parallax strength={90} className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1531995811006-35cb42e1a022?auto=format&fit=crop&w=2000&q=80"
            alt="The showroom"
            loading="lazy"
            className="h-[120%] w-full object-cover"
          />
        </Parallax>
        <div className="absolute inset-0 bg-ink/45" />

        <div className="shell relative flex h-full flex-col justify-center">
          <Reveal>
            <p className="script-accent !text-white/80">{copy.showroom.eyebrow}</p>
            <h2 className="display mt-5 max-w-[18ch] text-display-sm text-white">
              {copy.showroom.title}
            </h2>
            <p className="mt-5 max-w-[44ch] text-[1rem] leading-relaxed text-white/75">
              {copy.showroom.body}
            </p>
          </Reveal>

          <div className="mt-14 flex flex-wrap gap-x-16 gap-y-8 border-t border-white/20 pt-8">
            <BigStat refEl={pieces.ref} value={Math.round(pieces.value)} label="Pieces in the tray" />
            <BigStat refEl={years.ref} value={Math.round(years.value)} label="Years at the bench" />
            <BigStat refEl={hours.ref} value={Math.round(hours.value)} label="Hours on a bridal set" suffix="+" />
          </div>
        </div>
      </div>
    </section>
  );
}

function BigStat({
  refEl, value, label, suffix,
}: { refEl: any; value: number; label: string; suffix?: string }) {
  return (
    <div ref={refEl}>
      <p className="num font-display text-[3rem] font-light leading-none text-white sm:text-[3.8rem]">
        {number(value)}{suffix}
      </p>
      <p className="mt-2 font-ui text-micro uppercase tracking-[0.18em] text-white/60">{label}</p>
    </div>
  );
}

/* ---------------------------------------------------------------- closing CTA */

function ClosingCta({ slug }: { slug: string }) {
  return (
    <section className="relative overflow-hidden pt-32 sm:pt-40">
      <div className="shell relative flex flex-col items-center pb-8 text-center">
        <Reveal>
          <JewelGlyph size={52} className="mx-auto opacity-60" />
          <p className="script-accent mt-7">{copy.closingCta.eyebrow}</p>
          <h2 className="display mt-5 max-w-[14ch] text-display-md text-ink">
            <RevealWords text={copy.closingCta.title} />
          </h2>
          <p className="mx-auto mt-6 max-w-[46ch] text-[1rem] leading-relaxed text-muted">
            {copy.closingCta.body}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={`/store/${slug}/contact`}
              className="inline-flex h-14 items-center rounded-card bg-ink px-9 font-ui text-[0.76rem] uppercase tracking-[0.2em] text-canvas transition-colors duration-500 hover:bg-accent"
            >
              {copy.closingCta.primary}
            </Link>
            <Link
              to={`/store/${slug}/collections`}
              className="group inline-flex h-14 items-center gap-2 rounded-card border border-ink/25 px-9 font-ui text-[0.76rem] uppercase tracking-[0.2em] text-ink transition-colors duration-500 hover:border-ink"
            >
              {copy.closingCta.secondary}
              <ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
