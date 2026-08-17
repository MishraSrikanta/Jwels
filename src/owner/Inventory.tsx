/**
 * Inventory: stock positions, jewellery-specific piece records and the
 * adjustment ledger. Weight is tracked alongside quantity because for a
 * jeweller the metal on hand matters as much as the piece count.
 */
import { useState } from 'react';
import {
  ArrowDownRight, ArrowUpRight, History, Package, Plus, Search, Sliders,
} from 'lucide-react';
import clsx from 'clsx';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useAuth } from '../lib/auth';
import { date, dateTime, money, number, titleCase, weight } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, StockBadge,
  Switch, Tabs, Table, Td, Textarea, Th, useToast,
} from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';
import { Panel } from './Dashboard';

const REASONS = [
  'purchase', 'sale_return', 'damaged', 'lost', 'correction',
  'manual_adjustment', 'transfer', 'other',
];

export default function Inventory() {
  const toast = useToast();
  const { categories } = useAuth();
  const [tab, setTab] = useState('stock');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [adjusting, setAdjusting] = useState<any | null>(null);
  const [addingTo, setAddingTo] = useState<any | null>(null);
  const [historyFor, setHistoryFor] = useState<any | null>(null);

  const debounced = useDebounced(search);
  const { data, loading, reload } = useAsync<any>(
    () => api.get('/inventory', { search: debounced || undefined, status: status || undefined, category: category || undefined }),
    [debounced, status, category],
  );

  const s = data?.summary;

  return (
    <>
      <PageHeader
        title="Inventory"
        subtitle="Stock positions, individual pieces and movement history"
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or SKU" className="h-10 pl-9" />
            </div>
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 w-36">
              <option value="">All metals</option>
              {categories.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 w-40">
              <option value="">Any status</option>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Low stock</option>
              <option value="out_of_stock">Out of stock</option>
            </Select>
          </div>
        }
      />

      <PageBody className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {loading ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20" />) : (
            <>
              <Stat label="Lines" value={number(s.products)} />
              <Stat label="Units on hand" value={number(s.totalUnits)} />
              <Stat label="Low stock" value={number(s.lowStock)} tone={s.lowStock ? 'warning' : undefined} />
              <Stat label="Out of stock" value={number(s.outOfStock)} tone={s.outOfStock ? 'critical' : undefined} />
              <Stat label="Metal on hand" value={`${number(s.metalWeight, 2)} g`} />
              <Stat label="Stock value" value={money(s.stockValue)} accent />
            </>
          )}
        </div>

        <Tabs
          tabs={[
            { id: 'stock', label: 'Stock' },
            { id: 'pieces', label: 'Individual pieces' },
            { id: 'ledger', label: 'Movement ledger' },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === 'stock' && (
          <div className="rounded-card border border-line bg-surface">
            {loading ? <Skeleton className="h-72 m-5" /> : !data.rows.length ? (
              <EmptyState title="No stock records yet" body="Add a piece to the catalogue, then receive stock against it." />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Piece</Th><Th>Metal</Th><Th align="right">Available</Th>
                    <Th align="right">Min</Th><Th align="right">Metal wt</Th>
                    <Th align="right">Stock value</Th><Th>Status</Th><Th />
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r: any) => (
                    <tr key={r.productId} className="transition-colors hover:bg-raised/40">
                      <Td>
                        <div className="flex items-center gap-3">
                          {r.image
                            ? <img src={r.image} alt="" className="h-10 w-10 rounded object-cover" />
                            : <span className="grid h-10 w-10 place-items-center rounded bg-raised"><Package size={14} className="text-faint" /></span>}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{r.name}</p>
                            <p className="font-mono text-[0.72rem] text-faint">{r.sku}</p>
                          </div>
                        </div>
                      </Td>
                      <Td className="capitalize">{r.category} {r.purity}</Td>
                      <Td align="right" className="num font-medium">{r.stock.available}</Td>
                      <Td align="right" className="num text-muted">{r.minStockLevel}</Td>
                      <Td align="right" className="num">{number(r.metalWeightOnHand, 3)} g</Td>
                      <Td align="right" className="num">{money(r.stockValue)}</Td>
                      <Td><StockBadge status={r.stock.status} /></Td>
                      <Td>
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setHistoryFor(r)} title="History">
                            <History size={13} />
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => setAddingTo(r)}>
                            <Plus size={13} /> Receive
                          </Button>
                          {r.items[0] && (
                            <Button size="sm" variant="ghost" onClick={() => setAdjusting({ row: r, item: r.items[0] })} title="Adjust">
                              <Sliders size={13} />
                            </Button>
                          )}
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </div>
        )}

        {tab === 'pieces' && <IndividualPieces rows={data?.rows ?? []} loading={loading} onChanged={reload} />}
        {tab === 'ledger' && <Ledger />}
      </PageBody>

      {addingTo && <ReceiveStock row={addingTo} onClose={() => setAddingTo(null)} onSaved={() => { setAddingTo(null); reload(); }} />}
      {adjusting && <AdjustStock ctx={adjusting} onClose={() => setAdjusting(null)} onSaved={() => { setAdjusting(null); reload(); }} />}
      {historyFor && <HistoryModal row={historyFor} onClose={() => setHistoryFor(null)} />}
    </>
  );
}

function Stat({ label, value, tone, accent }: { label: string; value: string; tone?: 'warning' | 'critical'; accent?: boolean }) {
  return (
    <div className={clsx('rounded-card border bg-surface p-4',
      tone === 'critical' ? 'border-critical/30' : tone === 'warning' ? 'border-warning/30' : 'border-line')}>
      <p className="font-ui text-micro uppercase tracking-[0.13em] text-muted">{label}</p>
      <p className={clsx('num mt-1.5 font-ui tracking-tight text-[1.5rem] font-semibold',
        accent ? 'text-accent' : tone === 'critical' ? 'text-critical' : tone === 'warning' ? 'text-warning' : 'text-ink')}>
        {value}
      </p>
    </div>
  );
}

/* --------------------------------------------------------- individual pieces */

function IndividualPieces({ rows, loading, onChanged }: { rows: any[]; loading: boolean; onChanged: () => void }) {
  const pieces = rows.flatMap((r) => r.items.filter((i: any) => i.isUnique).map((i: any) => ({ ...i, product: r })));

  if (loading) return <Skeleton className="h-64" />;
  if (!pieces.length) {
    return (
      <div className="rounded-card border border-line bg-surface">
        <EmptyState
          title="No individually tracked pieces"
          body="High-value one-off pieces can carry their own HUID, batch and weights. Turn on 'Track each piece individually' on a product, then receive stock against it."
        />
      </div>
    );
  }

  return (
    <div className="rounded-card border border-line bg-surface">
      <Table>
        <thead>
          <tr>
            <Th>Unique code</Th><Th>Piece</Th><Th>HUID</Th><Th>Batch</Th>
            <Th align="right">Gross / Net</Th><Th align="right">Cost</Th>
            <Th>Location</Th><Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {pieces.map((p: any) => (
            <tr key={p.id} className="transition-colors hover:bg-raised/40">
              <Td className="font-mono text-[0.78rem] text-accent">{p.uniqueCode ?? '—'}</Td>
              <Td>
                <p className="font-medium text-ink">{p.product.name}</p>
                <p className="font-mono text-[0.72rem] text-faint">{p.product.sku}</p>
              </Td>
              <Td className="font-mono text-[0.78rem]">{p.huid ?? '—'}</Td>
              <Td className="text-[0.8rem] text-muted">{p.batchNumber ?? '—'}</Td>
              <Td align="right" className="num">{number(p.grossWeight, 3)} / {number(p.netWeight, 3)} g</Td>
              <Td align="right" className="num">{money(p.purchasePrice)}</Td>
              <Td className="text-[0.8rem] text-muted">{p.location}</Td>
              <Td>
                <Badge tone={p.status === 'sold' ? 'neutral' : p.quantity > 0 ? 'positive' : 'critical'}>
                  {titleCase(p.status)}
                </Badge>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

/* ------------------------------------------------------------------ ledger */

function Ledger() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');

  const { data, loading } = useAsync<any>(
    () => api.get('/inventory/transactions', { from: from || undefined, to: to || undefined, reason: reason || undefined, limit: 200 }),
    [from, to, reason],
  );
  const { data: ledger } = useAsync<any>(
    () => api.get('/inventory/ledger', { from: from || undefined, to: to || undefined }), [from, to],
  );

  const l = ledger?.ledger;

  return (
    <div className="space-y-5">
      {l && (
        <Panel title="Stock reconciliation" subtitle={from || to ? `${from || 'start'} → ${to || 'today'}` : 'All time'}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-4">
            <LedgerCell label="Opening" value={l.opening} />
            <Op>+</Op>
            <LedgerCell label="Purchases" value={l.purchases} tone="positive" />
            <Op>+</Op>
            <LedgerCell label="Returns in" value={l.returnsIn} tone="positive" />
            <Op>−</Op>
            <LedgerCell label="Sales" value={l.sales} tone="critical" />
            <Op>−</Op>
            <LedgerCell label="Shrinkage" value={l.shrinkage} tone="critical" />
            <Op>=</Op>
            <LedgerCell label="Closing" value={l.closing} accent />
          </div>
        </Panel>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10" /></Field>
        <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10" /></Field>
        <Field label="Reason">
          <Select value={reason} onChange={(e) => setReason(e.target.value)} className="h-10 w-48">
            <option value="">All reasons</option>
            {['opening_stock', 'sale', ...REASONS].map((r) => <option key={r} value={r}>{titleCase(r)}</option>)}
          </Select>
        </Field>
      </div>

      <div className="rounded-card border border-line bg-surface">
        {loading ? <Skeleton className="m-5 h-64" /> : !data?.transactions.length ? (
          <EmptyState title="No movements in this window" body="Stock receipts, sales and adjustments all land here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>When</Th><Th>Piece</Th><Th>Reason</Th><Th align="right">Qty</Th>
                <Th align="right">Balance</Th><Th>Reference</Th><Th>Note</Th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.map((t: any) => (
                <tr key={t.id} className="transition-colors hover:bg-raised/40">
                  <Td className="whitespace-nowrap text-[0.8rem] text-muted">{dateTime(t.at)}</Td>
                  <Td>
                    <p className="font-medium text-ink">{t.productName}</p>
                    <p className="font-mono text-[0.72rem] text-faint">{t.sku}</p>
                  </Td>
                  <Td>
                    <span className={clsx('inline-flex items-center gap-1.5 text-[0.82rem]',
                      t.type === 'in' ? 'text-positive' : 'text-critical')}>
                      {t.type === 'in' ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}
                      {titleCase(t.reason)}
                    </span>
                  </Td>
                  <Td align="right" className="num font-medium">
                    {t.type === 'in' ? '+' : '−'}{t.quantity}
                  </Td>
                  <Td align="right" className="num text-muted">{t.balanceBefore} → {t.balanceAfter}</Td>
                  <Td className="font-mono text-[0.75rem] text-muted">{t.reference ?? '—'}</Td>
                  <Td className="max-w-[16rem] truncate text-[0.8rem] text-muted">{t.notes ?? '—'}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </div>
  );
}

const Op = ({ children }: { children: string }) => (
  <span className="font-display text-[1.4rem] text-faint">{children}</span>
);

function LedgerCell({ label, value, tone, accent }: { label: string; value: number; tone?: string; accent?: boolean }) {
  return (
    <div className="min-w-[92px]">
      <p className="font-ui text-micro uppercase tracking-[0.12em] text-faint">{label}</p>
      <p className={clsx('num mt-1 font-ui tracking-tight text-[1.4rem]',
        accent ? 'text-accent' : tone === 'positive' ? 'text-positive' : tone === 'critical' ? 'text-critical' : 'text-ink')}>
        {number(value)}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------ stock actions */

function ReceiveStock({ row, onClose, onSaved }: { row: any; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    quantity: 1, isUnique: Boolean(row.uniquePieces), uniqueCode: '', huid: '',
    batchNumber: '', purchasePrice: row.costPrice ?? 0, supplier: '',
    location: 'Main Store', notes: '',
    grossWeight: row.grossWeight ?? 0, netWeight: row.netWeight ?? 0,
  });
  const set = (p: any) => setForm((f) => ({ ...f, ...p }));

  const save = async () => {
    setSaving(true);
    try {
      await api.post('/inventory/items', {
        productId: row.productId,
        quantity: Number(form.quantity),
        isUnique: form.isUnique,
        uniqueCode: form.uniqueCode || undefined,
        huid: form.huid || undefined,
        batchNumber: form.batchNumber || undefined,
        purchasePrice: Number(form.purchasePrice),
        supplier: form.supplier || undefined,
        location: form.location,
        notes: form.notes || undefined,
        grossWeight: Number(form.grossWeight),
        netWeight: Number(form.netWeight),
      });
      toast.push('Stock received.', 'success');
      onSaved();
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open onClose={onClose} title="Receive stock" description={`${row.name} · ${row.sku}`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Receive</Button></>}
    >
      <div className="space-y-4">
        <label className="flex items-center gap-3 rounded-card border border-line p-3">
          <Switch checked={form.isUnique} onChange={(v) => set({ isUnique: v, quantity: v ? 1 : form.quantity })} />
          <div>
            <p className="text-[0.85rem] text-ink">This is a single unique piece</p>
            <p className="text-[0.75rem] text-faint">Gets its own HUID, batch and weights</p>
          </div>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Quantity" required>
            <Input type="number" min={1} value={form.quantity} disabled={form.isUnique}
              onChange={(e) => set({ quantity: e.target.value })} />
          </Field>
          <Field label="Purchase price (per unit)">
            <Input type="number" value={form.purchasePrice} onChange={(e) => set({ purchasePrice: e.target.value })} />
          </Field>

          {form.isUnique && (
            <>
              <Field label="Unique code" hint="Must be unique across your store">
                <Input value={form.uniqueCode} onChange={(e) => set({ uniqueCode: e.target.value })} placeholder="AU-NK-1001-001" />
              </Field>
              <Field label="HUID">
                <Input value={form.huid} onChange={(e) => set({ huid: e.target.value })} placeholder="Hallmark unique ID" />
              </Field>
            </>
          )}

          <Field label="Batch number"><Input value={form.batchNumber} onChange={(e) => set({ batchNumber: e.target.value })} /></Field>
          <Field label="Supplier"><Input value={form.supplier} onChange={(e) => set({ supplier: e.target.value })} /></Field>
          <Field label="Gross weight (g)">
            <Input type="number" step="0.001" value={form.grossWeight} onChange={(e) => set({ grossWeight: e.target.value })} />
          </Field>
          <Field label="Net weight (g)">
            <Input type="number" step="0.001" value={form.netWeight} onChange={(e) => set({ netWeight: e.target.value })} />
          </Field>
          <Field label="Location"><Input value={form.location} onChange={(e) => set({ location: e.target.value })} /></Field>
        </div>

        <Field label="Notes"><Textarea rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function AdjustStock({ ctx, onClose, onSaved }: { ctx: any; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [direction, setDirection] = useState<'in' | 'out'>('out');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('correction');
  const [notes, setNotes] = useState('');

  const save = async () => {
    setSaving(true);
    try {
      await api.post(`/inventory/items/${ctx.item.id}/adjust`, {
        quantity: direction === 'in' ? Number(quantity) : -Number(quantity),
        reason,
        notes: notes || undefined,
      });
      toast.push('Stock adjusted and logged.', 'success');
      onSaved();
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open onClose={onClose} title="Adjust stock" size="sm"
      description={`${ctx.row.name} · currently ${ctx.item.quantity} on hand`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Record adjustment</Button></>}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(['in', 'out'] as const).map((d) => (
            <button key={d} onClick={() => setDirection(d)}
              className={clsx('rounded-card border px-4 py-3 text-[0.85rem] transition-colors',
                direction === d ? 'border-accent bg-accent/8 text-accent' : 'border-line text-muted hover:text-ink')}>
              {d === 'in' ? 'Add to stock' : 'Remove from stock'}
            </button>
          ))}
        </div>

        <Field label="Quantity" required>
          <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
        </Field>

        <Field label="Reason" required hint="Every adjustment is written to the ledger with your name against it">
          <Select value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map((r) => <option key={r} value={r}>{titleCase(r)}</option>)}
          </Select>
        </Field>

        <Field label="Notes"><Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What happened?" /></Field>
      </div>
    </Modal>
  );
}

function HistoryModal({ row, onClose }: { row: any; onClose: () => void }) {
  const { data, loading } = useAsync<any>(
    () => api.get('/inventory/transactions', { productId: row.productId, limit: 100 }), [row.productId],
  );

  return (
    <Modal open onClose={onClose} size="lg" title="Movement history" description={`${row.name} · ${row.sku}`}>
      {loading ? <Skeleton className="h-64" /> : !data?.transactions.length ? (
        <EmptyState title="No movements recorded" body="Nothing has moved in or out of this line yet." />
      ) : (
        <Table>
          <thead>
            <tr><Th>When</Th><Th>Reason</Th><Th align="right">Qty</Th><Th align="right">Balance</Th><Th>Reference</Th></tr>
          </thead>
          <tbody>
            {data.transactions.map((t: any) => (
              <tr key={t.id}>
                <Td className="whitespace-nowrap text-[0.8rem] text-muted">{dateTime(t.at)}</Td>
                <Td>{titleCase(t.reason)}</Td>
                <Td align="right" className={clsx('num font-medium', t.type === 'in' ? 'text-positive' : 'text-critical')}>
                  {t.type === 'in' ? '+' : '−'}{t.quantity}
                </Td>
                <Td align="right" className="num text-muted">{t.balanceAfter}</Td>
                <Td className="font-mono text-[0.75rem] text-muted">{t.reference ?? '—'}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Modal>
  );
}
