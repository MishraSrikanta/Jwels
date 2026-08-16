/**
 * Product card with the signature zoom interaction.
 *
 * On pointer devices: the frame stays fixed and only the image scales to 1.08
 * over 1.1s, a sheen sweeps across, and a detail drawer rises from the bottom.
 * On touch devices there is no hover, so the drawer is always visible and a tap
 * toggles the zoom before navigating — no information is hidden behind hover.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { money, weight } from '../../lib/format';
import { useTouch } from '../../lib/hooks';

export interface StoreProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  productType: string;
  purity: string;
  material: string;
  netWeight: number;
  images: string[];
  featured?: boolean;
  shortDescription?: string;
  collectionName?: string;
  diamondCarat?: number;
  pricing: {
    finalPrice: number;
    mrp: number;
    discount: number;
    makingCharge: number;
    metalValue: number;
  } | null;
  stock: { status: string; available: number };
}

interface Props {
  product: StoreProduct;
  slug: string;
  index?: number;
  /** `feature` renders a taller, wider frame for editorial rows. */
  size?: 'default' | 'feature' | 'compact';
}

export default function ProductCard({ product, slug, index = 0, size = 'default' }: Props) {
  const touch = useTouch();
  const [active, setActive] = useState(false);

  const p = product.pricing;
  const hasDiscount = Boolean(p && p.discount > 0);
  const soldOut = product.stock.status === 'out_of_stock';

  const aspect = {
    default: 'aspect-[4/5]',
    feature: 'aspect-[3/4] sm:aspect-[4/5]',
    compact: 'aspect-square',
  }[size];

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8%' }}
      transition={{ duration: 0.95, delay: Math.min(index * 0.07, 0.4), ease: [0.16, 1, 0.3, 1] }}
      className="group relative"
    >
      <Link
        to={`/store/${slug}/product/${product.id}`}
        className="block focus:outline-none"
        onTouchStart={() => setActive(true)}
        aria-label={`${product.name}, ${p ? money(p.finalPrice) : 'price on request'}`}
      >
        <div
          className={clsx('zoom-frame bg-raised rounded-card', aspect)}
          data-active={touch && active ? 'true' : undefined}
        >
          <img
            src={product.images?.[0]}
            alt={product.name}
            loading={index < 4 ? 'eager' : 'lazy'}
            decoding="async"
            className="h-full w-full object-cover"
          />

          {/* Corner marks */}
          <div className="pointer-events-none absolute left-3 top-3 z-[2] flex flex-col gap-1.5">
            {product.featured && (
              <span className="bg-ink/80 px-2.5 py-1 font-ui text-[0.6rem] uppercase tracking-[0.18em] text-canvas backdrop-blur-sm">
                Signature
              </span>
            )}
            {hasDiscount && (
              <span className="bg-accent px-2.5 py-1 font-ui text-[0.6rem] uppercase tracking-[0.18em] text-accent-ink">
                {money(p!.discount)} off
              </span>
            )}
          </div>

          {soldOut && (
            <div className="absolute inset-0 z-[2] grid place-items-center bg-canvas/55 backdrop-blur-[2px]">
              <span className="border border-ink/25 bg-surface/80 px-4 py-2 font-ui text-[0.65rem] uppercase tracking-[0.22em] text-ink">
                Made to order
              </span>
            </div>
          )}

          {/* Detail drawer — hover-revealed on pointer, always shown on touch. */}
          <div
            className={clsx(
              'absolute inset-x-0 bottom-0 z-[2] px-4 pb-4 pt-10',
              'bg-gradient-to-t from-ink/70 via-ink/35 to-transparent',
              'transition-all duration-700 ease-luxe',
              touch
                ? 'translate-y-0 opacity-100'
                : 'translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100',
            )}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-[0.68rem] uppercase tracking-[0.14em] text-white/85">
              <span>{product.purity}</span>
              <span className="h-px w-3 bg-white/40" />
              <span>{weight(product.netWeight)}</span>
              {product.diamondCarat ? (
                <>
                  <span className="h-px w-3 bg-white/40" />
                  <span>{product.diamondCarat.toFixed(2)} ct</span>
                </>
              ) : null}
            </div>
            {p && p.makingCharge > 0 && (
              <p className="mt-1.5 text-[0.72rem] text-white/65">
                Making {money(p.makingCharge)} included
              </p>
            )}
          </div>
        </div>

        {/* ---------------------------------------------------------- caption */}
        <div className="pt-4">
          <p className="font-ui text-micro uppercase tracking-[0.16em] text-muted">
            {product.collectionName || product.productType}
          </p>
          <h3 className="mt-1.5 font-display text-[1.32rem] font-light leading-snug tracking-tight text-ink transition-colors duration-500 group-hover:text-accent">
            {product.name}
          </h3>

          {p ? (
            <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
              <span className="num font-ui text-[1.02rem] font-medium text-ink">
                {money(p.finalPrice)}
              </span>
              {hasDiscount && (
                <span className="num font-ui text-[0.82rem] text-faint line-through">
                  {money(p.mrp)}
                </span>
              )}
            </div>
          ) : (
            <p className="mt-2 font-ui text-[0.85rem] text-muted">Price on request</p>
          )}

          <p className="mt-1.5 font-ui text-[0.72rem] uppercase tracking-[0.14em] text-faint">
            {product.sku}
          </p>
        </div>
      </Link>
    </motion.article>
  );
}

/** Loading placeholder that matches the card's proportions exactly. */
export function ProductCardSkeleton({ size = 'default' }: { size?: 'default' | 'feature' | 'compact' }) {
  const aspect = { default: 'aspect-[4/5]', feature: 'aspect-[3/4] sm:aspect-[4/5]', compact: 'aspect-square' }[size];
  return (
    <div>
      <div className={clsx('skeleton rounded-card', aspect)} />
      <div className="skeleton mt-4 h-2.5 w-20 rounded" />
      <div className="skeleton mt-2.5 h-4 w-3/4 rounded" />
      <div className="skeleton mt-2.5 h-3.5 w-24 rounded" />
    </div>
  );
}
