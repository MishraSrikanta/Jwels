/**
 * Client settings — the developer's control surface over any customer.
 *
 * Pick a client, then change anything: their plan, their status, their limits,
 * every individual capability, and the logins that can reach the console. It is
 * the same set of endpoints the business detail page uses, gathered into one
 * place so a support request can be answered without hunting for the tenant.
 *
 * Feature toggles write per-business *overrides* on top of the plan — the plan
 * itself is never edited from here, so one customer getting a diamond trial
 * does not hand it to everyone else on the same tier.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Layers, Search, ShieldAlert, Undo2 } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { money, titleCase } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Select, Skeleton, Switch, Tabs, useToast,
} from '../components/ui';
import { Panel } from '../owner/Dashboard';
import { DevBody, DevHeader } from './DevLayout';
import ClientAccess from './ClientAccess';

export default function ClientSettings() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string>('');
  const [tab, setTab] = useState('features');
  const debounced = useDebounced(search);

  const { data: list, loading: listing } = useAsync<any>(
    () => api.get('/developer/businesses', { search: debounced || undefined }), [debounced],
  );
  const { data: plans } = useAsync<any>(() => api.get('/developer/plans'), []);

  const clients = list?.businesses ?? [];
  const activeId = selected || clients[0]?.id || '';

  const { data, loading, reload } = useAsync<any>(
    () => (activeId ? api.get(`/developer/businesses/${activeId}`) : Promise.resolve(null)), [activeId],
  );

  const toggle = async (key: string, enabled: boolean) => {
    try {
      await api.post(`/developer/businesses/${activeId}/features/${key}`, { enabled });
      reload();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  const patch = async (body: any, message: string) => {
    try {
      await api.patch(`/developer/businesses/${activeId}`, body);
      toast.push(message, 'success');
      reload();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  /** Drops every override so the client falls back to exactly what the plan says. */
  const resetToPlan = async () => {
    if (!window.confirm('Clear every per-client override? They fall back to their plan exactly.')) return;
    const { overrides } = data;
    const planFeatures = new Set<string>(plans?.plans.find((p: any) => p.id === data.business.planId)?.features ?? []);
    try {
      await Promise.all([
        ...(overrides.grant ?? []).map((k: string) =>
          api.post(`/developer/businesses/${activeId}/features/${k}`, { enabled: planFeatures.has(k) })),
        ...(overrides.revoke ?? []).map((k: string) =>
          api.post(`/developer/businesses/${activeId}/features/${k}`, { enabled: planFeatures.has(k) })),
      ]);
      await api.patch(`/developer/businesses/${activeId}`, { limitOverrides: {} });
      toast.push('Overrides cleared. This client now matches its plan.', 'success');
      reload();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  return (
    <>
      <DevHeader
        title="Client settings"
        subtitle="Change the plan, capabilities, limits and logins of any business"
        actions={data && (
          <>
            <Link to={`/dev/businesses/${activeId}`}>
              <Button variant="secondary" icon={<Layers size={15} />}>Full record</Button>
            </Link>
            <Link to={`/store/${data.business.slug}`} target="_blank">
              <Button variant="ghost" icon={<ExternalLink size={15} />}>Storefront</Button>
            </Link>
          </>
        )}
      />

      <DevBody className="space-y-5">
        {/* ------------------------------------------------------ client picker */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Find a client" className="h-10 pl-9" />
          </div>
          <Select
            value={activeId}
            onChange={(e) => setSelected(e.target.value)}
            className="h-10 w-full sm:w-72"
            disabled={listing || !clients.length}
          >
            {clients.map((b: any) => (
              <option key={b.id} value={b.id}>{b.name} — {b.plan?.name ?? 'no plan'}</option>
            ))}
          </Select>
        </div>

        {listing || loading ? (
          <Skeleton className="h-96" />
        ) : !clients.length ? (
          <EmptyState title="No clients match" body="Adjust the search, or create the first business." />
        ) : !data ? (
          <EmptyState title="Pick a client" body="Choose a business above to change what it can do." />
        ) : (
          <>
            {/* -------------------------------------------------------- summary */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-5">
              <div>
                <p className="font-display text-[1.5rem] text-ink">{data.business.name}</p>
                <p className="text-[0.8rem] text-muted">
                  /{data.business.slug} · {data.business.ownerName} · {data.business.email}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">{data.row.plan?.name ?? 'No plan'}</Badge>
                <Badge
                  tone={({ active: 'positive', trial: 'warning', suspended: 'critical' } as any)[data.business.status] ?? 'neutral'}
                  dot
                >
                  {titleCase(data.business.status)}
                </Badge>
                <Badge>{data.resolved.features.length} of {data.catalogue.length} capabilities</Badge>
              </div>
            </div>

            <Tabs
              tabs={[
                { id: 'features', label: 'Capabilities', count: data.resolved.features.length },
                { id: 'plan', label: 'Plan & limits' },
                { id: 'logins', label: 'Logins', count: data.users.length },
              ]}
              active={tab}
              onChange={setTab}
            />

            {tab === 'features' && (
              <FeatureBoard
                data={data}
                plans={plans}
                onToggle={toggle}
                onReset={resetToPlan}
              />
            )}

            {tab === 'plan' && (
              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Plan & status">
                  <div className="space-y-4">
                    <Field label="Plan" hint="Changing this re-resolves every capability immediately">
                      <Select value={data.business.planId ?? ''}
                        onChange={(e) => patch({ planId: e.target.value || null }, 'Plan changed.')}>
                        <option value="">No plan</option>
                        {plans?.plans.map((p: any) => (
                          <option key={p.id} value={p.id}>{p.name} — {money(p.priceMonthly)}/mo</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Status" hint="Suspending revokes every capability on the next API call">
                      <Select value={data.business.status}
                        onChange={(e) => patch({ status: e.target.value }, 'Status updated.')}>
                        <option value="active">Active</option>
                        <option value="trial">Trial</option>
                        <option value="suspended">Suspended</option>
                        <option value="expired">Expired</option>
                      </Select>
                    </Field>
                  </div>
                </Panel>

                <Panel title="Limits" subtitle="Blank falls back to the plan. −1 means unlimited.">
                  <LimitEditor
                    limits={data.resolved.limits}
                    overrides={data.business.limitOverrides ?? {}}
                    onSave={(v: Record<string, number>) => patch({ limitOverrides: v }, 'Limits updated.')}
                  />
                </Panel>
              </div>
            )}

            {tab === 'logins' && (
              <Panel title="Logins" subtitle="Issue a new ID for this client, reset a password, suspend access">
                <ClientAccess
                  businessId={activeId}
                  businessName={data.business.name}
                  businessSlug={data.business.slug}
                  users={data.users}
                  onChanged={reload}
                />
              </Panel>
            )}
          </>
        )}
      </DevBody>
    </>
  );
}

/* ------------------------------------------------------------ feature board */

function FeatureBoard({
  data, plans, onToggle, onReset,
}: { data: any; plans: any; onToggle: (k: string, v: boolean) => void; onReset: () => void }) {
  const [onlyChanged, setOnlyChanged] = useState(false);

  const planFeatures = new Set<string>(plans?.plans.find((p: any) => p.id === data.business.planId)?.features ?? []);
  const effective = new Set<string>(data.resolved.features);
  const grant: string[] = data.overrides.grant ?? [];
  const revoke: string[] = data.overrides.revoke ?? [];
  const overridden = new Set([...grant, ...revoke]);

  const groups: Record<string, any[]> = {};
  for (const f of data.catalogue) {
    if (onlyChanged && !overridden.has(f.key)) continue;
    (groups[f.group] = groups[f.group] ?? []).push(f);
  }

  return (
    <Panel
      title="Capabilities"
      subtitle="A tick that differs from the plan is stored as a per-client override"
      action={
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-[0.76rem] text-muted">
            <Switch checked={onlyChanged} onChange={setOnlyChanged} label="Only overrides" />
            Only overrides
          </label>
          <Button size="sm" variant="ghost" icon={<Undo2 size={13} />} onClick={onReset}
            disabled={!overridden.size && !Object.keys(data.business.limitOverrides ?? {}).length}>
            Reset to plan
          </Button>
        </div>
      }
    >
      {!Object.keys(groups).length ? (
        <EmptyState title="Nothing overridden" body="This client matches its plan exactly." />
      ) : (
        <div className="space-y-7">
          {Object.entries(groups).map(([group, items]) => (
            <div key={group}>
              <p className="mb-3 font-ui text-micro uppercase tracking-[0.16em] text-accent">{group}</p>
              <div className="grid gap-2 lg:grid-cols-2">
                {items.map((f) => {
                  const on = effective.has(f.key);
                  return (
                    <div key={f.key}
                      className={clsx('flex items-start gap-3 rounded-card border p-3.5 transition-colors',
                        on ? 'border-accent/40 bg-accent/[0.04]' : 'border-line')}>
                      <Switch checked={on} onChange={(v) => onToggle(f.key, v)} label={f.label} />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-[0.86rem] font-medium text-ink">
                          {f.label}
                          {grant.includes(f.key) && <Badge tone="accent">Added</Badge>}
                          {revoke.includes(f.key) && <Badge tone="critical">Removed</Badge>}
                          {!overridden.has(f.key) && planFeatures.has(f.key) && <Badge>From plan</Badge>}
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
      )}

      <p className="mt-6 flex items-start gap-2 rounded-card border border-line bg-raised/50 p-4 text-[0.8rem] leading-relaxed text-muted">
        <ShieldAlert size={15} className="mt-0.5 shrink-0 text-accent" />
        Enforced server-side on every request, not merely hidden in the client's UI. Adding a capability
        works the moment they reload; removing one starts returning
        <span className="font-mono text-ink"> 403 FEATURE_NOT_ENTITLED</span> on their next call.
      </p>
    </Panel>
  );
}

/* ------------------------------------------------------------- limit editor */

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
      <Button size="sm" icon={<Check size={14} />} onClick={() => onSave(
        Object.fromEntries(Object.entries(draft)
          .filter(([, v]) => String(v) !== '')
          .map(([k, v]) => [k, Number(v)])),
      )}>
        Save limits
      </Button>
    </div>
  );
}
