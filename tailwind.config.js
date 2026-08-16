/**
 * Every colour here resolves to a CSS custom property carrying an RGB triplet,
 * so a single `data-theme` swap on <html> re-skins the whole application while
 * Tailwind's opacity modifiers (`bg-surface/60`) keep working.
 */
const token = (name) => `rgb(var(${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('--c-canvas'),
        surface: token('--c-surface'),
        raised: token('--c-raised'),
        ink: token('--c-ink'),
        muted: token('--c-muted'),
        faint: token('--c-faint'),
        line: token('--c-line'),
        accent: token('--c-accent'),
        'accent-soft': token('--c-accent-soft'),
        'accent-ink': token('--c-accent-ink'),
        halo: token('--c-halo'),
        positive: token('--c-positive'),
        warning: token('--c-warning'),
        critical: token('--c-critical'),
      },
      fontFamily: {
        display: 'var(--font-display)',
        script: 'var(--font-script)',
        body: 'var(--font-body)',
        ui: 'var(--font-ui)',
        mono: 'var(--font-mono)',
      },
      fontSize: {
        // An editorial scale — the storefront leans on the top three sizes.
        micro: ['0.72rem', { lineHeight: '1.15rem', letterSpacing: '0.16em' }],
        eyebrow: ['0.8rem', { lineHeight: '1.3rem', letterSpacing: '0.28em' }],
        'display-sm': ['clamp(2.3rem, 4vw, 3.4rem)', { lineHeight: '1.06' }],
        'display-md': ['clamp(3.1rem, 6.2vw, 5.4rem)', { lineHeight: '1.0' }],
        'display-lg': ['clamp(3.8rem, 9.5vw, 8.6rem)', { lineHeight: '0.92' }],
        'display-xl': ['clamp(4.6rem, 14vw, 13rem)', { lineHeight: '0.86' }],
      },
      letterSpacing: {
        tightest: '-0.045em',
        luxe: '0.22em',
        wider: '0.34em',
      },
      borderRadius: {
        card: 'var(--radius-card)',
        pill: '999px',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        lift: 'var(--shadow-lift)',
        glow: 'var(--shadow-glow)',
      },
      transitionTimingFunction: {
        luxe: 'cubic-bezier(0.16, 1, 0.3, 1)',
        silk: 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      backdropBlur: { xs: '2px' },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translate3d(0, 22px, 0)' },
          to: { opacity: '1', transform: 'none' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.9s cubic-bezier(0.16,1,0.3,1) both',
        shimmer: 'shimmer 2.4s linear infinite',
        float: 'float 7s ease-in-out infinite',
        'spin-slow': 'spin-slow 14s linear infinite',
      },
    },
  },
  plugins: [],
};
