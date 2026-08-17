/**
 * Boot / route loading screen.
 *
 * A single line drawing of a brilliant cut assembles itself facet by facet.
 * Short by design — under a second of animation, no spinner, no progress lie.
 */
import { motion } from 'framer-motion';
import { platform } from '@config';

export default function LoadingScreen({ label = platform.shortName }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-[300] grid place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-7">
        <motion.svg
          width="64" height="64" viewBox="0 0 64 64" fill="none"
          initial="hidden" animate="show" aria-hidden
        >
          {[
            'M14 24 L22 12 H42 L50 24 L32 52 Z',
            'M14 24 H50',
            'M22 12 L26 24 M42 12 L38 24',
            'M26 24 L32 52 L38 24',
          ].map((d, i) => (
            <motion.path
              key={d}
              d={d}
              stroke="rgb(var(--c-accent))"
              strokeWidth="0.9"
              strokeLinejoin="round"
              variants={{
                hidden: { pathLength: 0, opacity: 0 },
                show: {
                  pathLength: 1,
                  opacity: 1,
                  transition: { duration: 0.75, delay: i * 0.16, ease: [0.16, 1, 0.3, 1] },
                },
              }}
            />
          ))}
        </motion.svg>

        <motion.span
          className="font-display text-[0.95rem] uppercase tracking-[0.42em] text-accent"
          style={{ textIndent: '0.42em' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.55, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          {label}
        </motion.span>
      </div>
    </div>
  );
}

/** Inline variant for panels inside an already-rendered shell. */
export function PanelLoader({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-6">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-12 rounded-card" style={{ opacity: 1 - i * 0.15 }} />
      ))}
    </div>
  );
}
