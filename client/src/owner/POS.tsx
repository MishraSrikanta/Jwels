/**
 * Point of sale.
 *
 * Every total on screen comes from the server's `/sales/quote` endpoint rather
 * than a local reimplementation — the number the counter reads out is the exact
 * number that will be committed and printed. The cart is re-quoted (debounced)
 * on any change to lines, customer or discount.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, Minus, Plus, Receipt, Search, ShoppingBag, Trash2, UserPlus, X,
} from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useAuth } from '../lib/auth';
import { money, number, titleCase, weight, PAYMENT_LABEL, DISCOUNT_METHOD_LABEL } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, StockBadge,
  Textarea, useToast,
} from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';

interface CartLine {
  productId: string;
  name: string;
  sku: string;
  image: string | null;
  quantity: number;
  available: number;
  discountMethod?: string;
  discountValue?: number;
}

export default function POS() {
  const { business, can } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [lines, setLines] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [cartDiscount, setCartDiscount] = useState({ method: 'none', value: 0 });
  const [payments, setPayments] = useState<{ method: string; amount: number; reference?: string }[]>([]);
  const [notes, setNotes] = useState('');
  const [committing, setCommitting] = useState(false);
  const [newCustomer, setNewCustomer] = useState(false);

  const debounced = useDebounced(search, 250);
  const { data: catalogue, loading } = useAsync<any>(
    () => api.get('/products', { search: debounced || undefined, perPage: 24, status: 'active' }), [debounced],
  );
  const { data: customerData, reload: reloadCustomers } = useAsync<any>(
    () => (can('module.customers') ? api.get('/customers', { perPage: 100 }) : Promise.resolve({ customers: [] })), [],
  );
  const { data: nextInvoice } = useAsync<any>(() => api.get('/sales/next-invoice-number'), []);

  /* ------------------------------------------------------------ live quote */
  const cartKey = useMemo(
    () => JSON.stringify({ lines, customerId, cartDiscount }),
    [lines, customerId, cartDiscount],
  );
  const debouncedKey = useDebounced(cartKey, 220);

  const [quote, setQuote] = useState<any>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  useEffect(() => {
    if (!lines.length) { setQuote(null); setQuoteError(null); return; }
    let cancelled = false;
    setQuoting(true);

    api.post('/sales/quote', {
      items: lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        discountMethod: l.discountMethod,
        discountValue: l.discountValue,
      })),
      customerId: customerId ?? undefined,
      cartDiscount: cartDiscount.method === 'none' ? undefined : cartDiscount,
    })
      .then((q) => { if (!cancelled) { setQuote(q); setQuoteError(null); } })
      .catch((e) => { if (!cancelled) { setQuote(null); setQuoteError((e as Error).message); } })
      .finally(() => { if (!cancelled) setQuoting(false); });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKey]);

  const total = quote?.totals.grandTotal ?? 0;
  const paid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const balance = Math.max(0, total - paid);

  /* --------------------------------------------------------------- actions */

  const addLine = (p: any) => {
    if (p.stock.available <= 0) { toast.push(`${p.name} is out of stock.`, 'error'); return; }
    setLines((prev) => {
      const found = prev.find((l) => l.productId === p.id);
      if (found) {
        if (found.quantity >= p.stock.available) {
          toast.push(`Only ${p.stock.available} available.`, 'error');
          return prev;
        }
        return prev.map((l) => (l.productId === p.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, {
        productId: p.id, name: p.name, sku: p.sku, image: p.images?.[0] ?? null,
        quantity: 1, available: p.stock.available,
      }];
    });
  };

  const setQty = (productId: string, delta: number) => {
    setLines((prev) => prev.flatMap((l) => {
      if (l.productId !== productId) return [l];
      const next = l.quantity + delta;
      if (next <= 0) return [];
      if (next > l.available) { toast.push(`Only ${l.available} available.`, 'error'); return [l]; }
      return [{ ...l, quantity: next }];
    }));
  };

  const reset = () => {
    setLines([]); setCustomerId(null); setPayments([]);
    setCartDiscount({ method: 'none', value: 0 }); setNotes(''); setQuote(null);
  };

  const commit = async () => {
    if (!lines.length) return;
    if (!payments.length) { toast.push('Record at least one payment.', 'error'); return; }

    setCommitting(true);
    try {
      const res = await api.post('/sales/orders', {
        items: lines.map((l) => ({
          productId: l.productId, quantity: l.quantity,
          discountMethod: l.discountMethod, discountValue: l.discountValue,
        })),
        customerId: customerId ?? undefined,
        cartDiscount: cartDiscount.method === 'none' ? undefined : cartDiscount,
        payments: payments.map((p) => ({ method: p.method, amount: Number(p.amount), reference: p.reference })),
        notes: notes || undefined,
        issueInvoice: true,
      });
      toast.push(`Invoice ${res.invoice?.invoiceNumber ?? ''} raised.`, 'success');
      reset();
      if (res.invoice) navigate(`/app/invoices/${res.invoice.id}`);
    } catch (err) {
      const e = err as ApiError;
      toast.push(e.message, 'error');
    } finally {
      setCommitting(false);
    }
  };

  const customers = customerData?.customers ?? [];
  const selectedCustomer = customers.find((c: any) => c.id === customerId);

  return (
    <>
      <PageHeader
        title="Point of Sale"
        subtitle={nextInvoice ? `Next invoice · ${nextInvoice.next}` : 'Counter billing'}
        actions={lines.length > 0 && <Button variant="ghost" onClick={reset}>Clear counter</Button>}
      />

      <div className="grid gap-0 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_440px]">
        {/* ------------------------------------------------------- catalogue */}
        <PageBody>
          <div className="relative mb-5">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or SKU, then tap to add"
              className="h-12 pl-10 text-[0.95rem]"
              autoFocus
            />
          </div>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
          ) : !catalogue?.products.length ? (
            <EmptyState title="Nothing matches that search" body="Try a SKU, or clear the search to see everything on the tray." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {catalogue.products.map((p: any) => {
                const inCart = lines.find((l) => l.productId === p.id);
                const soldOut = p.stock.available <= 0;
                return (
                  <button
                    key={p.id}
                    onClick={() => addLine(p)}
                    disabled={soldOut}
                    className={clsx(
                      'group flex items-center gap-3 rounded-card border bg-surface p-3 text-left transition-all duration-300',
                      soldOut ? 'cursor-not-allowed opacity-50' : 'hover:border-accent hover:shadow-soft',
                      inCart ? 'border-accent' : 'border-line',
                    )}
                  >
                    {p.images?.[0]
                      ? <img src={p.images[0]} alt="" className="h-14 w-14 shrink-0 rounded object-cover" />
                      : <span className="grid h-14 w-14 shrink-0 place-items-center rounded bg-raised"><ShoppingBag size={16} className="text-faint" /></span>}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.88rem] font-medium text-ink">{p.name}</p>
                      <p className="font-mono text-[0.7rem] text-faint">{p.sku} · {weight(p.netWeight)}</p>
                      <p className="num mt-1 text-[0.9rem] text-accent">{money(p.pricing.finalPrice)}</p>
                    </div>

                    <div className="shrink-0 text-right">
                      {inCart
                        ? <Badge tone="accent">×{inCart.quantity}</Badge>
                        : <span className="num text-[0.75rem] text-faint">{p.stock.available} left</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </PageBody>

        {/* ------------------------------------------------------------ cart */}
        <aside className="border-t border-line bg-surface lg:sticky lg:top-0 lg:h-screen lg:border-l lg:border-t-0">
          <div className="flex h-full flex-col">
            <header className="border-b border-line px-5 py-4">
              <h2 className="font-ui text-[0.82rem] font-medium uppercase tracking-[0.14em] text-ink">
                Current sale
              </h2>
            </header>

            <div className="flex-1 overflow-y-auto">
              {/* customer */}
              <div className="border-b border-line px-5 py-4">
                {can('module.customers') ? (
                  <div className="flex gap-2">
                    <Select value={customerId ?? ''} onChange={(e) => setCustomerId(e.target.value || null)} className="h-10 flex-1">
                      <option value="">Walk-in customer</option>
                      {customers.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name} · {c.phone}</option>
                      ))}
                    </Select>
                    <Button size="sm" variant="secondary" onClick={() => setNewCustomer(true)} title="Add customer">
                      <UserPlus size={14} />
                    </Button>
                  </div>
                ) : (
                  <p className="text-[0.8rem] text-muted">Billing as walk-in — customer records are not in your plan.</p>
                )}

                {selectedCustomer?.gstin && (
                  <p className="mt-2 text-[0.75rem] text-muted">
                    GSTIN {selectedCustomer.gstin}
                    {quote?.interState && <Badge tone="accent" className="ml-2">Inter-state · IGST</Badge>}
                  </p>
                )}
              </div>

              {/* lines */}
              {!lines.length ? (
                <EmptyState
                  title="The counter is empty"
                  body="Search on the left and tap a piece to begin a sale."
                />
              ) : (
                <ul className="divide-y divide-line">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => {
                      const priced = quote?.items.find((i: any) => i.productId === l.productId);
                      return (
                        <motion.li
                          key={l.productId}
                          layout
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden px-5 py-3"
                        >
                          <div className="flex items-start gap-3">
                            {l.image
                              ? <img src={l.image} alt="" className="h-11 w-11 shrink-0 rounded object-cover" />
                              : <span className="h-11 w-11 shrink-0 rounded bg-raised" />}

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[0.85rem] font-medium text-ink">{l.name}</p>
                              <p className="font-mono text-[0.68rem] text-faint">{l.sku}</p>

                              <div className="mt-2 flex items-center gap-2">
                                <div className="flex items-center rounded border border-line">
                                  <QtyButton onClick={() => setQty(l.productId, -1)}><Minus size={11} /></QtyButton>
                                  <span className="num w-8 text-center text-[0.82rem]">{l.quantity}</span>
                                  <QtyButton onClick={() => setQty(l.productId, 1)}><Plus size={11} /></QtyButton>
                                </div>
                                <button
                                  onClick={() => setLines((p) => p.filter((x) => x.productId !== l.productId))}
                                  className="p-1 text-faint transition-colors hover:text-critical"
                                  aria-label="Remove"
                                >
                                  <Trash2 size={13} />
                                </button>
                                <span className="num ml-auto text-[0.9rem] font-medium text-ink">
                                  {priced ? money(priced.total) : '—'}
                                </span>
                              </div>

                              {priced && (
                                <p className="mt-1.5 text-[0.68rem] text-faint">
                                  Metal {money(priced.metalValue)} · Making {money(priced.makingCharge)}
                                  {priced.discount > 0 && ` · −${money(priced.discount)}`}
                                </p>
                              )}
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}

              {/* cart discount */}
              {Boolean(lines.length) && can('billing.discounts') && (
                <div className="border-t border-line px-5 py-4">
                  <p className="mb-2 font-ui text-micro uppercase tracking-[0.13em] text-muted">Bill discount</p>
                  <div className="flex gap-2">
                    <Select value={cartDiscount.method} className="h-10 flex-1"
                      onChange={(e) => setCartDiscount({ ...cartDiscount, method: e.target.value })}>
                      {Object.entries(DISCOUNT_METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </Select>
                    <Input type="number" className="h-10 w-24" value={cartDiscount.value}
                      disabled={cartDiscount.method === 'none'}
                      onChange={(e) => setCartDiscount({ ...cartDiscount, value: Number(e.target.value) })} />
                  </div>
                </div>
              )}
            </div>

            {/* ------------------------------------------------------ totals */}
            <div className="border-t border-line bg-raised/40 px-5 py-4">
              {quoteError && (
                <p className="mb-3 rounded border border-critical/30 bg-critical/5 px-3 py-2 text-[0.78rem] text-critical">
                  {quoteError}
                </p>
              )}

              <dl className="space-y-1.5 text-[0.82rem]">
                <TotalRow label="Subtotal" value={money(quote?.totals.subtotal ?? 0)} />
                {(quote?.totals.discountTotal ?? 0) > 0 && (
                  <TotalRow label="Discount" value={`− ${money(quote.totals.discountTotal)}`} accent />
                )}
                <TotalRow label="Taxable" value={money(quote?.totals.taxableTotal ?? 0)} />
                {can('module.gst') && quote && (
                  quote.interState
                    ? <TotalRow label={`IGST ${quote.totals.gstRate}%`} value={money(quote.totals.igstTotal)} />
                    : <>
                        <TotalRow label={`CGST ${(quote.totals.gstRate / 2)}%`} value={money(quote.totals.cgstTotal)} />
                        <TotalRow label={`SGST ${(quote.totals.gstRate / 2)}%`} value={money(quote.totals.sgstTotal)} />
                      </>
                )}
                {Boolean(quote?.totals.roundOff) && (
                  <TotalRow label="Round off" value={money(quote.totals.roundOff, true)} />
                )}
              </dl>

              <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
                <span className="font-ui text-[0.8rem] font-medium uppercase tracking-[0.12em] text-ink">Total</span>
                <span className={clsx('num font-ui tracking-tight text-[1.9rem] font-semibold text-ink transition-opacity',
                  quoting && 'opacity-40')}>
                  {money(total)}
                </span>
              </div>

              <PaymentSection
                total={total}
                payments={payments}
                setPayments={setPayments}
                balance={balance}
                allowSplit={can('billing.multi_payment')}
                methods={business?.settings?.billing?.paymentMethods ?? ['cash', 'upi', 'card']}
              />

              <Button
                className="mt-4 w-full"
                size="lg"
                icon={<Receipt size={16} />}
                onClick={commit}
                loading={committing}
                disabled={!lines.length || !payments.length || Boolean(quoteError)}
              >
                Complete & invoice
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {newCustomer && (
        <QuickCustomer
          onClose={() => setNewCustomer(false)}
          onCreated={(c) => { setNewCustomer(false); reloadCustomers(); setCustomerId(c.id); }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ pieces */

function QtyButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="grid h-7 w-7 place-items-center text-muted transition-colors hover:bg-raised hover:text-ink">
      {children}
    </button>
  );
}

function TotalRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={clsx('num', accent ? 'text-accent' : 'text-ink')}>{value}</dd>
    </div>
  );
}

function PaymentSection({
  total, payments, setPayments, balance, allowSplit, methods,
}: {
  total: number; payments: any[]; setPayments: (p: any[]) => void;
  balance: number; allowSplit: boolean; methods: string[];
}) {
  const add = (method: string) => {
    const amount = allowSplit ? balance : total;
    if (amount <= 0) return;
    setPayments(allowSplit ? [...payments, { method, amount }] : [{ method, amount: total }]);
  };

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="mb-2 font-ui text-micro uppercase tracking-[0.13em] text-muted">
        Payment {allowSplit && balance > 0 && `· ${money(balance)} due`}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {methods.map((m) => (
          <button
            key={m}
            onClick={() => add(m)}
            disabled={total <= 0}
            className="rounded-card border border-line px-3 py-1.5 text-[0.76rem] text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
          >
            {PAYMENT_LABEL[m] ?? titleCase(m)}
          </button>
        ))}
      </div>

      {Boolean(payments.length) && (
        <ul className="mt-3 space-y-1.5">
          {payments.map((p, i) => (
            <li key={i} className="flex items-center gap-2 rounded border border-line bg-surface px-2.5 py-1.5">
              <Check size={12} className="text-positive" />
              <span className="text-[0.8rem] text-ink">{PAYMENT_LABEL[p.method] ?? titleCase(p.method)}</span>
              <input
                type="number"
                value={p.amount}
                onChange={(e) => setPayments(payments.map((x, j) => (j === i ? { ...x, amount: Number(e.target.value) } : x)))}
                className="num ml-auto w-24 rounded border border-line bg-canvas px-2 py-0.5 text-right text-[0.8rem]"
              />
              <button onClick={() => setPayments(payments.filter((_, j) => j !== i))}
                className="text-faint hover:text-critical" aria-label="Remove payment">
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuickCustomer({ onClose, onCreated }: { onClose: () => void; onCreated: (c: any) => void }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', gstin: '', state: '', stateCode: '' });

  const save = async () => {
    if (!form.name.trim() || !form.phone.trim()) { toast.push('Name and phone are required.', 'error'); return; }
    setSaving(true);
    try {
      const res = await api.post('/customers', {
        name: form.name, phone: form.phone, email: form.email || undefined, gstin: form.gstin || undefined,
        address: { state: form.state, stateCode: form.stateCode },
      });
      toast.push('Customer added.', 'success');
      onCreated(res.customer);
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 409 && e.payload?.customer) { onCreated(e.payload.customer); return; }
      toast.push(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} size="sm" title="New customer"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Add</Button></>}>
      <div className="space-y-4">
        <Field label="Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Phone" required><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="GSTIN" hint="For B2B billing"><Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="State"><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></Field>
          <Field label="State code" hint="Decides CGST/SGST vs IGST">
            <Input value={form.stateCode} onChange={(e) => setForm({ ...form, stateCode: e.target.value })} placeholder="33" />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
