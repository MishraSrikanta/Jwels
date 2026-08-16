/**
 * Product catalogue management with a live pricing preview.
 *
 * The editor recomputes the customer-facing price locally as you type, using
 * the same formula the server uses, so the owner can see exactly what a change
 * to making charges or discount does before saving.
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Grid3x3, List, Package, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import clsx from 'clsx';
import { api, uploadFiles, ApiError } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useAuth } from '../lib/auth';
import { money, weight, titleCase, MAKING_METHOD_LABEL, DISCOUNT_METHOD_LABEL } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, StockBadge,
  Switch, Table, Td, Textarea, Th, useToast,
} from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';

const BLANK = {
  name: '', sku: '', category: 'gold', productType: 'Necklace', collectionName: '',
  description: '', shortDescription: '', images: [] as string[],
  material: 'gold', purity: '22K', grossWeight: 0, netWeight: 0, stoneWeight: 0,
  stoneDetails: '', size: '', hsn: '7113',
  makingChargeMethod: 'fixed', makingChargeValue: 0,
  stoneCharge: 0, hallmarkCharge: 0, otherCharge: 0,
  discountEnabled: false, discountMethod: 'none', discountValue: 0,
  gstRate: 3, costPrice: 0, minStockLevel: 2,
  uniquePieces: false, featured: false, status: 'active',
  diamondCarat: 0, diamondClarity: '', diamondColor: '', diamondCut: '',
};

const PURITIES: Record<string, string[]> = {
  gold: ['24K', '22K', '18K', '14K'],
  silver: ['999', '925'],
  platinum: ['950', '900'],
  diamond: ['18K', '14K', '950'],
};

export default function Products() {
  const { categories, limit, can } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('');
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [editing, setEditing] = useState<any | null>(null);
  const debounced = useDebounced(search);

  const { data, loading, reload } = useAsync<any>(
    () => api.get('/products', { search: debounced || undefined, category: category || undefined, stock: stock || undefined, perPage: 60 }),
    [debounced, category, stock],
  );

  const products = data?.products ?? [];
  const productLimit = limit('products');
  const atLimit = productLimit >= 0 && products.length >= productLimit;

  const remove = async (p: any) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      const res = await api.del(`/products/${p.id}`);
      toast.push(res.archived ? 'Product archived — it has sales history.' : 'Product deleted.', 'success');
      reload();
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={
          productLimit >= 0
            ? `${products.length} of ${productLimit} allowed by your plan`
            : `${products.length} pieces in the catalogue`
        }
        actions={
          <Button
            icon={<Plus size={15} />}
            onClick={() => setEditing({ ...BLANK, category: categories[0] ?? 'gold' })}
            disabled={atLimit}
            title={atLimit ? 'Product limit reached for your plan' : undefined}
          >
            Add piece
          </Button>
        }
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Name or SKU" className="h-10 pl-9" />
            </div>
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 w-36">
              <option value="">All metals</option>
              {categories.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
            </Select>
            <Select value={stock} onChange={(e) => setStock(e.target.value)} className="h-10 w-40">
              <option value="">Any stock</option>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Low stock</option>
              <option value="out_of_stock">Out of stock</option>
            </Select>
            <div className="ml-auto flex rounded-card border border-line">
              {([['grid', Grid3x3], ['table', List]] as const).map(([mode, Icon]) => (
                <button key={mode} onClick={() => setView(mode)}
                  aria-label={`${mode} view`}
                  className={clsx('grid h-10 w-10 place-items-center transition-colors',
                    view === mode ? 'bg-raised text-ink' : 'text-faint hover:text-ink')}>
                  <Icon size={15} />
                </button>
              ))}
            </div>
          </div>
        }
      />

      <PageBody>
        {atLimit && (
          <div className="mb-5 rounded-card border border-warning/30 bg-warning/5 px-4 py-3 text-[0.85rem] text-warning">
            You have reached the {productLimit}-product limit on the {useAuth().business?.entitlements.plan?.name} plan.
            Ask your platform administrator to raise it.
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72" />)}
          </div>
        ) : !products.length ? (
          <EmptyState
            title="No pieces in this collection yet"
            body="Add your first piece and it appears on the storefront the moment it has stock."
            action={<Button icon={<Plus size={15} />} onClick={() => setEditing({ ...BLANK, category: categories[0] ?? 'gold' })}>Add your first piece</Button>}
          />
        ) : view === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p: any) => (
              <article key={p.id} className="group overflow-hidden rounded-card border border-line bg-surface transition-shadow duration-500 hover:shadow-soft">
                <div className="zoom-frame aspect-[4/3] bg-raised">
                  {p.images?.[0]
                    ? <img src={p.images[0]} alt="" className="h-full w-full object-cover" loading="lazy" />
                    : <div className="grid h-full place-items-center"><Package size={26} className="text-faint" /></div>}
                  <div className="absolute right-2 top-2 z-[3] flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <IconAction onClick={() => setEditing(p)} label="Edit"><Pencil size={13} /></IconAction>
                    <IconAction onClick={() => remove(p)} label="Delete" danger><Trash2 size={13} /></IconAction>
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-[1.1rem] text-ink">{p.name}</p>
                      <p className="text-[0.72rem] text-faint">{p.sku} · {p.purity} · {weight(p.netWeight)}</p>
                    </div>
                    {p.featured && <Badge tone="accent">★</Badge>}
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="num text-[1.05rem] font-medium text-ink">{money(p.pricing.finalPrice)}</p>
                      {p.pricing.discount > 0 && (
                        <p className="num text-[0.72rem] text-faint line-through">{money(p.pricing.mrp)}</p>
                      )}
                    </div>
                    <StockBadge status={p.stock.status} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-card border border-line bg-surface">
            <Table>
              <thead>
                <tr>
                  <Th>Piece</Th><Th>SKU</Th><Th>Metal</Th><Th align="right">Net wt</Th>
                  <Th align="right">Making</Th><Th align="right">Price</Th><Th>Stock</Th><Th />
                </tr>
              </thead>
              <tbody>
                {products.map((p: any) => (
                  <tr key={p.id} className="transition-colors hover:bg-raised/40">
                    <Td>
                      <div className="flex items-center gap-3">
                        {p.images?.[0]
                          ? <img src={p.images[0]} alt="" className="h-10 w-10 rounded object-cover" />
                          : <span className="grid h-10 w-10 place-items-center rounded bg-raised"><Package size={14} className="text-faint" /></span>}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{p.name}</p>
                          <p className="text-[0.72rem] text-faint">{p.collectionName || p.productType}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="font-mono text-[0.78rem]">{p.sku}</Td>
                    <Td className="capitalize">{p.material} {p.purity}</Td>
                    <Td align="right" className="num">{weight(p.netWeight)}</Td>
                    <Td align="right" className="num">{money(p.pricing.makingCharge)}</Td>
                    <Td align="right" className="num font-medium">{money(p.pricing.finalPrice)}</Td>
                    <Td><StockBadge status={p.stock.status} /></Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <IconAction onClick={() => setEditing(p)} label="Edit"><Pencil size={13} /></IconAction>
                        <IconAction onClick={() => remove(p)} label="Delete" danger><Trash2 size={13} /></IconAction>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </PageBody>

      {editing && (
        <ProductEditor
          initial={editing}
          rates={data?.rates ?? {}}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
    </>
  );
}

function IconAction({ children, onClick, label, danger }: any) {
  return (
    <button onClick={onClick} aria-label={label} title={label}
      className={clsx(
        'grid h-8 w-8 place-items-center rounded border border-line bg-surface/90 text-muted backdrop-blur-sm transition-colors',
        danger ? 'hover:border-critical hover:text-critical' : 'hover:border-accent hover:text-accent',
      )}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ editor */

function ProductEditor({
  initial, rates, onClose, onSaved,
}: { initial: any; rates: any; onClose: () => void; onSaved: () => void }) {
  const { categories, can, business } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState<any>({ ...BLANK, ...initial });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState<'basics' | 'pricing' | 'media'>('basics');

  const isNew = !initial.id;
  const set = (patch: any) => setForm((f: any) => ({ ...f, ...patch }));

  /** Mirrors server/src/lib/pricing.js so the preview is exact, not approximate. */
  const preview = useMemo(() => {
    const rate = Number(form.rateOverride) || Number(rates?.[form.material]?.[form.purity]) || 0;
    const metalValue = round2(Number(form.netWeight) * rate);
    const making = form.makingChargeMethod === 'per_gram'
      ? round2(Number(form.makingChargeValue) * Number(form.netWeight))
      : form.makingChargeMethod === 'percentage'
        ? round2((metalValue * Number(form.makingChargeValue)) / 100)
        : round2(Number(form.makingChargeValue));

    const gross = round2(metalValue + making + Number(form.stoneCharge) + Number(form.hallmarkCharge) + Number(form.otherCharge));

    let discount = 0;
    if (form.discountEnabled && can('billing.discounts')) {
      if (form.discountMethod === 'percentage') discount = round2((gross * Number(form.discountValue)) / 100);
      else if (form.discountMethod === 'fixed') discount = Math.min(Number(form.discountValue), gross);
      else if (form.discountMethod === 'making_percentage') discount = round2((making * Number(form.discountValue)) / 100);
    }

    const taxable = round2(gross - discount);
    const gst = can('module.gst') ? round2((taxable * Number(form.gstRate)) / 100) : 0;
    const final = round2(taxable + gst);
    const marginPct = Number(form.costPrice) > 0 ? ((taxable - Number(form.costPrice)) / taxable) * 100 : null;

    return { rate, metalValue, making, gross, discount, taxable, gst, final, marginPct };
  }, [form, rates, can]);

  const onUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const res = await uploadFiles(Array.from(files).slice(0, 6));
      set({ images: [...form.images, ...res.files.filter((f) => f.kind === 'image').map((f) => f.url)] });
      toast.push('Images uploaded.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.name.trim() || !form.sku.trim()) {
      toast.push('Name and SKU are required.', 'error');
      setTab('basics');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        grossWeight: Number(form.grossWeight), netWeight: Number(form.netWeight),
        stoneWeight: Number(form.stoneWeight), makingChargeValue: Number(form.makingChargeValue),
        stoneCharge: Number(form.stoneCharge), hallmarkCharge: Number(form.hallmarkCharge),
        otherCharge: Number(form.otherCharge), discountValue: Number(form.discountValue),
        gstRate: Number(form.gstRate), costPrice: Number(form.costPrice),
        minStockLevel: Number(form.minStockLevel), diamondCarat: Number(form.diamondCarat) || undefined,
      };
      delete payload.id; delete payload.pricing; delete payload.stock;
      delete payload.businessId; delete payload.createdAt; delete payload.updatedAt; delete payload.createdBy;

      if (isNew) await api.post('/products', payload);
      else await api.patch(`/products/${initial.id}`, payload);

      toast.push(isNew ? 'Piece added to the catalogue.' : 'Piece updated.', 'success');
      onSaved();
    } catch (err) {
      const e = err as ApiError;
      toast.push(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={isNew ? 'Add a piece' : form.name}
      description={isNew ? 'Catalogue details, weights and charge policy.' : `SKU ${form.sku}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving}>{isNew ? 'Add to catalogue' : 'Save changes'}</Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="mb-5 flex gap-1 border-b border-line">
            {(['basics', 'pricing', 'media'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={clsx('px-4 py-2.5 font-ui text-[0.78rem] uppercase tracking-[0.12em] transition-colors',
                  tab === t ? 'border-b-2 border-accent text-ink' : 'text-muted hover:text-ink')}>
                {t}
              </button>
            ))}
          </div>

          {tab === 'basics' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Piece name" required className="sm:col-span-2">
                  <Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Royal Heritage Necklace" />
                </Field>
                <Field label="SKU" required>
                  <Input value={form.sku} onChange={(e) => set({ sku: e.target.value.toUpperCase() })} placeholder="AU-NK-1001" />
                </Field>
                <Field label="Collection">
                  <Input value={form.collectionName} onChange={(e) => set({ collectionName: e.target.value })} placeholder="Heritage" />
                </Field>

                <Field label="Category" hint="Only categories enabled for your plan appear here">
                  <Select value={form.category} onChange={(e) => set({ category: e.target.value, purity: PURITIES[e.target.value]?.[0] ?? form.purity })}>
                    {categories.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
                  </Select>
                </Field>
                <Field label="Type">
                  <Input value={form.productType} onChange={(e) => set({ productType: e.target.value })} placeholder="Necklace" />
                </Field>

                <Field label="Metal">
                  <Select value={form.material} onChange={(e) => set({ material: e.target.value, purity: PURITIES[e.target.value]?.[0] ?? '' })}>
                    {['gold', 'silver', 'platinum'].map((m) => <option key={m} value={m}>{titleCase(m)}</option>)}
                  </Select>
                </Field>
                <Field label="Purity">
                  <Select value={form.purity} onChange={(e) => set({ purity: e.target.value })}>
                    {(PURITIES[form.material] ?? []).map((p) => <option key={p} value={p}>{p}</option>)}
                  </Select>
                </Field>

                <Field label="Gross weight (g)" hint="Including stones">
                  <Input type="number" step="0.001" value={form.grossWeight} onChange={(e) => set({ grossWeight: e.target.value })} />
                </Field>
                <Field label="Net metal weight (g)" hint="This is what is priced" required>
                  <Input type="number" step="0.001" value={form.netWeight} onChange={(e) => set({ netWeight: e.target.value })} />
                </Field>
                <Field label="Stone weight (g)">
                  <Input type="number" step="0.001" value={form.stoneWeight} onChange={(e) => set({ stoneWeight: e.target.value })} />
                </Field>
                <Field label="Size">
                  <Input value={form.size} onChange={(e) => set({ size: e.target.value })} placeholder="16 in / US 6" />
                </Field>
              </div>

              {form.category === 'diamond' && (
                <div className="rounded-card border border-line bg-raised/40 p-4">
                  <p className="mb-3 font-ui text-micro uppercase tracking-[0.14em] text-accent">Diamond specification</p>
                  <div className="grid gap-4 sm:grid-cols-4">
                    <Field label="Total carat">
                      <Input type="number" step="0.01" value={form.diamondCarat} onChange={(e) => set({ diamondCarat: e.target.value })} />
                    </Field>
                    <Field label="Colour">
                      <Input value={form.diamondColor} onChange={(e) => set({ diamondColor: e.target.value })} placeholder="F" />
                    </Field>
                    <Field label="Clarity">
                      <Input value={form.diamondClarity} onChange={(e) => set({ diamondClarity: e.target.value })} placeholder="VS1" />
                    </Field>
                    <Field label="Cut">
                      <Input value={form.diamondCut} onChange={(e) => set({ diamondCut: e.target.value })} placeholder="Round Brilliant" />
                    </Field>
                  </div>
                </div>
              )}

              <Field label="Stone details">
                <Input value={form.stoneDetails} onChange={(e) => set({ stoneDetails: e.target.value })}
                  placeholder="1.05 ct centre, F/VS1, IGI certified" />
              </Field>

              <Field label="Short description" hint="Shown under the piece on collection grids">
                <Input value={form.shortDescription} onChange={(e) => set({ shortDescription: e.target.value })} maxLength={280} />
              </Field>

              <Field label="Description">
                <Textarea rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })} />
              </Field>

              <div className="flex flex-wrap gap-6 border-t border-line pt-4">
                <label className="flex items-center gap-3">
                  <Switch checked={form.featured} onChange={(v) => set({ featured: v })} />
                  <span className="text-[0.85rem] text-ink">Feature on the storefront</span>
                </label>
                <label className="flex items-center gap-3">
                  <Switch checked={form.uniquePieces} onChange={(v) => set({ uniquePieces: v })} />
                  <span className="text-[0.85rem] text-ink">Track each piece individually</span>
                </label>
                <Field label="Status" className="ml-auto w-36">
                  <Select value={form.status} onChange={(e) => set({ status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </Select>
                </Field>
              </div>
            </div>
          )}

          {tab === 'pricing' && (
            <div className="space-y-5">
              <div className="rounded-card border border-line p-4">
                <p className="mb-3 font-ui text-micro uppercase tracking-[0.14em] text-accent">Making charges</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Method" hint={MAKING_METHOD_LABEL[form.makingChargeMethod]}>
                    <Select value={form.makingChargeMethod} onChange={(e) => set({ makingChargeMethod: e.target.value })}
                      disabled={!can('billing.making_charges')}>
                      {Object.entries(MAKING_METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </Select>
                  </Field>
                  <Field
                    label={form.makingChargeMethod === 'percentage' ? 'Percentage' : form.makingChargeMethod === 'per_gram' ? 'Rate per gram' : 'Amount'}
                    hint={form.makingChargeMethod === 'per_gram' ? `× ${form.netWeight || 0} g = ${money(preview.making)}` : undefined}
                  >
                    <Input type="number" step="0.01" value={form.makingChargeValue}
                      onChange={(e) => set({ makingChargeValue: e.target.value })} />
                  </Field>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Stone charges"><Input type="number" value={form.stoneCharge} onChange={(e) => set({ stoneCharge: e.target.value })} /></Field>
                <Field label="Hallmark charge"><Input type="number" value={form.hallmarkCharge} onChange={(e) => set({ hallmarkCharge: e.target.value })} /></Field>
                <Field label="Other charges"><Input type="number" value={form.otherCharge} onChange={(e) => set({ otherCharge: e.target.value })} /></Field>
              </div>

              <div className={clsx('rounded-card border p-4', can('billing.discounts') ? 'border-line' : 'border-line bg-raised/40 opacity-60')}>
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-ui text-micro uppercase tracking-[0.14em] text-accent">Discount</p>
                  <Switch checked={form.discountEnabled} onChange={(v) => set({ discountEnabled: v })}
                    disabled={!can('billing.discounts')} />
                </div>
                {!can('billing.discounts') && (
                  <p className="mb-3 text-[0.78rem] text-muted">Discounts are not part of your plan.</p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Method">
                    <Select value={form.discountMethod} onChange={(e) => set({ discountMethod: e.target.value })}
                      disabled={!form.discountEnabled || !can('billing.discounts')}>
                      {Object.entries(DISCOUNT_METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </Select>
                  </Field>
                  <Field label="Value" hint={preview.discount > 0 ? `= ${money(preview.discount)} off` : undefined}>
                    <Input type="number" step="0.01" value={form.discountValue}
                      onChange={(e) => set({ discountValue: e.target.value })}
                      disabled={!form.discountEnabled || !can('billing.discounts')} />
                  </Field>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="GST rate (%)" hint={can('module.gst') ? undefined : 'GST module is off'}>
                  <Input type="number" step="0.5" value={form.gstRate} onChange={(e) => set({ gstRate: e.target.value })}
                    disabled={!can('module.gst')} />
                </Field>
                <Field label="Cost price" hint="Your landed cost — used for margin">
                  <Input type="number" value={form.costPrice} onChange={(e) => set({ costPrice: e.target.value })} />
                </Field>
                <Field label="Minimum stock level">
                  <Input type="number" value={form.minStockLevel} onChange={(e) => set({ minStockLevel: e.target.value })} />
                </Field>
              </div>
            </div>
          )}

          {tab === 'media' && (
            <div>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line bg-raised/30 px-6 py-12 transition-colors hover:border-accent">
                <Upload size={22} className="text-accent" />
                <span className="text-[0.88rem] text-ink">Upload product photography</span>
                <span className="text-[0.75rem] text-faint">JPG, PNG, WebP or AVIF · up to 25 MB each</span>
                <input type="file" accept="image/*" multiple className="hidden"
                  onChange={(e) => onUpload(e.target.files)} disabled={uploading} />
              </label>

              {uploading && <p className="mt-3 text-[0.82rem] text-muted">Uploading…</p>}

              <Field label="Or paste an image URL" className="mt-5">
                <div className="flex gap-2">
                  <Input placeholder="https://…" onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    const v = (e.target as HTMLInputElement).value.trim();
                    if (v) { set({ images: [...form.images, v] }); (e.target as HTMLInputElement).value = ''; }
                  }} />
                </div>
              </Field>

              {Boolean(form.images.length) && (
                <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {form.images.map((src: string, i: number) => (
                    <div key={`${src}-${i}`} className="group relative aspect-square overflow-hidden rounded-card border border-line">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      {i === 0 && (
                        <span className="absolute left-1.5 top-1.5 rounded bg-ink/75 px-1.5 py-0.5 text-[0.6rem] uppercase tracking-wide text-canvas">
                          Cover
                        </span>
                      )}
                      <button
                        onClick={() => set({ images: form.images.filter((_: string, j: number) => j !== i) })}
                        className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink/75 text-canvas opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Remove image"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* --------------------------------------------------- live price card */}
        <aside className="lg:sticky lg:top-0 lg:self-start">
          <div className="rounded-card border border-line bg-raised/40 p-5">
            <p className="font-ui text-micro uppercase tracking-[0.14em] text-accent">Live customer price</p>

            <p className="num mt-3 font-ui tracking-tight text-[2.4rem] font-semibold leading-none text-ink">
              {money(preview.final)}
            </p>
            <p className="mt-1.5 text-[0.75rem] text-faint">
              At today's {form.material} {form.purity} rate of {money(preview.rate)}/g
            </p>

            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[0.82rem]">
              <Row label="Metal value" value={money(preview.metalValue)} />
              <Row label="Making charges" value={`+ ${money(preview.making)}`} />
              {Number(form.stoneCharge) > 0 && <Row label="Stone charges" value={`+ ${money(form.stoneCharge)}`} />}
              {Number(form.hallmarkCharge) > 0 && <Row label="Hallmark" value={`+ ${money(form.hallmarkCharge)}`} />}
              {preview.discount > 0 && <Row label="Discount" value={`− ${money(preview.discount)}`} accent />}
              <div className="!my-2.5 h-px bg-line" />
              <Row label="Taxable value" value={money(preview.taxable)} />
              {can('module.gst') && <Row label={`GST @ ${form.gstRate}%`} value={`+ ${money(preview.gst)}`} />}
              <div className="!my-2.5 h-px bg-line" />
              <Row label="Final price" value={money(preview.final)} bold />
            </dl>

            {preview.marginPct != null && (
              <div className="mt-4 rounded border border-line bg-surface px-3 py-2">
                <p className="text-[0.72rem] text-faint">Margin on cost of {money(form.costPrice)}</p>
                <p className={clsx('num mt-0.5 text-[1.05rem] font-medium',
                  preview.marginPct >= 15 ? 'text-positive' : preview.marginPct >= 0 ? 'text-warning' : 'text-critical')}>
                  {preview.marginPct.toFixed(1)}%
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </Modal>
  );
}

function Row({ label, value, accent, bold }: { label: string; value: string; accent?: boolean; bold?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={clsx(bold ? 'font-medium text-ink' : 'text-muted')}>{label}</dt>
      <dd className={clsx('num', accent ? 'text-accent' : 'text-ink', bold && 'font-medium')}>{value}</dd>
    </div>
  );
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
