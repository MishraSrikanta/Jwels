/** Shared primitives. Deliberately quiet — the jewellery is the loud part. */
import {
  createContext, forwardRef, useContext, useEffect, useState,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, Loader2, X } from 'lucide-react';
import clsx from 'clsx';
import { useLockBodyScroll } from '../lib/hooks';

/* ------------------------------------------------------------------ Button */

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'link';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-ink text-canvas hover:bg-accent border border-transparent',
  secondary:
    'bg-raised text-ink hover:bg-line border border-line',
  outline:
    'bg-transparent text-ink border border-ink/25 hover:border-ink hover:bg-ink hover:text-canvas',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-raised border border-transparent',
  danger:
    'bg-critical text-white hover:opacity-90 border border-transparent',
  link:
    'bg-transparent text-accent underline-offset-4 hover:underline border-none px-0 h-auto',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[0.8rem]',
  md: 'h-11 px-5 text-[0.85rem]',
  lg: 'h-14 px-8 text-[0.9rem]',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-card font-ui font-medium',
        'uppercase tracking-[0.14em] transition-all duration-500 ease-luxe',
        'disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap',
        VARIANTS[variant],
        variant !== 'link' && SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : icon}
      {children}
    </button>
  );
});

/* ------------------------------------------------------------------- Fields */

export function Field({
  label, hint, error, required, children, className,
}: {
  label?: string; hint?: string; error?: string; required?: boolean;
  children: ReactNode; className?: string;
}) {
  return (
    <label className={clsx('block', className)}>
      {label && (
        <span className="mb-1.5 flex items-center gap-1 text-micro uppercase tracking-[0.14em] text-muted font-ui">
          {label}
          {required && <span className="text-critical">*</span>}
        </span>
      )}
      {children}
      {error ? (
        <span className="mt-1.5 flex items-center gap-1 text-[0.75rem] text-critical">
          <AlertCircle size={12} /> {error}
        </span>
      ) : hint ? (
        <span className="mt-1.5 block text-[0.75rem] text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

const controlBase =
  'w-full rounded-card border border-line bg-surface px-3.5 text-[0.9rem] text-ink '
  + 'placeholder:text-faint transition-colors duration-300 '
  + 'focus:border-accent focus:outline-none disabled:bg-raised disabled:text-muted';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...rest }, ref) {
    return <input ref={ref} className={clsx(controlBase, 'h-11', className)} {...rest} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...rest }, ref) {
    return <textarea ref={ref} className={clsx(controlBase, 'py-2.5 leading-relaxed', className)} {...rest} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...rest }, ref) {
    return (
      <select ref={ref} className={clsx(controlBase, 'h-11 pr-8 appearance-none cursor-pointer', className)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%238a8a8a' stroke-width='1.4' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 12px center',
        }}
        {...rest}
      >
        {children}
      </select>
    );
  },
);

export function Switch({
  checked, onChange, label, disabled,
}: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative h-6 w-11 shrink-0 rounded-pill transition-colors duration-400 ease-luxe',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        checked ? 'bg-accent' : 'bg-line',
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 38 }}
        className={clsx(
          'absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow-soft',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ Badges */

export function Badge({
  tone = 'neutral', children, className, dot,
}: {
  tone?: 'neutral' | 'positive' | 'warning' | 'critical' | 'accent';
  children: ReactNode; className?: string; dot?: boolean;
}) {
  const tones = {
    neutral: 'bg-raised text-muted border-line',
    positive: 'bg-positive/10 text-positive border-positive/25',
    warning: 'bg-warning/10 text-warning border-warning/25',
    critical: 'bg-critical/10 text-critical border-critical/25',
    accent: 'bg-accent/10 text-accent border-accent/25',
  };
  return (
    <span className={clsx(
      'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5',
      'text-[0.68rem] font-ui font-medium uppercase tracking-[0.12em] whitespace-nowrap',
      tones[tone], className,
    )}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function StockBadge({ status }: { status: string }) {
  const map = {
    in_stock: { tone: 'positive' as const, label: 'In Stock' },
    low_stock: { tone: 'warning' as const, label: 'Low Stock' },
    out_of_stock: { tone: 'critical' as const, label: 'Out of Stock' },
  };
  const s = map[status as keyof typeof map] ?? map.out_of_stock;
  return <Badge tone={s.tone} dot>{s.label}</Badge>;
}

/* ------------------------------------------------------------------- Modal */

export function Modal({
  open, onClose, title, description, children, footer, size = 'md',
}: {
  open: boolean; onClose: () => void; title?: string; description?: string;
  children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center p-0 sm:p-6">
          <motion.div
            className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={clsx(
              'relative w-full bg-surface border border-line shadow-lift',
              'rounded-t-2xl sm:rounded-card max-h-[92vh] flex flex-col',
              widths[size],
            )}
            initial={{ opacity: 0, y: 30, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.99 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            {(title || description) && (
              <header className="flex items-start justify-between gap-6 border-b border-line px-6 py-5">
                <div>
                  {title && <h2 className="font-display text-2xl tracking-tight">{title}</h2>}
                  {description && <p className="mt-1 text-[0.85rem] text-muted">{description}</p>}
                </div>
                <button onClick={onClose} aria-label="Close"
                  className="-mr-1 rounded-full p-1.5 text-muted transition-colors hover:bg-raised hover:text-ink">
                  <X size={18} />
                </button>
              </header>
            )}
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && (
              <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4">
                {footer}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ------------------------------------------------------------------- Toast */

type Toast = { id: number; message: string; tone: 'success' | 'error' | 'info' };
const ToastContext = createContext<{ push: (m: string, t?: Toast['tone']) => void }>({ push: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = (message: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4600);
  };

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed bottom-6 right-6 z-[200] flex w-[min(24rem,calc(100vw-3rem))] flex-col gap-2">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.97 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className={clsx(
                  'pointer-events-auto flex items-start gap-3 rounded-card border px-4 py-3 shadow-lift',
                  'bg-surface text-[0.85rem] leading-snug',
                  t.tone === 'success' && 'border-positive/30',
                  t.tone === 'error' && 'border-critical/30',
                  t.tone === 'info' && 'border-line',
                )}
              >
                <span className={clsx(
                  'mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-white',
                  t.tone === 'success' && 'bg-positive',
                  t.tone === 'error' && 'bg-critical',
                  t.tone === 'info' && 'bg-accent',
                )}>
                  {t.tone === 'error' ? <AlertCircle size={11} /> : <Check size={11} />}
                </span>
                <span className="text-ink">{t.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ------------------------------------------------------- States & scaffolds */

export function Spinner({ className }: { className?: string }) {
  return <Loader2 size={18} className={clsx('animate-spin text-accent', className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton rounded-card', className)} />;
}

/**
 * Elegant empty state. Never "Nothing here." — always names the absence in the
 * language of the shop and offers the next action.
 */
export function EmptyState({
  title, body, action, icon,
}: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-6 opacity-70">
        {icon ?? <JewelGlyph />}
      </div>
      <h3 className="font-display text-2xl font-light tracking-tight text-ink">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-[0.9rem] leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

/** A hand-drawn brilliant-cut outline, used wherever an illustration is needed. */
export function JewelGlyph({ size = 72, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <g stroke="rgb(var(--c-accent))" strokeWidth="0.9" strokeLinejoin="round" opacity="0.85">
        <path d="M14 24 L22 12 H42 L50 24 L32 52 Z" />
        <path d="M14 24 H50" />
        <path d="M22 12 L26 24 L32 52 L38 24 L42 12" />
        <path d="M26 24 H38" />
      </g>
      <path d="M32 52 L14 24" stroke="rgb(var(--c-halo))" strokeWidth="0.9" opacity="0.5" />
    </svg>
  );
}

/** Full-bleed access denial shown when a route is outside the plan. */
export function FeatureLocked({
  feature, description,
}: { feature: string; description?: string }) {
  return (
    <EmptyState
      title={`${feature} isn't part of your plan`}
      body={description ?? 'Your platform administrator controls which modules are available to this store. Get in touch to have it enabled.'}
      icon={<JewelGlyph size={64} />}
    />
  );
}

/* -------------------------------------------------------------------- Tabs */

export function Tabs({
  tabs, active, onChange, className,
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string; onChange: (id: string) => void; className?: string;
}) {
  return (
    <div className={clsx('flex gap-1 overflow-x-auto border-b border-line', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={clsx(
            'relative whitespace-nowrap px-4 py-3 font-ui text-[0.8rem] uppercase tracking-[0.12em]',
            'transition-colors duration-300',
            active === tab.id ? 'text-ink' : 'text-muted hover:text-ink',
          )}
        >
          {tab.label}
          {tab.count !== undefined && <span className="ml-1.5 text-faint num">{tab.count}</span>}
          {active === tab.id && (
            <motion.span
              layoutId={`tab-${tabs.map((t) => t.id).join()}`}
              className="absolute inset-x-0 -bottom-px h-[2px] bg-accent"
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------- Table */

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx('w-full overflow-x-auto', className)}>
      <table className="w-full min-w-[640px] border-collapse text-left">{children}</table>
    </div>
  );
}

export function Th({ children, className, align }: { children?: ReactNode; className?: string; align?: 'right' | 'center' }) {
  return (
    <th className={clsx(
      'border-b border-line px-3 py-3 font-ui text-micro font-medium uppercase tracking-[0.12em] text-muted',
      align === 'right' && 'text-right', align === 'center' && 'text-center', className,
    )}>
      {children}
    </th>
  );
}

export function Td({ children, className, align }: { children?: ReactNode; className?: string; align?: 'right' | 'center' }) {
  return (
    <td className={clsx(
      'border-b border-line/70 px-3 py-3 text-[0.86rem] text-ink align-middle',
      align === 'right' && 'text-right', align === 'center' && 'text-center', className,
    )}>
      {children}
    </td>
  );
}
