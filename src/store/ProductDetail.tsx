/**
 * Product detail.
 *
 * The pricing breakdown is shown in full — metal value, making, stone, discount
 * and GST as separate lines. Hiding the composition is exactly the practice the
 * transparency pillar on the homepage promises not to follow.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Expand, Phone, X,
} from 'lucide-react';
import clsx from 'clsx';
import { api } from '../lib/api';
import { useAsync, useLockBodyScroll } from '../lib/hooks';
import { money, weight } from '../lib/format';
import { Reveal, RevealWords } from '../components/Reveal';
import { Button, EmptyState, StockBadge } from '../components/ui';
import LoadingScreen from '../components/LoadingScreen';
import { useStore } from './StoreLayout';
import ProductCard, { type StoreProduct } from './components/ProductCard';
import { copy, SHOP_LOADING_NAME } from '@config';

interface DetailPayload {
  product: StoreProduct & {
    description: string;
    stoneDetails?: string;
    size?: string;
    grossWeight: number;
    stoneWeight: number;
    diamondClarity?: string;
    diamondColor?: string;
    diamondCut?: string;
    hsn?: string;
    pricing: {
      metalValue: number; makingCharge: number; stoneCharge: number; gross: number;
      discount: number; taxable: number; gstRate: number; tax: number;
      finalPrice: number; mrp: number; ratePerGram: number;
    } | null;
  };
  related: StoreProduct[];
}

export default function ProductDetail() {
  const { slug, profile } = useStore();
  const { productId = '' } = useParams();
  const { data, loading, error } = useAsync<DetailPayload>(
    () => api.get(`/store/${slug}/products/${productId}`), [slug, productId],
  );

  const [imageIndex, setImageIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  useEffect(() => setImageIndex(0), [productId]);

  if (loading) return <LoadingScreen label={SHOP_LOADING_NAME} />;

  if (error || !data) {
    return (
      <div className="pt-40">
        <EmptyState
          title={copy.empty.productGone.title}
          body={copy.empty.productGone.body}
          action={<Link to={`/store/${slug}/collections`}><Button>Browse the collections</Button></Link>}
        />
      </div>
    );
  }

  const { product, related } = data;
  const p = product.pricing;
  const images = product.images?.length ? product.images : [''];

  return (
    <>
      <div className="shell pt-28 sm:pt-32">
        <Link
          to={`/store/${slug}/c/${product.category}`}
          className="group inline-flex items-center gap-2 font-ui text-[0.74rem] uppercase tracking-[0.16em] text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft size={14} className="transition-transform duration-500 group-hover:-translate-x-1" />
          Back to {product.category}
        </Link>
      </div>

      <div className="shell grid gap-12 pt-8 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:pt-12">
        {/* ------------------------------------------------------- gallery */}
        <div>
          <div className="zoom-frame group relative aspect-[4/5] rounded-card bg-raised">
            <AnimatePresence mode="wait">
              <motion.img
                key={imageIndex}
                src={images[imageIndex]}
                alt={product.name}
                className="h-full w-full object-cover"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </AnimatePresence>

            <button
              onClick={() => setLightbox(true)}
              aria-label="View full screen"
              className="absolute right-4 top-4 z-[3] grid h-10 w-10 place-items-center rounded-full bg-surface/85 text-ink opacity-0 backdrop-blur-sm transition-opacity duration-500 group-hover:opacity-100 focus:opacity-100"
            >
              <Expand size={15} />
            </button>

            {images.length > 1 && (
              <>
                <GalleryArrow side="left" onClick={() => setImageIndex((i) => (i - 1 + images.length) % images.length)} />
                <GalleryArrow side="right" onClick={() => setImageIndex((i) => (i + 1) % images.length)} />
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {images.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  onClick={() => setImageIndex(i)}
                  className={clsx(
                    'relative aspect-square w-20 overflow-hidden rounded-card border transition-all duration-500 ease-luxe sm:w-24',
                    i === imageIndex ? 'border-accent opacity-100' : 'border-line opacity-60 hover:opacity-100',
                  )}
                  aria-label={`View image ${i + 1}`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}

        </div>

        {/* ------------------------------------------------------ information */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <div className="flex flex-wrap items-center gap-3">
              <p className="script-accent-sm">{product.collectionName || product.productType}</p>
              <StockBadge status={product.stock.status} />
            </div>

            <h1 className="display mt-4 text-display-sm text-ink">
              <RevealWords text={product.name} />
            </h1>

            <p className="mt-3 font-ui text-[0.78rem] uppercase tracking-[0.16em] text-faint">
              SKU {product.sku}{product.hsn ? ` · HSN ${product.hsn}` : ''}
            </p>

            {p && (
              <div className="mt-8">
                <div className="flex flex-wrap items-baseline gap-4">
                  <span className="num font-display text-[2.7rem] font-light leading-none text-ink">
                    {money(p.finalPrice)}
                  </span>
                  {p.discount > 0 && (
                    <span className="num font-ui text-[1.05rem] text-faint line-through">{money(p.mrp)}</span>
                  )}
                </div>
                <p className="mt-2 text-[0.8rem] text-muted">
                  Inclusive of {p.gstRate}% GST · price moves with today's metal rate
                </p>
              </div>
            )}

            <p className="mt-8 max-w-[52ch] text-[1rem] leading-[1.85] text-muted">
              {product.description || product.shortDescription}
            </p>

            {/* ------------------------------------------- pricing breakdown */}
            {p && (
              <div className="mt-10 rounded-card border border-line bg-surface p-6">
                <h2 className="font-ui text-micro uppercase tracking-[0.18em] text-accent">
                  How this price is built
                </h2>

                <dl className="mt-5 space-y-2.5">
                  <PriceRow
                    label={`${product.material === 'gold' ? 'Gold' : product.material === 'silver' ? 'Silver' : 'Metal'} value`}
                    hint={`${weight(product.netWeight)} × ${money(p.ratePerGram)}/g`}
                    value={money(p.metalValue)}
                  />
                  {p.makingCharge > 0 && <PriceRow label="Making charges" value={`+ ${money(p.makingCharge)}`} />}
                  {p.stoneCharge > 0 && <PriceRow label="Stone charges" value={`+ ${money(p.stoneCharge)}`} />}
                  {p.discount > 0 && (
                    <PriceRow label="Discount" value={`− ${money(p.discount)}`} tone="accent" />
                  )}

                  <div className="!my-3 h-px bg-line" />

                  <PriceRow label="Taxable value" value={money(p.taxable)} />
                  <PriceRow label={`GST @ ${p.gstRate}%`} value={`+ ${money(p.tax)}`} />

                  <div className="!my-3 h-px bg-line" />

                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="font-ui text-[0.86rem] font-medium uppercase tracking-[0.1em] text-ink">
                      Final price
                    </dt>
                    <dd className="num font-display text-[1.7rem] font-normal text-ink">{money(p.finalPrice)}</dd>
                  </div>
                </dl>
              </div>
            )}

            {/* ------------------------------------------------ specification */}
            <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-line pt-8">
              <Spec label="Material" value={`${product.material} ${product.purity}`} />
              <Spec label="Gross weight" value={weight(product.grossWeight)} />
              <Spec label="Net metal weight" value={weight(product.netWeight)} />
              {product.stoneWeight > 0 && <Spec label="Stone weight" value={weight(product.stoneWeight)} />}
              {product.diamondCarat ? <Spec label="Total carat" value={`${product.diamondCarat.toFixed(2)} ct`} /> : null}
              {product.diamondColor && <Spec label="Colour / clarity" value={`${product.diamondColor} / ${product.diamondClarity}`} />}
              {product.diamondCut && <Spec label="Cut" value={product.diamondCut} />}
              {product.size && <Spec label="Size" value={product.size} />}
              {product.stoneDetails && <Spec label="Stones" value={product.stoneDetails} className="col-span-2" />}
            </div>

            <div className="mt-10 flex flex-wrap gap-3">
              <Link to={`/store/${slug}/contact?piece=${product.sku}`} className="flex-1 sm:flex-none">
                <Button size="lg" className="w-full sm:w-auto" icon={<Phone size={15} />}>
                  Enquire about this piece
                </Button>
              </Link>
              <Link to={`/store/${slug}/c/${product.category}`} className="flex-1 sm:flex-none">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  See similar
                </Button>
              </Link>
            </div>

            <ul className="mt-8 space-y-2.5">
              {copy.productAssurances.map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-[0.86rem] text-muted">
                  <Check size={14} className="mt-0.5 shrink-0 text-accent" />
                  {line}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>

      {/* --------------------------------------------------------- related */}
      {Boolean(related.length) && (
        <section className="shell pt-32">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Also consider</p>
              <h2 className="display mt-3 text-display-sm text-ink">From the same collection</h2>
            </div>
            <Link
              to={`/store/${slug}/c/${product.category}`}
              className="group inline-flex items-center gap-2 font-ui text-[0.76rem] uppercase tracking-[0.16em] text-accent"
            >
              View all <ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-1.5" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
            {related.map((r, i) => <ProductCard key={r.id} product={r} slug={slug} index={i} />)}
          </div>
        </section>
      )}

      <Lightbox
        open={lightbox}
        onClose={() => setLightbox(false)}
        images={images}
        index={imageIndex}
        setIndex={setImageIndex}
        title={product.name}
      />
    </>
  );
}

/* ------------------------------------------------------------------ pieces */

function PriceRow({
  label, value, hint, tone,
}: { label: string; value: string; hint?: string; tone?: 'accent' }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-[0.88rem] text-muted">
        {label}
        {hint && <span className="ml-2 text-[0.76rem] text-faint">{hint}</span>}
      </dt>
      <dd className={clsx('num text-[0.92rem] tabular-nums', tone === 'accent' ? 'text-accent' : 'text-ink')}>
        {value}
      </dd>
    </div>
  );
}

function Spec({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="font-ui text-micro uppercase tracking-[0.14em] text-faint">{label}</dt>
      <dd className="mt-1 text-[0.92rem] capitalize text-ink">{value}</dd>
    </div>
  );
}

function GalleryArrow({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      onClick={onClick}
      aria-label={side === 'left' ? 'Previous image' : 'Next image'}
      className={clsx(
        'absolute top-1/2 z-[3] grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full',
        'bg-surface/85 text-ink backdrop-blur-sm transition-all duration-500 ease-luxe',
        'opacity-0 group-hover:opacity-100 focus:opacity-100',
        side === 'left' ? 'left-4' : 'right-4',
      )}
    >
      <Icon size={18} />
    </button>
  );
}

function Lightbox({
  open, onClose, images, index, setIndex, title,
}: {
  open: boolean; onClose: () => void; images: string[];
  index: number; setIndex: (i: number) => void; title: string;
}) {
  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((index + 1) % images.length);
      if (e.key === 'ArrowLeft') setIndex((index - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, index, images.length, onClose, setIndex]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col bg-ink/95 backdrop-blur-md"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center justify-between px-6 py-5">
            <span className="font-display text-[1.1rem] font-light text-white/90">{title}</span>
            <button onClick={onClose} aria-label="Close" className="p-2 text-white/70 hover:text-white">
              <X size={22} />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 pb-6">
            <AnimatePresence mode="wait">
              <motion.img
                key={index}
                src={images[index]}
                alt={title}
                className="max-h-full max-w-full object-contain"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
            </AnimatePresence>

            {images.length > 1 && (
              <>
                <button
                  onClick={() => setIndex((index - 1 + images.length) % images.length)}
                  className="absolute left-4 grid h-12 w-12 place-items-center rounded-full border border-white/20 text-white/80 transition-colors hover:bg-white/10"
                  aria-label="Previous"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={() => setIndex((index + 1) % images.length)}
                  className="absolute right-4 grid h-12 w-12 place-items-center rounded-full border border-white/20 text-white/80 transition-colors hover:bg-white/10"
                  aria-label="Next"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>

          <div className="flex justify-center gap-2 pb-8">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                aria-label={`Image ${i + 1}`}
                className={clsx('h-1 rounded-full transition-all duration-500',
                  i === index ? 'w-8 bg-white' : 'w-4 bg-white/30')}
              />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
