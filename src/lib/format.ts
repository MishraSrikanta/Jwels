/** Display formatting. Indian grouping throughout — 1,42,850 not 142,850. */

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const money = (n: number | null | undefined, paise = false) => {
  const v = Number(n ?? 0);
  return paise ? inrPaise.format(v) : inr.format(Math.round(v));
};

/** Compact form for dashboard tiles: ₹1.24L, ₹4.2Cr. */
export const moneyShort = (n: number | null | undefined) => {
  const v = Math.abs(Number(n ?? 0));
  const sign = Number(n ?? 0) < 0 ? '-' : '';
  if (v >= 1e7) return `${sign}₹${(v / 1e7).toFixed(2)}Cr`;
  if (v >= 1e5) return `${sign}₹${(v / 1e5).toFixed(2)}L`;
  if (v >= 1e3) return `${sign}₹${(v / 1e3).toFixed(1)}K`;
  return `${sign}₹${Math.round(v)}`;
};

export const number = (n: number | null | undefined, digits = 0) =>
  new Intl.NumberFormat('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .format(Number(n ?? 0));

export const weight = (g: number | null | undefined) => `${Number(g ?? 0).toFixed(3)} g`;
export const carat = (c: number | null | undefined) => `${Number(c ?? 0).toFixed(2)} ct`;

export const date = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const dateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : '—';

export const relative = (iso?: string | null) => {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date(iso);
};

export const titleCase = (s?: string | null) =>
  (s ?? '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const initials = (name?: string | null) =>
  (name ?? '?').split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');

export const percent = (n: number | null | undefined, digits = 1) =>
  `${Number(n ?? 0).toFixed(digits)}%`;

/** Human labels for the enum values that surface in the UI. */
export const STOCK_LABEL: Record<string, string> = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  out_of_stock: 'Out of Stock',
};

export const MAKING_METHOD_LABEL: Record<string, string> = {
  fixed: 'Fixed amount',
  per_gram: 'Per gram',
  percentage: '% of metal value',
};

export const DISCOUNT_METHOD_LABEL: Record<string, string> = {
  none: 'No discount',
  percentage: '% off total',
  fixed: 'Flat amount off',
  making_percentage: '% off making charges',
};

export const PAYMENT_LABEL: Record<string, string> = {
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
  bank_transfer: 'Bank Transfer',
  cheque: 'Cheque',
};
