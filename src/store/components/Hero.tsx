/**
 * Cinematic hero.
 *
 * Supports a configured background video with a graceful poster fallback:
 * the poster paints first, the video fades in only once it can actually play,
 * and on coarse pointers / reduced-motion / save-data the video never loads at
 * all. Each theme gets a different foreground treatment.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { RevealWords } from '../../components/Reveal';
import { useTouch } from '../../lib/hooks';
import { copy, images } from '@config';
import type { ThemeName } from '../../theme/ThemeProvider';

/**
 * Copy and fallback media both come from `shared/site.config.js`. A store that
 * has uploaded its own hero video overrides the config default at runtime.
 */
const DEFAULT_MEDIA = images.hero;
const COPY = copy.hero;

interface HeroProps {
  theme: ThemeName;
  slug: string;
  storeName: string;
  headline?: string | null;
  subtext?: string | null;
  videoUrl?: string | null;
  posterUrl?: string | null;
  primaryHref?: string;
}

export default function Hero({
  theme, slug, storeName, headline, subtext, videoUrl, posterUrl, primaryHref,
}: HeroProps) {
  const key = (theme in COPY ? theme : 'gold') as 'gold' | 'silver' | 'diamond';
  const copyBlock = COPY[key];
  const media = DEFAULT_MEDIA[key];
  const reduced = useReducedMotion();
  const touch = useTouch();

  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ['start start', 'end start'] });
  const mediaY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '38%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  const poster = posterUrl || media.poster;
  const video = videoUrl || media.video || undefined;

  return (
    <section ref={containerRef} className="relative isolate h-[92svh] min-h-[560px] w-full overflow-hidden">
      {/* ---------------------------------------------------------- backdrop */}
      <motion.div className="absolute inset-0 -z-10" style={reduced ? undefined : { y: mediaY }}>
        <HeroMedia poster={poster} video={video} allowVideo={!touch && !reduced} storeName={storeName} />
        <div className="absolute inset-0" style={{ background: 'var(--hero-overlay)' }} />
        {key === 'gold' && <GoldDust />}
        {key === 'diamond' && <PrismEdges />}
        {key === 'silver' && <SilverSweep />}
      </motion.div>

      {/* ----------------------------------------------------------- content */}
      <motion.div
        className="shell relative flex h-full flex-col justify-end pb-[12vh] sm:pb-[14vh]"
        style={reduced ? undefined : { y: contentY, opacity: contentOpacity }}
      >
        <motion.p
          className="script-accent mb-4 !text-white/85"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {copyBlock.eyebrow}
        </motion.p>

        <h1 className={clsx(
          'display max-w-[16ch] text-white',
          key === 'gold' && 'text-display-lg font-light',
          key === 'silver' && 'text-display-md font-medium tracking-tight',
          key === 'diamond' && 'text-display-lg font-normal',
        )}>
          <RevealWords text={headline || copyBlock.headline} delay={0.35} />
        </h1>

        <motion.p
          className="mt-6 max-w-[46ch] text-[1.02rem] leading-relaxed text-white/80 sm:text-[1.12rem]"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
        >
          {subtext || copyBlock.subtext}
        </motion.p>

        <motion.div
          className="mt-10 flex flex-wrap items-center gap-3 sm:gap-4"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 1.05, ease: [0.16, 1, 0.3, 1] }}
        >
          <HeroButton to={`/store/${slug}/collections`} filled>{copyBlock.primaryCta}</HeroButton>
          <HeroButton to={primaryHref ?? `/store/${slug}/c/${key}`}>
            {copyBlock.secondaryCta} <ArrowRight size={15} className="transition-transform duration-500 group-hover:translate-x-1" />
          </HeroButton>
        </motion.div>
      </motion.div>

      <motion.div
        className="absolute inset-x-0 bottom-7 flex justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.4, delay: 1.6 }}
      >
        <motion.span
          className="text-white/55"
          animate={reduced ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown size={22} strokeWidth={1.2} />
        </motion.span>
      </motion.div>
    </section>
  );
}

function HeroButton({ to, children, filled }: { to: string; children: React.ReactNode; filled?: boolean }) {
  return (
    <Link
      to={to}
      className={clsx(
        'group inline-flex h-13 items-center gap-2 px-8 py-4 font-ui text-[0.78rem]',
        'uppercase tracking-[0.2em] transition-all duration-500 ease-luxe rounded-card',
        filled
          ? 'bg-white text-ink hover:bg-white/90'
          : 'border border-white/45 text-white backdrop-blur-sm hover:border-white hover:bg-white/10',
      )}
    >
      {children}
    </Link>
  );
}

/**
 * Poster-first media. The <video> element is only mounted when allowed, and
 * only becomes visible on `canplay`, so a slow connection shows a sharp still
 * rather than a black rectangle.
 */
function HeroMedia({
  poster, video, allowVideo, storeName,
}: { poster: string; video?: string; allowVideo: boolean; storeName: string }) {
  const [ready, setReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Honour the browser's data-saver signal where it exists.
  const saveData = typeof navigator !== 'undefined'
    && (navigator as any).connection?.saveData === true;
  const shouldLoadVideo = Boolean(video) && allowVideo && !saveData;

  useEffect(() => {
    if (!shouldLoadVideo) return;
    const el = videoRef.current;
    if (!el) return;
    // Autoplay only ever succeeds while muted; swallow the rejection quietly.
    el.play().catch(() => setReady(false));
  }, [shouldLoadVideo]);

  return (
    <>
      <img
        src={poster}
        alt={`${storeName} jewellery`}
        className="absolute inset-0 h-full w-full object-cover"
        // React 18 passes unknown camelCase props straight through; the DOM
        // attribute is all-lowercase, so spell it that way.
        {...{ fetchpriority: 'high' }}
        decoding="async"
      />
      {shouldLoadVideo && (
        <video
          ref={videoRef}
          className={clsx(
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-[1400ms] ease-luxe',
            ready ? 'opacity-100' : 'opacity-0',
          )}
          src={video}
          poster={poster}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onCanPlay={() => setReady(true)}
          aria-hidden
        />
      )}
    </>
  );
}

/* ------------------------------------------------- per-theme light effects */

/** Slow golden motes. Twelve of them — enough to feel alive, not enough to distract. */
function GoldDust() {
  const reduced = useReducedMotion();
  if (reduced) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 12 }).map((_, i) => {
        const size = 2 + (i % 3);
        const left = (i * 8.3 + 4) % 100;
        const duration = 16 + (i % 5) * 4;
        return (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${left}%`,
              width: size,
              height: size,
              background: 'radial-gradient(circle, rgba(255,235,190,0.95), rgba(214,178,106,0))',
            }}
            initial={{ y: '105vh', opacity: 0 }}
            animate={{ y: '-10vh', opacity: [0, 0.85, 0.85, 0] }}
            transition={{
              duration, repeat: Infinity, delay: i * 1.6, ease: 'linear',
            }}
          />
        );
      })}
    </div>
  );
}

/** Refraction streaks along the top edge — light bending through a crystal. */
function PrismEdges() {
  const reduced = useReducedMotion();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute -left-1/4 top-0 h-full w-1/2 opacity-40"
        style={{
          background:
            'linear-gradient(105deg, transparent 42%, rgba(255,255,255,0.55) 50%, rgba(186,215,255,0.35) 55%, transparent 62%)',
        }}
        animate={reduced ? undefined : { x: ['0%', '260%'] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', repeatDelay: 3 }}
      />
    </div>
  );
}

/** A single cool sweep — the silver theme stays quieter than the other two. */
function SilverSweep() {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'linear-gradient(120deg, rgba(255,255,255,0.18) 0%, transparent 35%, transparent 65%, rgba(190,205,220,0.22) 100%)',
      }}
    />
  );
}
