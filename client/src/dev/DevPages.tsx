/**
 * Developer console pages.
 *
 * The permission matrix (BusinessDetail) is the heart of the platform: it
 * writes per-business grant/revoke overrides on top of a plan. Toggling here is
 * the *only* way any capability is ever enabled for a store.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  ArrowLeft, Building2, Check, Copy, ExternalLink, KeyRound, Plus, Search,
  ShieldAlert, Trash2, X,
} from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { date, dateTime, money, moneyShort, number, relative, titleCase } from '../lib/format';
import { THEMES } from '../theme/ThemeProvider';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Skeleton, Switch,
  Table, Tabs, Td, Textarea, Th, useToast,
} from '../components/ui';
import { DevBody, DevHeader } from './DevLayout';
import { ChartTooltip, Panel } from '../owner/Dashboard';

const PLAN_COLOR = ['#c4a460', '#7fa8d4', '#8fc2a0', '#c98f8f'];

/* ------------------------------------------------------------------ overview */

export function DevDashboard() {
  const { data, loading } = useAsync<any>(() => api.get('/developer/overview'), []);
  const t = data?.tiles;

  return (
    <>
      <DevHeader title="Platform" subtitle="Every business running on Aurevia" />
      <DevBody className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {loading ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24" />) : (
            <>
              <Tile label="Businesses" value={number(t.totalBusinesses)}
                foot={`${t.active} active · ${t.trial} trial · ${t.suspended} suspended`} />
              <Tile label="MRR" value={money(t.mrr)} accent foot="Active subscriptions only" />
              <Tile label="Products" value={number(t.totalProducts)} foot="Across all tenants" />
              <Tile label="Orders" value={number(t.totalOrders)} foot={`${number(t.totalCustomers)} end customers`} />
              <Tile label="GMV" value={moneyShort(t.totalRevenue)} foot="Lifetime billed" />
            </>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Panel title="Signups" subtitle="Last 12 months">
            {loading ? <Skeleton className="h-64" /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.signupSeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="rgb(var(--c-line))" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'rgb(var(--c-faint))' }} />
                  <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false}
                    tick={{ fontSize: 10, fill: 'rgb(var(--c-faint))' }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--c-raised))' }} />
                  <Bar dataKey="businesses" fill="rgb(var(--c-accent))" radius={[3, 3, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Panel>

          <Panel title="Plan distribution">
            {loading ? <Skeleton className="h-64" /> : (
              <>
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie data={data.planDistribution.filter((p: any) => p.count > 0)} dataKey="count" nameKey="plan"
                      innerRadius={52} outerRadius={82} paddingAngle={3} stroke="none">
                      {data.planDistribution.map((_: any, i: number) => (
                        <Cell key={i} fill={PLAN_COLOR[i % PLAN_COLOR.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <ul className="mt-2 space-y-1.5">
                  {data.planDistribution.map((p: any, i: number) => (
                    <li key={p.plan} className="flex items-center gap-2 text-[0.82rem]">
                      <span className="h-2 w-2 rounded-full" style={{ background: PLAN_COLOR[i % PLAN_COLOR.length] }} />
                      <span className="text-muted">{p.plan}</span>
                      <span className="num ml-auto text-ink">{p.count}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>
        </div>

        <Panel title="Top businesses" subtitle="By lifetime billed value"
          action={<Link to="/dev/businesses" className="text-[0.76rem] uppercase tracking-[0.14em] text-accent">All businesses</Link>}>
          {loading ? <Skeleton className="h-56" /> : (
            <Table>
              <thead><tr><Th>Business</Th><Th>Plan</Th><Th>Status</Th><Th align="right">Products</Th><Th align="right">Orders</Th><Th align="right">Revenue</Th></tr></thead>
              <tbody>
                {data.topBusinesses.map((b: any) => (
                  <tr key={b.id} className="transition-colors hover:bg-raised/40">
                    <Td><Link to={`/dev/businesses/${b.id}`} className="font-medium text-ink hover:text-accent">{b.name}</Link></Td>
                    <Td className="text-muted">{b.plan?.name ?? '—'}</Td>
                    <Td><StatusBadge status={b.status} /></Td>
                    <Td align="right" className="num">{b.usage.products}</Td>
                    <Td align="right" className="num">{b.usage.orders}</Td>
                    <Td align="right" className="num font-medium">{money(b.usage.revenue)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      </DevBody>
    </>
  );
}

function Tile({ label, value, foot, accent }: any) {
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <p className="font-ui text-micro uppercase tracking-[0.13em] text-muted">{label}</p>
      <p className={clsx('num mt-2.5 font-ui tracking-tight text-[1.9rem] font-medium leading-none', accent ? 'text-accent' : 'text-ink')}>
        {value}
      </p>
      {foot && <p className="mt-2 text-[0.72rem] leading-snug text-faint">{foot}</p>}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const tone = { active: 'positive', trial: 'warning', suspended: 'critical', expired: 'neutral' }[status] ?? 'neutral';
  return <Badge tone={tone as any} dot>{titleCase(status)}</Badge>;
}

/* ---------------------------------------------------------------- businesses */

export function Businesses() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const debounced = useDebounced(search);

  const { data, loading, reload } = useAsync<any>(
    () => api.get('/developer/businesses', { search: debounced || undefined, status: status || undefined }),
    [debounced, status],
  );

  return (
    <>
      <DevHeader
        title="Businesses"
        subtitle={data ? `${data.businesses.length} tenants` : undefined}
        actions={<Button icon={<Plus size={15} />} onClick={() => setCreating(true)}>New business</Button>}
      />

      <DevBody className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, slug, owner or email" className="h-10 pl-9" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 w-40">
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="suspended">Suspended</option>
            <option value="expired">Expired</option>
          </Select>
        </div>

        <div className="rounded-card border border-line bg-surface">
          {loading ? <Skeleton className="m-5 h-72" /> : !data?.businesses.length ? (
            <EmptyState title="No businesses yet" body="Create the first tenant to get the platform moving."
              action={<Button onClick={() => setCreating(true)}>New business</Button>} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Business</Th><Th>Owner</Th><Th>Plan</Th><Th>Status</Th><Th>Themes</Th>
                  <Th align="right">Products</Th><Th align="right">Users</Th><Th align="right">Revenue</Th><Th>Created</Th>
                </tr>
              </thead>
              <tbody>
                {data.businesses.map((b: any) => (
                  <tr key={b.id} className="transition-colors hover:bg-raised/40">
                    <Td>
                      <Link to={`/dev/businesses/${b.id}`} className="group">
                        <p className="font-medium text-ink group-hover:text-accent">{b.name}</p>
                        <p className="font-mono text-[0.7rem] text-faint">/{b.slug}</p>
                      </Link>
                    </Td>
                    <Td>
                      <p className="text-[0.84rem] text-ink">{b.ownerName}</p>
                      <p className="text-[0.7rem] text-faint">{b.email}</p>
                    </Td>
                    <Td className="text-muted">{b.plan?.name ?? '—'}</Td>
                    <Td><StatusBadge status={b.status} /></Td>
                    <Td>
                      <div className="flex gap-1">
                        {(['gold', 'silver', 'diamond'] as const).map((t) => (
                          <span key={t} title={THEMES[t].label}
                            className={clsx('h-4 w-4 rounded-full border border-line',
                              !b.themes.includes(t) && 'opacity-20')}
                            style={{ background: THEMES[t].swatch }} />
                        ))}
                      </div>
                    </Td>
                    <Td align="right" className="num">
                      {b.usage.products}
                      {b.limits.products >= 0 && <span className="text-faint">/{b.limits.products}</span>}
                    </Td>
                    <Td align="right" className="num">
                      {b.usage.users}
                      {b.limits.users >= 0 && <span className="text-faint">/{b.limits.users}</span>}
                    </Td>
                    <Td align="right" className="num font-medium">{money(b.usage.revenue)}</Td>
                    <Td className="whitespace-nowrap text-[0.78rem] text-muted">{date(b.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </DevBody>

      {creating && <NewBusiness onClose={() => setCreating(false)} onCreated={() => { setCreating(false); reload(); }} />}
    </>
  );
}

function NewBusiness({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const { data: plans } = useAsync<any>(() => api.get('/developer/plans'), []);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', slug: '', ownerName: '', email: '', phone: '',
    password: '', planId: '', status: 'trial', trialDays: 14,
  });

  const save = async () => {
    setSaving(true);
    try {
      await api.post('/developer/businesses', {
        ...form,
        planId: form.planId || undefined,
        slug: form.slug || undefined,
        trialDays: Number(form.trialDays),
      });
      toast.push('Business created with an owner account.', 'success');
      onCreated();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="New business"
      description="Creates the tenant, its owner login and a starting rate card."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Create</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name" required className="sm:col-span-2">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Store address" hint="Derived from the name if left blank">
          <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="aurevia" />
        </Field>
        <Field label="Owner name" required>
          <Input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
        </Field>
        <Field label="Owner email" required>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <Field label="Temporary password" required hint="At least 8 characters">
          <Input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Field label="Plan">
          <Select value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })}>
            <option value="">Starter (default)</option>
            {plans?.plans.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="trial">Trial</option>
            <option value="active">Active</option>
          </Select>
        </Field>
        {form.status === 'trial' && (
          <Field label="Trial length (days)">
            <Input type="number" value={form.trialDays} onChange={(e) => setForm({ ...form, trialDays: Number(e.target.value) })} />
          </Field>
        )}
      </div>
    </Modal>
  );
}

/* --------------------------------------------------- business + permissions */

export function BusinessDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('permissions');
  const [resetting, setResetting] = useState(false);

  const { data, loading, reload } = useAsync<any>(() => api.get(`/developer/businesses/${id}`), [id]);
  const { data: plans } = useAsync<any>(() => api.get('/developer/plans'), []);

  if (loading) return <DevBody><Skeleton className="h-96" /></DevBody>;
  if (!data) return <DevBody><EmptyState title="Business not found" /></DevBody>;

  const { business, row, resolved, catalogue, users, overrides } = data;
  const planFeatures = new Set(plans?.plans.find((p: any) => p.id === business.planId)?.features ?? []);
  const effective = new Set<string>(resolved.features);

  const toggle = async (key: string, enabled: boolean) => {
    try {
      await api.post(`/developer/businesses/${id}/features/${key}`, { enabled });
      reload();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  const patch = async (body: any, message: string) => {
    try {
      await api.patch(`/developer/businesses/${id}`, body);
      toast.push(message, 'success');
      reload();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  const destroy = async () => {
    const confirm = window.prompt(`Type "${business.slug}" to permanently delete this business and all its data.`);
    if (confirm !== business.slug) return;
    try {
      await api.del(`/developer/businesses/${id}`, { confirm: business.slug });
      toast.push('Business deleted.', 'success');
      navigate('/dev/businesses');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  const groups: Record<string, any[]> = {};
  for (const f of catalogue) (groups[f.group] = groups[f.group] ?? []).push(f);

  return (
    <>
      <DevHeader
        title={business.name}
        subtitle={`/${business.slug} · ${business.ownerName} · ${business.email}`}
        actions={
          <>
            <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => navigate('/dev/businesses')}>Back</Button>
            <Link to={`/store/${business.slug}`} target="_blank">
              <Button variant="secondary" icon={<ExternalLink size={15} />}>Storefront</Button>
            </Link>
            <Button variant="secondary" icon={<KeyRound size={15} />} onClick={() => setResetting(true)}>Reset owner password</Button>
          </>
        }
      />

      <DevBody className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Tile label="Status" value={titleCase(row.status)} />
          <Tile label="Plan" value={row.plan?.name ?? '—'} accent />
          <Tile label="Capabilities" value={`${resolved.features.length} of ${catalogue.length}`} />
          <Tile label="Products" value={`${row.usage.products}${row.limits.products >= 0 ? ` / ${row.limits.products}` : ''}`} />
          <Tile label="Lifetime revenue" value={money(row.usage.revenue)} />
        </div>

        <Tabs
          tabs={[
            { id: 'permissions', label: 'Permission matrix' },
            { id: 'plan', label: 'Plan & limits' },
            { id: 'users', label: 'Users', count: users.length },
            { id: 'danger', label: 'Danger zone' },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === 'permissions' && (
          <Panel
            title="Feature access"
            subtitle="A tick that differs from the plan is stored as a per-business override"
          >
            <div className="space-y-7">
              {Object.entries(groups).map(([group, items]) => (
                <div key={group}>
                  <p className="mb-3 font-ui text-micro uppercase tracking-[0.16em] text-accent">{group}</p>
                  <div className="grid gap-2 lg:grid-cols-2">
                    {items.map((f) => {
                      const on = effective.has(f.key);
                      const inPlan = planFeatures.has(f.key);
                      const granted = overrides.grant?.includes(f.key);
                      const revoked = overrides.revoke?.includes(f.key);
                      return (
                        <div key={f.key}
                          className={clsx('flex items-start gap-3 rounded-card border p-3.5 transition-colors',
                            on ? 'border-accent/40 bg-accent/[0.04]' : 'border-line')}>
                          <Switch checked={on} onChange={(v) => toggle(f.key, v)} label={f.label} />
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-2 text-[0.86rem] font-medium text-ink">
                              {f.label}
                              {granted && <Badge tone="accent">Override on</Badge>}
                              {revoked && <Badge tone="critical">Override off</Badge>}
                              {!granted && !revoked && inPlan && <Badge>From plan</Badge>}
                            </p>
                            <p className="mt-0.5 text-[0.75rem] leading-snug text-muted">{f.description}</p>
                            <p className="mt-1 font-mono text-[0.66rem] text-faint">{f.key}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 flex items-start gap-2 rounded-card border border-line bg-raised/50 p-4 text-[0.8rem] leading-relaxed text-muted">
              <ShieldAlert size={15} className="mt-0.5 shrink-0 text-accent" />
              These toggles are enforced server-side on every request, not merely hidden in the owner's UI. Revoking a
              capability takes effect on the tenant's next API call.
            </p>
          </Panel>
        )}

        {tab === 'plan' && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Plan & status">
              <div className="space-y-4">
                <Field label="Plan">
                  <Select value={business.planId ?? ''} onChange={(e) => patch({ planId: e.target.value || null }, 'Plan changed.')}>
                    <option value="">No plan</option>
                    {plans?.plans.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name} — {money(p.priceMonthly)}/mo</option>
                    ))}
                  </Select>
                </Field>

                <Field label="Status" hint="Suspending revokes every capability immediately">
                  <Select value={business.status} onChange={(e) => patch({ status: e.target.value }, 'Status updated.')}>
                    <option value="active">Active</option>
                    <option value="trial">Trial</option>
                    <option value="suspended">Suspended</option>
                    <option value="expired">Expired</option>
                  </Select>
                </Field>

                {business.trialEndsAt && (
                  <p className="text-[0.8rem] text-muted">Trial ends {date(business.trialEndsAt)}</p>
                )}
              </div>
            </Panel>

            <Panel title="Limit overrides" subtitle="Blank falls back to the plan's limit. −1 means unlimited.">
              <LimitEditor
                limits={resolved.limits}
                overrides={business.limitOverrides ?? {}}
                onSave={(v: Record<string, number>) => patch({ limitOverrides: v }, 'Limits updated.')}
              />
            </Panel>
          </div>
        )}

        {tab === 'users' && (
          <Panel title="Users">
            <Table>
              <thead><tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Last sign-in</Th></tr></thead>
              <tbody>
                {users.map((u: any) => (
                  <tr key={u.id}>
                    <Td className="font-medium text-ink">{u.name}</Td>
                    <Td className="text-muted">{u.email}</Td>
                    <Td><Badge tone={u.role === 'owner' ? 'accent' : 'neutral'}>{titleCase(u.role)}</Badge></Td>
                    <Td className="text-[0.8rem] text-muted">{u.lastLoginAt ? relative(u.lastLoginAt) : 'Never'}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Panel>
        )}

        {tab === 'danger' && (
          <Panel title="Danger zone">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-critical/30 bg-critical/5 p-5">
              <div>
                <p className="font-medium text-ink">Delete this business</p>
                <p className="mt-1 max-w-lg text-[0.82rem] leading-relaxed text-muted">
                  Removes the tenant and every product, customer, order, invoice and inventory record it owns.
                  This cannot be undone.
                </p>
              </div>
              <Button variant="danger" icon={<Trash2 size={15} />} onClick={destroy}>Delete permanently</Button>
            </div>
          </Panel>
        )}
      </DevBody>

      {resetting && <ResetPassword id={id} onClose={() => setResetting(false)} />}
    </>
  );
}

function LimitEditor({ limits, overrides, onSave }: any) {
  const [draft, setDraft] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(overrides).map(([k, v]) => [k, String(v)])),
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {Object.keys(limits).map((key) => (
          <Field key={key} label={titleCase(key)} hint={`Plan: ${limits[key] === -1 ? 'unlimited' : limits[key]}`}>
            <Input type="number" value={draft[key] ?? ''} placeholder={String(limits[key])}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
          </Field>
        ))}
      </div>
      <Button size="sm" onClick={() => onSave(
        Object.fromEntries(Object.entries(draft)
          .filter(([, v]) => String(v) !== '')
          .map(([k, v]) => [k, Number(v)])),
      )}>
        Save limits
      </Button>
    </div>
  );
}

function ResetPassword({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.post(`/developer/businesses/${id}/reset-password`, { password });
      toast.push('Password reset. All existing sessions were signed out.', 'success');
      onClose();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} size="sm" title="Reset owner password"
      description="The owner's existing sessions are invalidated immediately."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Reset</Button></>}>
      <Field label="New password" required hint="At least 8 characters">
        <Input value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
    </Modal>
  );
}

/* --------------------------------------------------------------------- plans */

export function Plans() {
  const toast = useToast();
  const [editing, setEditing] = useState<any | null>(null);
  const { data, loading, reload } = useAsync<any>(() => api.get('/developer/plans'), []);
  const { data: features } = useAsync<any>(() => api.get('/developer/features'), []);

  const remove = async (plan: any) => {
    if (!window.confirm(`Delete the ${plan.name} plan?`)) return;
    try {
      await api.del(`/developer/plans/${plan.id}`);
      toast.push('Plan deleted.', 'success');
      reload();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  return (
    <>
      <DevHeader
        title="Plans"
        subtitle="Entitlement bundles. Plans are data — create as many as you need."
        actions={
          <Button icon={<Plus size={15} />} onClick={() => setEditing({
            name: '', tier: 'custom', description: '', priceMonthly: 0, priceYearly: 0,
            features: [], limits: { products: 50, users: 1, stores: 1, invoicesPerMonth: 100 }, active: true,
          })}>
            New plan
          </Button>
        }
      />

      <DevBody>
        {loading ? <Skeleton className="h-72" /> : (
          <div className="grid gap-4 lg:grid-cols-3">
            {data.plans.map((p: any) => (
              <div key={p.id} className="flex flex-col rounded-card border border-line bg-surface p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-[1.6rem] text-ink">{p.name}</p>
                    <Badge tone="accent" className="mt-1.5">{titleCase(p.tier)}</Badge>
                  </div>
                  <div className="text-right">
                    <p className="num font-ui tracking-tight text-[1.5rem] text-accent">{money(p.priceMonthly)}</p>
                    <p className="text-[0.7rem] text-faint">per month</p>
                  </div>
                </div>

                <p className="mt-4 text-[0.85rem] leading-relaxed text-muted">{p.description}</p>

                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[0.8rem]">
                  {Object.entries(p.limits ?? {}).map(([k, v]: any) => (
                    <div key={k}>
                      <dt className="text-faint">{titleCase(k)}</dt>
                      <dd className="num text-ink">{v === -1 ? 'Unlimited' : v}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                  <span className="text-[0.8rem] text-muted">
                    {p.features.length} capabilities · {p.businessCount} business{p.businessCount === 1 ? '' : 'es'}
                  </span>
                </div>

                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => setEditing(p)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p)} disabled={p.businessCount > 0}>
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DevBody>

      {editing && features && (
        <PlanEditor
          initial={editing}
          catalogue={features}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
    </>
  );
}

function PlanEditor({ initial, catalogue, onClose, onSaved }: any) {
  const toast = useToast();
  const [form, setForm] = useState<any>({ ...initial });
  const [saving, setSaving] = useState(false);
  const isNew = !initial.id;
  const selected = new Set<string>(form.features);

  const toggle = (key: string) => {
    const next = new Set(selected);
    next.has(key) ? next.delete(key) : next.add(key);
    setForm({ ...form, features: [...next] });
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        name: form.name, tier: form.tier, description: form.description,
        priceMonthly: Number(form.priceMonthly), priceYearly: Number(form.priceYearly),
        features: form.features,
        limits: Object.fromEntries(Object.entries(form.limits).map(([k, v]) => [k, Number(v)])),
        active: form.active,
      };
      if (isNew) await api.post('/developer/plans', payload);
      else await api.patch(`/developer/plans/${initial.id}`, payload);
      toast.push(isNew ? 'Plan created.' : 'Plan updated.', 'success');
      onSaved();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} size="lg" title={isNew ? 'New plan' : form.name}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Save plan</Button></>}>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Tier">
            <Select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {['starter', 'professional', 'enterprise', 'custom'].map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
            </Select>
          </Field>
          <Field label="Monthly price"><Input type="number" value={form.priceMonthly} onChange={(e) => setForm({ ...form, priceMonthly: e.target.value })} /></Field>
          <Field label="Yearly price"><Input type="number" value={form.priceYearly} onChange={(e) => setForm({ ...form, priceYearly: e.target.value })} /></Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>

        <div>
          <p className="mb-3 font-ui text-micro uppercase tracking-[0.14em] text-accent">Limits</p>
          <div className="grid gap-4 sm:grid-cols-4">
            {Object.keys(form.limits).map((k) => (
              <Field key={k} label={titleCase(k)} hint="−1 = unlimited">
                <Input type="number" value={form.limits[k]}
                  onChange={(e) => setForm({ ...form, limits: { ...form.limits, [k]: e.target.value } })} />
              </Field>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="font-ui text-micro uppercase tracking-[0.14em] text-accent">
              Capabilities · {form.features.length} selected
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setForm({ ...form, features: catalogue.features.map((f: any) => f.key) })}>
                Select all
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setForm({ ...form, features: [] })}>Clear</Button>
            </div>
          </div>

          <div className="space-y-4">
            {catalogue.groups.map((g: any) => (
              <div key={g.group}>
                <p className="mb-2 text-[0.78rem] font-medium text-muted">{g.group}</p>
                <div className="flex flex-wrap gap-1.5">
                  {g.items.map((f: any) => (
                    <button key={f.key} onClick={() => toggle(f.key)} title={f.description}
                      className={clsx('inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-[0.76rem] transition-colors',
                        selected.has(f.key) ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-ink')}>
                      {selected.has(f.key) ? <Check size={11} /> : <Plus size={11} />}
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ features */

export function Features() {
  const { data, loading } = useAsync<any>(() => api.get('/developer/features'), []);
  const { data: businesses } = useAsync<any>(() => api.get('/developer/businesses'), []);

  return (
    <>
      <DevHeader title="Feature catalogue"
        subtitle="Every capability the platform can grant, and who currently has it" />
      <DevBody>
        {loading ? <Skeleton className="h-96" /> : (
          <div className="space-y-5">
            {data.groups.map((g: any) => (
              <Panel key={g.group} title={g.group}>
                <Table>
                  <thead><tr><Th>Capability</Th><Th>Key</Th><Th>What it unlocks</Th><Th align="right">Businesses</Th></tr></thead>
                  <tbody>
                    {g.items.map((f: any) => {
                      const count = businesses?.businesses.filter((b: any) =>
                        b.themes.includes(f.key.split('.')[1]) || b.featureCount > 0).length;
                      return (
                        <tr key={f.key}>
                          <Td className="font-medium text-ink">{f.label}</Td>
                          <Td className="font-mono text-[0.74rem] text-accent">{f.key}</Td>
                          <Td className="max-w-md text-[0.82rem] text-muted">{f.description}</Td>
                          <Td align="right" className="num text-muted">{count ?? '—'}</Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </Panel>
            ))}
          </div>
        )}
      </DevBody>
    </>
  );
}

/* -------------------------------------------------------------------- themes */

export function Themes() {
  const { data, loading } = useAsync<any>(() => api.get('/developer/businesses'), []);

  return (
    <>
      <DevHeader title="Themes" subtitle="Which storefront experience each business is licensed to run" />
      <DevBody className="space-y-5">
        <div className="grid gap-4 lg:grid-cols-3">
          {(['gold', 'silver', 'diamond'] as const).map((t) => {
            const meta = THEMES[t];
            const count = data?.businesses.filter((b: any) => b.themes.includes(t)).length ?? 0;
            return (
              <div key={t} className="overflow-hidden rounded-card border border-line bg-surface">
                <div className="h-28" style={{ background: meta.swatch }} />
                <div className="p-5">
                  <p className="font-display text-[1.5rem] text-ink">{meta.label}</p>
                  <p className="text-[0.8rem] text-muted">{meta.tagline}</p>
                  <p className="num mt-4 text-[1.4rem] text-accent">{count}</p>
                  <p className="text-[0.72rem] text-faint">businesses licensed</p>
                  <p className="mt-3 font-mono text-[0.68rem] text-faint">theme.{t}</p>
                </div>
              </div>
            );
          })}
        </div>

        <Panel title="Theme access by business">
          {loading ? <Skeleton className="h-64" /> : (
            <Table>
              <thead><tr><Th>Business</Th><Th>Plan</Th><Th align="center">Gold</Th><Th align="center">Silver</Th><Th align="center">Diamond</Th><Th /></tr></thead>
              <tbody>
                {data.businesses.map((b: any) => (
                  <tr key={b.id} className="transition-colors hover:bg-raised/40">
                    <Td className="font-medium text-ink">{b.name}</Td>
                    <Td className="text-muted">{b.plan?.name ?? '—'}</Td>
                    {(['gold', 'silver', 'diamond'] as const).map((t) => (
                      <Td key={t} align="center">
                        {b.themes.includes(t)
                          ? <Check size={15} className="mx-auto text-positive" />
                          : <X size={15} className="mx-auto text-faint" />}
                      </Td>
                    ))}
                    <Td>
                      <Link to={`/dev/businesses/${b.id}`}><Button size="sm" variant="ghost">Manage</Button></Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      </DevBody>
    </>
  );
}

/* ------------------------------------------------------------- subscriptions */

export function Subscriptions() {
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const { data, loading, reload } = useAsync<any>(() => api.get('/developer/subscriptions'), []);
  const { data: businesses } = useAsync<any>(() => api.get('/developer/businesses'), []);
  const { data: plans } = useAsync<any>(() => api.get('/developer/plans'), []);

  const cancel = async (sub: any) => {
    if (!window.confirm('Cancel this subscription? The business will be marked expired.')) return;
    try {
      await api.patch(`/developer/subscriptions/${sub.id}`, { status: 'cancelled' });
      toast.push('Subscription cancelled.', 'success');
      reload();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  return (
    <>
      <DevHeader title="Subscriptions" subtitle="Billing cycles and renewals"
        actions={<Button icon={<Plus size={15} />} onClick={() => setCreating(true)}>New subscription</Button>} />

      <DevBody>
        <div className="rounded-card border border-line bg-surface">
          {loading ? <Skeleton className="m-5 h-64" /> : !data?.subscriptions.length ? (
            <EmptyState title="No subscriptions recorded" body="Attach a plan to a business to start a billing cycle." />
          ) : (
            <Table>
              <thead><tr><Th>Business</Th><Th>Plan</Th><Th>Cycle</Th><Th align="right">Amount</Th><Th>Started</Th><Th>Renews</Th><Th>Status</Th><Th /></tr></thead>
              <tbody>
                {data.subscriptions.map((s: any) => (
                  <tr key={s.id} className="transition-colors hover:bg-raised/40">
                    <Td className="font-medium text-ink">{s.business}</Td>
                    <Td className="text-muted">{s.plan}</Td>
                    <Td className="capitalize text-muted">{s.billingCycle}</Td>
                    <Td align="right" className="num">{money(s.amount)}</Td>
                    <Td className="text-[0.8rem] text-muted">{date(s.startedAt)}</Td>
                    <Td className="text-[0.8rem] text-muted">{date(s.renewsAt)}</Td>
                    <Td>
                      <Badge tone={s.status === 'active' ? 'positive' : s.status === 'trialing' ? 'warning' : 'critical'}>
                        {titleCase(s.status)}
                      </Badge>
                    </Td>
                    <Td>
                      {s.status !== 'cancelled' && (
                        <Button size="sm" variant="ghost" onClick={() => cancel(s)}>Cancel</Button>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </DevBody>

      {creating && (
        <NewSubscription
          businesses={businesses?.businesses ?? []}
          plans={plans?.plans ?? []}
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); reload(); }}
        />
      )}
    </>
  );
}

function NewSubscription({ businesses, plans, onClose, onSaved }: any) {
  const toast = useToast();
  const [form, setForm] = useState({ businessId: '', planId: '', billingCycle: 'monthly', status: 'active' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.post('/developer/subscriptions', form);
      toast.push('Subscription created.', 'success');
      onSaved();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} size="sm" title="New subscription"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Create</Button></>}>
      <div className="space-y-4">
        <Field label="Business" required>
          <Select value={form.businessId} onChange={(e) => setForm({ ...form, businessId: e.target.value })}>
            <option value="">Choose…</option>
            {businesses.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        </Field>
        <Field label="Plan" required>
          <Select value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })}>
            <option value="">Choose…</option>
            {plans.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Billing cycle">
          <Select value={form.billingCycle} onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </Select>
        </Field>
        <Field label="Status" hint="Trialing keeps the business on trial status">
          <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option>
            <option value="trialing">Trialing</option>
            <option value="past_due">Past due</option>
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------- audit log */

export function AuditLog() {
  const [action, setAction] = useState('');
  const { data, loading } = useAsync<any>(
    () => api.get('/developer/audit', { action: action || undefined }), [action],
  );

  return (
    <>
      <DevHeader title="Audit log" subtitle="Every privileged action across the platform" />
      <DevBody className="space-y-4">
        <Select value={action} onChange={(e) => setAction(e.target.value)} className="h-10 w-64">
          <option value="">All actions</option>
          {['auth', 'dev', 'business', 'product', 'inventory', 'sale', 'invoice', 'customer', 'upload'].map((a) => (
            <option key={a} value={a}>{titleCase(a)}</option>
          ))}
        </Select>

        <div className="rounded-card border border-line bg-surface">
          {loading ? <Skeleton className="m-5 h-72" /> : !data?.logs.length ? (
            <EmptyState title="Nothing logged yet" body="Privileged actions will appear here as they happen." />
          ) : (
            <Table>
              <thead><tr><Th>When</Th><Th>Actor</Th><Th>Role</Th><Th>Action</Th><Th>Detail</Th></tr></thead>
              <tbody>
                {data.logs.map((l: any) => (
                  <tr key={l.id} className="transition-colors hover:bg-raised/40">
                    <Td className="whitespace-nowrap text-[0.78rem] text-muted">{dateTime(l.at)}</Td>
                    <Td className="text-[0.82rem] text-ink">{l.userEmail ?? '—'}</Td>
                    <Td><Badge tone={l.role === 'developer' ? 'accent' : 'neutral'}>{titleCase(l.role)}</Badge></Td>
                    <Td className="font-mono text-[0.76rem] text-accent">{l.action}</Td>
                    <Td className="max-w-md truncate font-mono text-[0.72rem] text-muted">
                      {JSON.stringify(l.detail)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </DevBody>
    </>
  );
}
