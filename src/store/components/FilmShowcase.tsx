/**
 * Full-screen cinematic film section.
 *
 * Behaviour, in order of importance:
 *  - The poster paints immediately; the video only fades in once it can play,
 *    so a slow connection never shows a black rectangle.
 *  - The film is only *loaded* once the section is close to the viewport
 *    (IntersectionObserver), and it pauses whenever it scrolls out of view —
 *    a 1080p loop playing off-screen is the fastest way to drain a battery.
 *  - Muted autoplay is the only kind browsers permit, so sound starts off and
 *    the viewer can unmute deliberately.
 *  - On reduced-motion or save-data, the poster is all that ever loads.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import clsx from 'clsx';
import { copy, images } from '@config';
import { RevealWords } from '../../components/Reveal';

export default function FilmShowcase({ slug, category = 'gold' }: { slug: string; category?: string }) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [shouldLoad, setShouldLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);

  const saveData = typeof navigator !== 'undefined'
    && (navigator as any).connection?.saveData === true;
  const allowed = Boolean(images.showcase.video) && !reduced && !saveData;

  // The title drifts a little slower than the page — depth without parallax noise.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const contentY = useTransform(scrollYProgress, [0, 1], ['12%', '-12%']);

  /* Load only when near the viewport; pause the moment it leaves. */
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || !allowed) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          videoRef.current?.play().catch(() => {});
        } else {
          videoRef.current?.pause();
        }
      },
      { rootMargin: '200px 0px', threshold: 0.01 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [allowed]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) { el.play().catch(() => {}); setPlaying(true); }
    else { el.pause(); setPlaying(false); }
  };

  return (
    <section
      ref={sectionRef}
      className="relative isolate h-[100svh] min-h-[560px] w-full overflow-hidden"
      aria-label={copy.showcase.title}
    >
      {/* ------------------------------------------------------------ media */}
      <img
        src={images.showcase.poster}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
        decoding="async"
      />

      {allowed && shouldLoad && (
        <video
          ref={videoRef}
          className={clsx(
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-[1400ms] ease-luxe',
            ready ? 'opacity-100' : 'opacity-0',
          )}
          src={images.showcase.video ?? undefined}
          poster={images.showcase.poster}
          autoPlay
          loop
          muted={muted}
          playsInline
          preload="auto"
          onCanPlay={() => setReady(true)}
          aria-hidden
        />
      )}

      {/* A darker wash than the hero — this block is type over film. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgb(10 8 6 / 0.62) 0%, rgb(10 8 6 / 0.32) 45%, rgb(10 8 6 / 0.78) 100%)',
        }}
      />

      {/* ---------------------------------------------------------- content */}
      <motion.div
        className="shell relative flex h-full flex-col items-center justify-center text-center"
        style={reduced ? undefined : { y: contentY }}
      >
        <motion.p
          className="script-accent !text-white/85"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-15%' }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          {copy.showcase.eyebrow}
        </motion.p>

        <h2 className="display mt-4 max-w-[15ch] text-display-lg text-white">
          <RevealWords text={copy.showcase.title} />
        </h2>

        <motion.p
          className="mt-7 max-w-[52ch] text-[1.05rem] leading-relaxed text-white/80 sm:text-[1.15rem]"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-15%' }}
          transition={{ duration: 1.1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {copy.showcase.body}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-15%' }}
          transition={{ duration: 1.1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <Link
            to={`/store/${slug}/c/${category}`}
            className="group mt-10 inline-flex h-14 items-center gap-3 rounded-card border border-white/45 px-9 font-ui text-[0.78rem] uppercase tracking-[0.2em] text-white backdrop-blur-sm transition-all duration-500 ease-luxe hover:border-white hover:bg-white/10"
          >
            {copy.showcase.cta}
            <ArrowRight size={15} className="transition-transform duration-500 group-hover:translate-x-1.5" />
          </Link>
        </motion.div>
      </motion.div>

      {/* ------------------------------------------------------- transport */}
      {allowed && shouldLoad && (
        <div className="absolute bottom-7 right-6 z-10 flex gap-2 sm:right-10">
          <FilmButton onClick={togglePlay} label={playing ? 'Pause film' : 'Play film'}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </FilmButton>
          <FilmButton onClick={() => setMuted((m) => !m)} label={muted ? 'Unmute film' : 'Mute film'}>
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </FilmButton>
        </div>
      )}
    </section>
  );
}

function FilmButton({
  children, onClick, label,
}: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 place-items-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-sm transition-colors duration-400 hover:border-white hover:bg-white/20"
    >
      {children}
    </button>
  );
}
