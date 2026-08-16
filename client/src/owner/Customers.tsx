/** Customer database with derived lifetime value and purchase history. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Plus, Search, Star, Users } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { date, initials, money, number, relative, titleCase } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, Table, Td, Textarea, Th, useToast,
} from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';

const BLANK = {
  name: '', phone: '', email: '', gstin: '',
  address: { line1: '', line2: '', city: '', state: '', stateCode: '', pincode: '', country: 'India' },
  notes: '', tags: [] as string[],
};

export default function Customers() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [editing, setEditing] = useState<any | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const debounced = useDebounced(search);

  const { data, loading, reload } = useAsync<any>(
    () => api.get('/customers', { search: debounced || undefined, sort, perPage: 60 }), [debounced, sort],
  );

  const s = data?.summary;

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle="Who buys from you, and what they are worth over time"
        actions={<Button icon={<Plus size={15} />} onClick={() => setEditing({ ...BLANK })}>Add customer</Button>}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, phone, email or GSTIN" className="h-10 pl-9" />
            </div>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 w-52">
              <option value="recent">Most recent purchase</option>
              <option value="value">Highest lifetime value</option>
              <option value="name">Name A–Z</option>
            </Select>
          </div>
        }
      />

      <PageBody className="space-y-5">
        {s && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Customers" value={number(s.total)} icon={Users} />
            <Stat label="Lifetime value" value={money(s.lifetimeValue)} accent />
            <Stat label="Repeat buyers" value={`${number(s.repeatCustomers)} of ${number(s.total)}`} />
          </div>
        )}

        <div className="rounded-card border border-line bg-surface">
          {loading ? <Skeleton className="m-5 h-72" /> : !data?.customers.length ? (
            <EmptyState
              title="No customers on file yet"
              body="Add customers at the counter as you bill them, and their history builds itself."
              action={<Button icon={<Plus size={15} />} onClick={() => setEditing({ ...BLANK })}>Add the first</Button>}
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Customer</Th><Th>Contact</Th><Th align="right">Orders</Th>
                  <Th align="right">Lifetime value</Th><Th>Favourite</Th><Th>Last purchase</Th><Th />
                </tr>
              </thead>
              <tbody>
                {data.customers.map((c: any) => (
                  <tr key={c.id} className="cursor-pointer transition-colors hover:bg-raised/40" onClick={() => setViewing(c.id)}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/12 font-ui text-[0.72rem] font-semibold text-accent">
                          {initials(c.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate font-medium text-ink">
                            {c.name}
                            {c.tags?.includes('vip') && <Star size={12} className="fill-accent text-accent" />}
                          </p>
                          {c.gstin && <p className="font-mono text-[0.7rem] text-faint">{c.gstin}</p>}
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <p className="text-[0.83rem] text-ink">{c.phone}</p>
                      {c.email && <p className="text-[0.72rem] text-faint">{c.email}</p>}
                    </Td>
                    <Td align="right" className="num">{c.stats.totalOrders}</Td>
                    <Td align="right" className="num font-medium">{money(c.stats.lifetimeValue)}</Td>
                    <Td className="capitalize text-muted">{c.stats.favouriteCategory ?? '—'}</Td>
                    <Td className="text-[0.82rem] text-muted">{relative(c.stats.lastPurchaseAt)}</Td>
                    <Td>
                      <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setEditing(c); }}>Edit</Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </PageBody>

      {editing && (
        <CustomerEditor initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
      {viewing && <CustomerProfile id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function Stat({ label, value, accent, icon: Icon }: any) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center gap-2">
        {Icon && <Icon size={14} className="text-faint" />}
        <p className="font-ui text-micro uppercase tracking-[0.13em] text-muted">{label}</p>
      </div>
      <p className={clsx('num mt-1.5 font-ui tracking-tight text-[1.6rem]', accent ? 'text-accent' : 'text-ink')}>{value}</p>
    </div>
  );
}

function CustomerEditor({ initial, onClose, onSaved }: any) {
  const toast = useToast();
  const [form, setForm] = useState({ ...BLANK, ...initial, address: { ...BLANK.address, ...(initial.address ?? {}) } });
  const [saving, setSaving] = useState(false);
  const isNew = !initial.id;
  const set = (p: any) => setForm((f: any) => ({ ...f, ...p }));
  const setAddr = (p: any) => setForm((f: any) => ({ ...f, address: { ...f.address, ...p } }));

  const save = async () => {
    if (!form.name.trim() || !form.phone.trim()) { toast.push('Name and phone are required.', 'error'); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name, phone: form.phone, email: form.email, gstin: form.gstin,
        address: form.address, notes: form.notes, tags: form.tags,
      };
      if (isNew) await api.post('/customers', payload);
      else await api.patch(`/customers/${initial.id}`, payload);
      toast.push(isNew ? 'Customer added.' : 'Customer updated.', 'success');
      onSaved();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={isNew ? 'Add customer' : form.name}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Save</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required><Input value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="Phone" required><Input value={form.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
          <Field label="GSTIN" hint="Triggers B2B treatment on invoices">
            <Input value={form.gstin} onChange={(e) => set({ gstin: e.target.value })} />
          </Field>
        </div>

        <div className="rounded-card border border-line p-4">
          <p className="mb-3 font-ui text-micro uppercase tracking-[0.14em] text-accent">Address</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Line 1" className="sm:col-span-2"><Input value={form.address.line1} onChange={(e) => setAddr({ line1: e.target.value })} /></Field>
            <Field label="Line 2" className="sm:col-span-2"><Input value={form.address.line2} onChange={(e) => setAddr({ line2: e.target.value })} /></Field>
            <Field label="City"><Input value={form.address.city} onChange={(e) => setAddr({ city: e.target.value })} /></Field>
            <Field label="PIN code"><Input value={form.address.pincode} onChange={(e) => setAddr({ pincode: e.target.value })} /></Field>
            <Field label="State"><Input value={form.address.state} onChange={(e) => setAddr({ state: e.target.value })} /></Field>
            <Field label="State code" hint="Compared with yours to decide CGST/SGST vs IGST">
              <Input value={form.address.stateCode} onChange={(e) => setAddr({ stateCode: e.target.value })} placeholder="33" />
            </Field>
          </div>
        </div>

        <Field label="Notes" hint="Preferences, sizes, occasions">
          <Textarea rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>

        <label className="flex items-center gap-2 text-[0.85rem] text-ink">
          <input type="checkbox" checked={form.tags.includes('vip')}
            onChange={(e) => set({ tags: e.target.checked ? [...new Set([...form.tags, 'vip'])] : form.tags.filter((t: string) => t !== 'vip') })} />
          Mark as VIP
        </label>
      </div>
    </Modal>
  );
}

function CustomerProfile({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, loading } = useAsync<any>(() => api.get(`/customers/${id}`), [id]);

  if (loading) return <Modal open onClose={onClose} title="Loading"><Skeleton className="h-64" /></Modal>;
  if (!data) return null;

  const { customer, invoices } = data;
  const s = customer.stats;

  return (
    <Modal open onClose={onClose} size="lg" title={customer.name} description={`${customer.phone}${customer.email ? ` · ${customer.email}` : ''}`}>
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: 'Lifetime value', value: money(s.lifetimeValue), accent: true },
          { label: 'Total orders', value: number(s.totalOrders) },
          { label: 'Average order', value: money(s.averageOrderValue) },
          { label: 'Favourite', value: titleCase(s.favouriteCategory ?? '—') },
        ].map((t) => (
          <div key={t.label} className="rounded-card border border-line bg-raised/40 p-3">
            <p className="font-ui text-micro uppercase tracking-[0.12em] text-muted">{t.label}</p>
            <p className={clsx('num mt-1 font-ui tracking-tight text-[1.25rem]', t.accent ? 'text-accent' : 'text-ink')}>{t.value}</p>
          </div>
        ))}
      </div>

      {customer.notes && (
        <div className="mt-5 rounded-card border border-line p-4">
          <p className="font-ui text-micro uppercase tracking-[0.14em] text-accent">Notes</p>
          <p className="mt-2 whitespace-pre-wrap text-[0.86rem] leading-relaxed text-muted">{customer.notes}</p>
        </div>
      )}

      <div className="mt-6">
        <p className="mb-3 font-ui text-micro uppercase tracking-[0.14em] text-accent">Purchase history</p>
        {!invoices.length ? (
          <EmptyState title="No purchases yet" body="This customer hasn't bought anything so far." />
        ) : (
          <Table>
            <thead><tr><Th>Invoice</Th><Th>Date</Th><Th align="right">Items</Th><Th align="right">Total</Th><Th /></tr></thead>
            <tbody>
              {invoices.map((inv: any) => (
                <tr key={inv.id}>
                  <Td className="font-mono text-[0.78rem] text-accent">{inv.invoiceNumber}</Td>
                  <Td className="text-[0.82rem] text-muted">{date(inv.issuedAt)}</Td>
                  <Td align="right" className="num">{inv.items.length}</Td>
                  <Td align="right" className="num font-medium">{money(inv.totals.grandTotal)}</Td>
                  <Td><Link to={`/app/invoices/${inv.id}`}><Button size="sm" variant="ghost">Open</Button></Link></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </Modal>
  );
}
