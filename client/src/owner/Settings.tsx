/**
 * Business settings: profile, address, GST, billing, metal rates, team.
 *
 * Fields the plan does not cover are rendered disabled with an explicit reason
 * rather than hidden — the owner should know a capability exists and is simply
 * not switched on for their account.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lock, Plus, Trash2, Upload } from 'lucide-react';
import clsx from 'clsx';
import { api, uploadFiles, ApiError } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useAuth } from '../lib/auth';
import { date, money, titleCase } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, Switch,
  Table, Tabs, Td, Textarea, Th, useToast,
} from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';
import { Panel } from './Dashboard';

const PAYMENT_OPTIONS = ['cash', 'upi', 'card', 'bank_transfer', 'cheque', 'emi'];

export default function Settings() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'profile';
  const { user } = useAuth();

  const tabs = [
    { id: 'profile', label: 'Business' },
    { id: 'gst', label: 'GST' },
    { id: 'billing', label: 'Billing' },
    { id: 'rates', label: 'Metal rates' },
    { id: 'team', label: 'Team' },
    { id: 'plan', label: 'Plan' },
  ];

  return (
    <>
      <PageHeader title="Settings" subtitle="Everything that drives pricing, billing and your storefront" />
      <PageBody className="space-y-5">
        <Tabs tabs={tabs} active={tab} onChange={(id) => setParams({ tab: id }, { replace: true })} />

        {tab === 'profile' && <BusinessProfile />}
        {tab === 'gst' && <GstSettings />}
        {tab === 'billing' && <BillingSettings />}
        {tab === 'rates' && <RateSettings />}
        {tab === 'team' && <TeamSettings />}
        {tab === 'plan' && <PlanSummary />}
      </PageBody>
    </>
  );
}

/* ------------------------------------------------------------------ profile */

function BusinessProfile() {
  const { business, refresh, can } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const branded = can('brand.custom_branding');

  const [form, setForm] = useState<any>({
    name: business?.name ?? '', legalName: business?.legalName ?? '',
    ownerName: business?.ownerName ?? '', phone: business?.phone ?? '',
    email: business?.email ?? '', website: business?.website ?? '',
    tagline: business?.tagline ?? '', logoUrl: business?.logoUrl ?? '',
    address: {
      line1: '', line2: '', city: '', district: '', state: '', country: 'India', pincode: '',
      ...(business?.address ?? {}),
    },
  });

  const set = (p: any) => setForm((f: any) => ({ ...f, ...p }));
  const setAddr = (p: any) => setForm((f: any) => ({ ...f, address: { ...f.address, ...p } }));

  const uploadLogo = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const res = await uploadFiles([files[0]]);
      set({ logoUrl: res.files[0].url });
      toast.push('Logo uploaded — remember to save.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/business', form);
      await refresh();
      toast.push('Business profile saved.', 'success');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Identity">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Shop name" required><Input value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="Legal name" hint="As printed on invoices"><Input value={form.legalName} onChange={(e) => set({ legalName: e.target.value })} /></Field>
            <Field label="Owner name"><Input value={form.ownerName} onChange={(e) => set({ ownerName: e.target.value })} /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
            <Field label="Email"><Input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
            <Field label="Website"><Input value={form.website} onChange={(e) => set({ website: e.target.value })} /></Field>
          </div>

          <LockedGroup locked={!branded} reason="Custom branding is not part of your plan.">
            <Field label="Tagline">
              <Input value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} disabled={!branded}
                placeholder="Hand-made in Chennai since 1974" />
            </Field>

            <div className="mt-4 flex items-center gap-4">
              {form.logoUrl
                ? <img src={form.logoUrl} alt="Logo" className="h-16 w-16 rounded-card border border-line object-contain" />
                : <div className="grid h-16 w-16 place-items-center rounded-card border border-dashed border-line text-faint">Logo</div>}
              <label className={clsx('inline-flex cursor-pointer items-center gap-2 rounded-card border border-line px-4 py-2.5 text-[0.82rem] transition-colors hover:border-accent',
                !branded && 'pointer-events-none opacity-50')}>
                <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload logo'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadLogo(e.target.files)} disabled={!branded} />
              </label>
            </div>
          </LockedGroup>
        </div>
      </Panel>

      <Panel title="Address" action={<Button size="sm" onClick={save} loading={saving}>Save all</Button>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Address line 1" className="sm:col-span-2"><Input value={form.address.line1} onChange={(e) => setAddr({ line1: e.target.value })} /></Field>
          <Field label="Address line 2" className="sm:col-span-2"><Input value={form.address.line2} onChange={(e) => setAddr({ line2: e.target.value })} /></Field>
          <Field label="City"><Input value={form.address.city} onChange={(e) => setAddr({ city: e.target.value })} /></Field>
          <Field label="District"><Input value={form.address.district} onChange={(e) => setAddr({ district: e.target.value })} /></Field>
          <Field label="State"><Input value={form.address.state} onChange={(e) => setAddr({ state: e.target.value })} /></Field>
          <Field label="PIN code"><Input value={form.address.pincode} onChange={(e) => setAddr({ pincode: e.target.value })} /></Field>
          <Field label="Country"><Input value={form.address.country} onChange={(e) => setAddr({ country: e.target.value })} /></Field>
        </div>
      </Panel>
    </div>
  );
}

function LockedGroup({ locked, reason, children }: { locked: boolean; reason: string; children: React.ReactNode }) {
  return (
    <div className={clsx('rounded-card border p-4', locked ? 'border-line bg-raised/40' : 'border-line')}>
      {locked && (
        <p className="mb-3 flex items-center gap-2 text-[0.78rem] text-muted">
          <Lock size={12} /> {reason}
        </p>
      )}
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------- GST */

function GstSettings() {
  const { business, refresh, can } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({
    registered: false, gstin: '', legalName: '', tradeName: '',
    state: '', stateCode: '', defaultRate: 3, compositionScheme: false,
    ...(business?.gst ?? {}),
  });
  const set = (p: any) => setForm((f: any) => ({ ...f, ...p }));

  if (!can('module.gst')) {
    return (
      <Panel>
        <EmptyState title="The GST module isn't enabled" body="Your platform administrator controls this. Invoices will be raised without tax until it is switched on." />
      </Panel>
    );
  }

  const save = async () => {
    setSaving(true);
    try {
      await api.put('/business/gst', { ...form, defaultRate: Number(form.defaultRate) });
      await refresh();
      toast.push('GST configuration saved.', 'success');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel title="GST configuration" subtitle="Drives every tax computation and the invoice header"
      action={<Button size="sm" onClick={save} loading={saving}>Save</Button>}>
      <div className="max-w-2xl space-y-4">
        <label className="flex items-center gap-3 rounded-card border border-line p-4">
          <Switch checked={form.registered} onChange={(v) => set({ registered: v })} />
          <div>
            <p className="text-[0.88rem] text-ink">Registered for GST</p>
            <p className="text-[0.76rem] text-faint">Turn off to bill without tax</p>
          </div>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="GSTIN" required={form.registered}>
            <Input value={form.gstin} onChange={(e) => set({ gstin: e.target.value.toUpperCase() })}
              placeholder="33AAGCA1234K1ZP" maxLength={15} disabled={!form.registered} />
          </Field>
          <Field label="Default GST rate (%)" hint="Jewellery is normally 3%">
            <Input type="number" step="0.5" value={form.defaultRate} onChange={(e) => set({ defaultRate: e.target.value })} />
          </Field>
          <Field label="Legal name"><Input value={form.legalName} onChange={(e) => set({ legalName: e.target.value })} /></Field>
          <Field label="Trade name"><Input value={form.tradeName} onChange={(e) => set({ tradeName: e.target.value })} /></Field>
          <Field label="State"><Input value={form.state} onChange={(e) => set({ state: e.target.value })} /></Field>
          <Field label="State code" hint="Compared with the customer's to split CGST/SGST vs IGST" required={form.registered}>
            <Input value={form.stateCode} onChange={(e) => set({ stateCode: e.target.value })} placeholder="33" maxLength={2} />
          </Field>
        </div>

        <label className="flex items-center gap-3">
          <Switch checked={form.compositionScheme} onChange={(v) => set({ compositionScheme: v })} />
          <span className="text-[0.85rem] text-ink">Registered under the composition scheme</span>
        </label>

        <div className="rounded-card border border-line bg-raised/40 p-4 text-[0.8rem] leading-relaxed text-muted">
          <strong className="text-ink">How the split is decided:</strong> when a customer's state code matches
          yours ({form.stateCode || 'not set'}), tax is split evenly into CGST and SGST. When it differs, the full
          rate is charged as IGST. Walk-in sales with no customer are treated as intra-state.
        </div>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ billing */

function BillingSettings() {
  const { business, refresh, can } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const canPrefix = can('billing.custom_invoice_prefix');

  const [form, setForm] = useState<any>({
    invoicePrefix: 'INV', invoiceStartNumber: 1, currency: 'INR', currencySymbol: '₹',
    paymentMethods: ['cash', 'upi', 'card', 'bank_transfer'], roundOff: true, terms: '',
    ...(business?.settings?.billing ?? {}),
  });
  const set = (p: any) => setForm((f: any) => ({ ...f, ...p }));

  const { data: next } = useAsync<any>(() => api.get('/sales/next-invoice-number'), []);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/business/settings/billing', {
        ...form, invoiceStartNumber: Number(form.invoiceStartNumber),
      });
      await refresh();
      toast.push('Billing settings saved.', 'success');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleMethod = (m: string) => set({
    paymentMethods: form.paymentMethods.includes(m)
      ? form.paymentMethods.filter((x: string) => x !== m)
      : [...form.paymentMethods, m],
  });

  return (
    <Panel title="Billing" subtitle={next ? `Next invoice will be ${next.next}` : undefined}
      action={<Button size="sm" onClick={save} loading={saving}>Save</Button>}>
      <div className="max-w-2xl space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Invoice prefix" hint={canPrefix ? 'Locked once the first invoice is issued' : 'Not on your plan'}>
            <Input value={form.invoicePrefix} onChange={(e) => set({ invoicePrefix: e.target.value.toUpperCase() })}
              maxLength={8} disabled={!canPrefix} />
          </Field>
          <Field label="Start number">
            <Input type="number" min={1} value={form.invoiceStartNumber} onChange={(e) => set({ invoiceStartNumber: e.target.value })} />
          </Field>
          <Field label="Currency">
            <Select value={form.currency} onChange={(e) => set({ currency: e.target.value })}>
              <option value="INR">INR — Indian Rupee</option>
            </Select>
          </Field>
        </div>

        <div>
          <p className="mb-2 font-ui text-micro uppercase tracking-[0.14em] text-muted">Payment methods accepted</p>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_OPTIONS.map((m) => (
              <button key={m} onClick={() => toggleMethod(m)}
                className={clsx('rounded-card border px-3.5 py-2 text-[0.8rem] transition-colors',
                  form.paymentMethods.includes(m) ? 'border-accent bg-accent/8 text-accent' : 'border-line text-muted hover:text-ink')}>
                {titleCase(m)}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-3">
          <Switch checked={form.roundOff} onChange={(v) => set({ roundOff: v })} />
          <span className="text-[0.85rem] text-ink">Round invoice totals to the nearest rupee</span>
        </label>

        <Field label="Invoice terms & conditions" hint="Printed at the foot of every invoice">
          <Textarea rows={5} value={form.terms} onChange={(e) => set({ terms: e.target.value })} maxLength={1200} />
        </Field>
      </div>
    </Panel>
  );
}

/* -------------------------------------------------------------- metal rates */

function RateSettings() {
  const toast = useToast();
  const { data, loading, reload } = useAsync<any>(() => api.get('/business/rates'), []);
  const [draft, setDraft] = useState<Record<string, Record<string, string>>>({});
  const [saving, setSaving] = useState(false);

  const current = data?.current ?? {};
  const materials: Record<string, string[]> = {
    gold: ['24K', '22K', '18K', '14K'],
    silver: ['999', '925'],
    platinum: ['950'],
  };

  const valueFor = (m: string, p: string) => draft[m]?.[p] ?? String(current[m]?.[p] ?? '');

  const setValue = (m: string, p: string, v: string) =>
    setDraft((d) => ({ ...d, [m]: { ...(d[m] ?? {}), [p]: v } }));

  const save = async () => {
    setSaving(true);
    try {
      const payload: any = {};
      for (const [m, table] of Object.entries(draft)) {
        payload[m] = {};
        for (const [p, v] of Object.entries(table)) {
          const n = Number(v);
          if (Number.isFinite(n) && n >= 0) payload[m][p] = n;
        }
      }
      await api.put('/business/rates', payload);
      setDraft({});
      reload();
      toast.push('Rates updated — every live price recalculated.', 'success');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-72" />;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Panel
        title="Today's rates"
        subtitle="Per gram. Every catalogue and counter price is derived from these."
        action={<Button size="sm" onClick={save} loading={saving} disabled={!Object.keys(draft).length}>Publish rates</Button>}
      >
        <div className="space-y-6">
          {Object.entries(materials).map(([material, purities]) => (
            <div key={material}>
              <p className="mb-3 font-ui text-micro uppercase tracking-[0.14em] text-accent">{material}</p>
              <div className="grid gap-3 sm:grid-cols-4">
                {purities.map((p) => (
                  <Field key={p} label={p}>
                    <Input type="number" step="0.01" value={valueFor(material, p)}
                      onChange={(e) => setValue(material, p, e.target.value)} placeholder="0" />
                  </Field>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Rate history" subtitle="Each publish is kept as a record">
        {!data?.history?.length ? (
          <EmptyState title="No rate history yet" body="Publish a rate and it will be logged here." />
        ) : (
          <ul className="divide-y divide-line">
            {data.history.slice(0, 12).map((h: any) => (
              <li key={h.id} className="py-3">
                <p className="text-[0.8rem] text-muted">{date(h.effectiveFrom)}</p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {Object.entries(h.rates).flatMap(([m, table]: any) =>
                    Object.entries(table).filter(([, v]: any) => v > 0).map(([p, v]: any) => (
                      <span key={`${m}-${p}`} className="num text-[0.8rem] text-ink">
                        <span className="uppercase text-faint">{m} {p}</span> {money(v)}
                      </span>
                    )))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

/* ----------------------------------------------------------------------- team */

function TeamSettings() {
  const { can, limit, user } = useAuth();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const { data, loading, reload } = useAsync<any>(() => api.get('/business/users'), []);

  const users = data?.users ?? [];
  const userLimit = limit('users');
  const atLimit = userLimit >= 0 && users.length >= userLimit;

  const remove = async (u: any) => {
    if (!window.confirm(`Remove ${u.name}'s access?`)) return;
    try {
      await api.del(`/business/users/${u.id}`);
      toast.push('Access removed.', 'success');
      reload();
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <>
      <Panel
        title="Team"
        subtitle={userLimit >= 0 ? `${users.length} of ${userLimit} seats used` : `${users.length} users`}
        action={
          <Button size="sm" icon={<Plus size={14} />} onClick={() => setAdding(true)}
            disabled={!can('org.multi_user') || atLimit}
            title={!can('org.multi_user') ? 'Multiple users are not on your plan' : atLimit ? 'Seat limit reached' : undefined}>
            Add user
          </Button>
        }
      >
        {!can('org.multi_user') && (
          <p className="mb-4 flex items-center gap-2 rounded-card border border-line bg-raised/40 px-4 py-3 text-[0.8rem] text-muted">
            <Lock size={13} /> Your plan includes a single owner account. Ask your platform administrator to enable staff logins.
          </p>
        )}

        {loading ? <Skeleton className="h-40" /> : (
          <Table>
            <thead><tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Last sign-in</Th><Th /></tr></thead>
            <tbody>
              {users.map((u: any) => (
                <tr key={u.id}>
                  <Td className="font-medium text-ink">{u.name} {u.id === user?.id && <Badge className="ml-2">You</Badge>}</Td>
                  <Td className="text-muted">{u.email}</Td>
                  <Td><Badge tone={u.role === 'owner' ? 'accent' : 'neutral'}>{titleCase(u.role)}</Badge></Td>
                  <Td className="text-[0.8rem] text-muted">{u.lastLoginAt ? date(u.lastLoginAt) : 'Never'}</Td>
                  <Td>
                    {u.id !== user?.id && (
                      <Button size="sm" variant="ghost" onClick={() => remove(u)}><Trash2 size={13} /></Button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>

      {adding && <AddUser onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
    </>
  );
}

function AddUser({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.post('/business/users', form);
      toast.push('User added.', 'success');
      onSaved();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} size="sm" title="Add a user"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Add</Button></>}>
      <div className="space-y-4">
        <Field label="Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Email" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Password" required hint="At least 8 characters">
          <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Field label="Role" hint="Staff can bill and view, but cannot change settings or prices">
          <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="staff">Staff</option>
            <option value="owner">Owner</option>
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------- plan */

function PlanSummary() {
  const { business } = useAuth();
  const e = business?.entitlements;
  const { data } = useAsync<any>(() => api.get('/business'), []);

  const groups: Record<string, string[]> = {};
  for (const f of e?.features ?? []) {
    const group = f.split('.')[0];
    (groups[group] = groups[group] ?? []).push(f);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Your plan">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="font-display text-[2rem] text-ink">{e?.plan?.name ?? 'No plan'}</p>
            <p className="mt-1 text-[0.85rem] capitalize text-muted">{e?.plan?.tier} tier</p>
          </div>
          <Badge tone={e?.status === 'active' ? 'positive' : e?.status === 'trial' ? 'warning' : 'critical'}>
            {titleCase(e?.status ?? '')}
          </Badge>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5">
          {Object.entries(e?.limits ?? {}).map(([key, value]) => (
            <div key={key}>
              <p className="font-ui text-micro uppercase tracking-[0.12em] text-faint">{titleCase(key)}</p>
              <p className="num mt-0.5 text-[1.15rem] text-ink">{value === -1 ? 'Unlimited' : value}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 rounded-card border border-line bg-raised/40 p-4 text-[0.8rem] leading-relaxed text-muted">
          Plans, limits and module access are managed by the platform administrator. Contact them to change what
          this account can do.
        </p>
      </Panel>

      <Panel title="What's enabled" subtitle={`${e?.features.length ?? 0} capabilities`}>
        <div className="space-y-5">
          {Object.entries(groups).map(([group, keys]) => (
            <div key={group}>
              <p className="mb-2 font-ui text-micro uppercase tracking-[0.14em] text-accent">{titleCase(group)}</p>
              <div className="flex flex-wrap gap-1.5">
                {keys.map((k) => (
                  <Badge key={k} tone="positive">{titleCase(k.split('.')[1])}</Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
