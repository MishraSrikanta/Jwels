/**
 * Brand intake — the developer's half of the onboarding flow.
 *
 * Four screens in one modal: brand, where they trade, tax, then the owner and
 * their plan. Submitting posts the whole thing to `POST /developer/businesses`,
 * which creates the tenant and generates the owner's login in the same request.
 *
 * The generated password comes back in that response and nowhere else, ever —
 * it is bcrypt-hashed before the row is written. So the last screen is a
 * hand-off: copy it, download it, send it. Close the modal and it is gone.
 */
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Building2, Check, Copy, Download, Eye, EyeOff,
  Plus, ShieldAlert, Sparkles,
} from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { money, titleCase } from '../lib/format';
import {
  Badge, Button, Field, Input, Modal, Select, Switch, useToast,
} from '../components/ui';
import { platform, PROJECT_DOMAIN, SHOP_NAME } from '@config';

/* --------------------------------------------------------------- utilities */

/** Mirrors the server's `slugify` so the preview matches what gets created. */
export function slugify(value: string) {
  return value
    // Strip combining marks so "Café" slugs to "cafe", not "caf-".
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** `platform.website` is the source of truth for the generated login domain. */
export const MAIL_DOMAIN = (() => {
  try {
    return new URL(platform.website).hostname.replace(/^www\./, '');
  } catch {
    return PROJECT_DOMAIN;
  }
})();

export interface IssuedCredential {
  userId?: string;
  name?: string;
  email: string;
  password: string;
  role?: string;
  mustChangePassword?: boolean;
  loginUrl?: string;
}

/* -------------------------------------------------------- credentials panel */

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.push('The browser refused clipboard access — select and copy by hand.', 'error');
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="shrink-0 rounded-card p-1.5 text-faint transition-colors hover:bg-raised hover:text-accent"
    >
      {copied ? <Check size={14} className="text-positive" /> : <Copy size={14} />}
    </button>
  );
}

function Secret({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center gap-2 border-b border-line/70 py-2.5 last:border-b-0">
      <span className="w-28 shrink-0 font-ui text-micro uppercase tracking-[0.13em] text-faint">{label}</span>
      <span className={clsx('min-w-0 flex-1 break-all text-[0.86rem] text-ink', mono && 'font-mono')}>
        {value}
      </span>
      <CopyButton value={value} label={label} />
    </div>
  );
}

/**
 * Reveal-once hand-off. Used both after creating a business and after issuing
 * or resetting any individual login.
 */
export function CredentialsPanel({
  credentials, businessName, note,
}: { credentials: IssuedCredential[]; businessName?: string; note?: string }) {
  const [visible, setVisible] = useState(false);

  const asText = useMemo(() => {
    const head = businessName ? `${businessName} — ${platform.name} sign-in\n` : `${platform.name} sign-in\n`;
    const body = credentials.map((c) => [
      c.name ? `Name:     ${c.name}` : null,
      c.userId ? `User ID:  ${c.userId}` : null,
      `Email:    ${c.email}`,
      `Password: ${c.password}`,
      c.role ? `Role:     ${titleCase(c.role)}` : null,
      `Sign in:  ${c.loginUrl ?? `${window.location.origin}/login`}`,
      'This password is temporary and must be changed on first sign-in.',
    ].filter(Boolean).join('\n')).join('\n\n');
    return `${head}\n${body}\n`;
  }, [credentials, businessName]);

  const download = () => {
    const blob = new Blob([asText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugify(businessName ?? platform.name)}-credentials.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-card border border-warning/35 bg-warning/[0.07] p-4">
        <ShieldAlert size={16} className="mt-0.5 shrink-0 text-warning" />
        <p className="text-[0.82rem] leading-relaxed text-muted">
          {note ?? 'This is the only time the password is shown. It is hashed before it is stored, so it cannot be recovered — only reset. Copy it before you close this.'}
        </p>
      </div>

      {credentials.map((c) => (
        <div key={c.email} className="rounded-card border border-accent/40 bg-accent/[0.04] p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-[1.2rem] text-ink">{c.name ?? c.email}</p>
            <div className="flex items-center gap-2">
              {c.role && <Badge tone="accent">{titleCase(c.role)}</Badge>}
              {c.mustChangePassword && <Badge tone="warning">Temporary</Badge>}
            </div>
          </div>

          {c.userId && <Secret label="User ID" value={c.userId} />}
          <Secret label="Email" value={c.email} />

          <div className="flex items-center gap-2 border-b border-line/70 py-2.5 last:border-b-0">
            <span className="w-28 shrink-0 font-ui text-micro uppercase tracking-[0.13em] text-faint">Password</span>
            <span className="min-w-0 flex-1 break-all font-mono text-[0.86rem] text-ink">
              {visible ? c.password : '•'.repeat(Math.min(c.password.length, 20))}
            </span>
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Hide password' : 'Show password'}
              className="shrink-0 rounded-card p-1.5 text-faint transition-colors hover:bg-raised hover:text-accent"
            >
              {visible ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <CopyButton value={c.password} label="password" />
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={<Copy size={14} />}
          onClick={() => navigator.clipboard.writeText(asText).catch(() => {})}>
          Copy all
        </Button>
        <Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={download}>
          Download .txt
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ intake wizard */

const STEPS = [
  { id: 'brand', title: 'The brand', blurb: 'The name above the door and how to reach them.' },
  { id: 'trade', title: 'Where they trade', blurb: 'Printed on every invoice and shown on the storefront.' },
  { id: 'tax', title: 'Tax registration', blurb: 'Decides how tax is computed. The owner can revise this later.' },
  { id: 'owner', title: 'Owner & plan', blurb: 'Who signs in, and what they are entitled to.' },
];

const BLANK = {
  brand: { name: '', slug: '', legalName: '', tagline: '', phone: '', email: '', website: '' },
  address: { line1: '', line2: '', city: '', district: '', state: '', country: 'India', pincode: '' },
  gst: { registered: false, gstin: '', stateCode: '', defaultRate: 3 },
  owner: { name: '', email: '', phone: '' },
  planId: '',
  status: 'trial',
  trialDays: 14,
  grantFeatures: [] as string[],
};

export default function BrandOnboarding({
  onClose, onCreated,
}: { onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const { data: plans } = useAsync<any>(() => api.get('/developer/plans'), []);
  const { data: features } = useAsync<any>(() => api.get('/developer/features'), []);

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...BLANK });
  const [issued, setIssued] = useState<{ business: any; credentials: IssuedCredential[] } | null>(null);

  const set = (section: keyof typeof BLANK | '', patch: any) =>
    setForm((f) => (section ? { ...f, [section]: { ...(f[section] as any), ...patch } } : { ...f, ...patch }));

  const slug = form.brand.slug || slugify(form.brand.name);
  const ownerEmailPreview = slug ? `owner@${slug}.${MAIL_DOMAIN}` : `owner@<brand>.${MAIL_DOMAIN}`;

  const canAdvance = () => {
    if (step === 0) return form.brand.name.trim().length > 1 && form.brand.phone.trim().length > 5;
    if (step === 1) return Boolean(form.address.city.trim() && form.address.state.trim());
    if (step === 2) return !form.gst.registered || (form.gst.gstin.length >= 15 && Boolean(form.gst.stateCode));
    return form.owner.name.trim().length > 1;
  };

  const create = async () => {
    setSaving(true);
    try {
      const res = await api.post<{ business: any; credentials: IssuedCredential[] }>('/developer/businesses', {
        brand: { ...form.brand, slug: form.brand.slug || undefined },
        address: form.address,
        gst: { ...form.gst, defaultRate: Number(form.gst.defaultRate) },
        owner: { ...form.owner, email: form.owner.email.trim() || null },
        planId: form.planId || undefined,
        status: form.status,
        trialDays: Number(form.trialDays),
        grantFeatures: form.grantFeatures,
        generateCredentials: true,
      });
      setIssued(res);
      toast.push(`${res.business.name} created. Hand the credentials over now.`, 'success');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------------------------------------------------- reveal state */

  if (issued) {
    return (
      <Modal
        open
        onClose={onCreated}
        size="md"
        title={`${issued.business.name} is live`}
        description="The tenant, its owner login and a starting rate card have been created."
        footer={<Button onClick={onCreated} icon={<Check size={15} />}>I have saved these</Button>}
      >
        <CredentialsPanel credentials={issued.credentials} businessName={issued.business.name} />

        <div className="mt-5 rounded-card border border-line bg-raised/40 p-4">
          <p className="font-ui text-micro uppercase tracking-[0.14em] text-accent">What happens next</p>
          <ol className="mt-3 space-y-2 text-[0.83rem] leading-relaxed text-muted">
            <li>1 — The owner signs in at <span className="font-mono text-ink">/login</span> with the details above.</li>
            <li>2 — They are made to replace the temporary password before anything else loads.</li>
            <li>3 — The setup wizard collects their shop name, address, tax details and collections.</li>
            <li>4 — Their storefront goes live at <span className="font-mono text-ink">/store/{issued.business.slug}</span>.</li>
          </ol>
        </div>
      </Modal>
    );
  }

  /* ----------------------------------------------------------- form state */

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="New business"
      description={`Step ${step + 1} of ${STEPS.length} — ${current.title}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {step > 0 && (
            <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          {isLast ? (
            <Button onClick={create} loading={saving} disabled={!canAdvance()} icon={!saving ? <Sparkles size={15} /> : undefined}>
              Create & issue login
            </Button>
          ) : (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!canAdvance()} icon={<ArrowRight size={15} />}>
              Continue
            </Button>
          )}
        </>
      }
    >
      {/* progress */}
      <ol className="mb-7 flex gap-2">
        {STEPS.map((s, i) => (
          <li key={s.id} className="flex-1">
            <button onClick={() => i < step && setStep(i)} disabled={i > step} className="w-full text-left">
              <div className={clsx('h-[3px] rounded-full transition-colors duration-500',
                i < step ? 'bg-accent' : i === step ? 'bg-accent/60' : 'bg-line')} />
              <span className={clsx('mt-2 hidden text-[0.68rem] uppercase tracking-[0.1em] sm:block',
                i <= step ? 'text-muted' : 'text-faint')}>
                {s.title}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="mb-5 text-[0.86rem] text-muted">{current.blurb}</p>

          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Jewellery brand name" required className="sm:col-span-2">
                <Input value={form.brand.name} onChange={(e) => set('brand', { name: e.target.value })}
                  placeholder={SHOP_NAME} autoFocus />
              </Field>
              <Field label="Storefront address" className="sm:col-span-2"
                hint={form.brand.name ? `Their shop will live at /store/${slug || '…'}` : 'Derived from the brand name if left blank'}>
                <Input value={form.brand.slug} onChange={(e) => set('brand', { slug: slugify(e.target.value) })}
                  placeholder={slugify(form.brand.name) || slugify(SHOP_NAME)} />
              </Field>
              <Field label="Legal business name" hint="As registered">
                <Input value={form.brand.legalName} onChange={(e) => set('brand', { legalName: e.target.value })} />
              </Field>
              <Field label="Phone" required>
                <Input value={form.brand.phone} onChange={(e) => set('brand', { phone: e.target.value })} placeholder="+91" />
              </Field>
              <Field label="Business email" hint="Public contact, not the login">
                <Input type="email" value={form.brand.email} onChange={(e) => set('brand', { email: e.target.value })} />
              </Field>
              <Field label="Website">
                <Input value={form.brand.website} onChange={(e) => set('brand', { website: e.target.value })} />
              </Field>
              <Field label="Tagline" className="sm:col-span-2">
                <Input value={form.brand.tagline} onChange={(e) => set('brand', { tagline: e.target.value })}
                  placeholder="Hand-made since 1974" />
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Address line 1" className="sm:col-span-2">
                <Input value={form.address.line1} onChange={(e) => set('address', { line1: e.target.value })} autoFocus />
              </Field>
              <Field label="Address line 2" className="sm:col-span-2">
                <Input value={form.address.line2} onChange={(e) => set('address', { line2: e.target.value })} />
              </Field>
              <Field label="City" required>
                <Input value={form.address.city} onChange={(e) => set('address', { city: e.target.value })} />
              </Field>
              <Field label="District">
                <Input value={form.address.district} onChange={(e) => set('address', { district: e.target.value })} />
              </Field>
              <Field label="State" required>
                <Input value={form.address.state} onChange={(e) => set('address', { state: e.target.value })} />
              </Field>
              <Field label="PIN code">
                <Input value={form.address.pincode} onChange={(e) => set('address', { pincode: e.target.value })} />
              </Field>
              <Field label="Country">
                <Input value={form.address.country} onChange={(e) => set('address', { country: e.target.value })} />
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <label className="flex items-center gap-3 rounded-card border border-line p-4">
                <Switch checked={form.gst.registered} onChange={(v) => set('gst', { registered: v })} />
                <div>
                  <p className="text-[0.9rem] text-ink">This business is registered for GST</p>
                  <p className="text-[0.78rem] text-faint">Leave off to raise invoices without tax</p>
                </div>
              </label>

              {form.gst.registered && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="GSTIN" required className="sm:col-span-2">
                    <Input value={form.gst.gstin} maxLength={15}
                      onChange={(e) => set('gst', { gstin: e.target.value.toUpperCase() })}
                      placeholder="33AAGCA1234K1ZP" />
                  </Field>
                  <Field label="State code" required hint="Decides CGST/SGST vs IGST">
                    <Input value={form.gst.stateCode} maxLength={2}
                      onChange={(e) => set('gst', { stateCode: e.target.value })} placeholder="33" />
                  </Field>
                  <Field label="Default GST rate (%)" hint="Jewellery is normally 3%">
                    <Input type="number" step="0.5" value={form.gst.defaultRate}
                      onChange={(e) => set('gst', { defaultRate: e.target.value })} />
                  </Field>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Owner name" required className="sm:col-span-2">
                  <Input value={form.owner.name} onChange={(e) => set('owner', { name: e.target.value })}
                    placeholder="Srikanta Mishra" autoFocus />
                </Field>
                <Field label="Login email" className="sm:col-span-2"
                  hint={form.owner.email ? 'They will sign in with this address' : `Left blank, the platform issues ${ownerEmailPreview}`}>
                  <Input type="email" value={form.owner.email}
                    onChange={(e) => set('owner', { email: e.target.value })}
                    placeholder={ownerEmailPreview} />
                </Field>
                <Field label="Owner phone">
                  <Input value={form.owner.phone} onChange={(e) => set('owner', { phone: e.target.value })} />
                </Field>
                <Field label="Plan">
                  <Select value={form.planId} onChange={(e) => set('', { planId: e.target.value })}>
                    <option value="">Starter (default)</option>
                    {plans?.plans.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name} — {money(p.priceMonthly)}/mo</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Status">
                  <Select value={form.status} onChange={(e) => set('', { status: e.target.value })}>
                    <option value="trial">Trial</option>
                    <option value="active">Active</option>
                  </Select>
                </Field>
                {form.status === 'trial' && (
                  <Field label="Trial length (days)">
                    <Input type="number" value={form.trialDays}
                      onChange={(e) => set('', { trialDays: Number(e.target.value) })} />
                  </Field>
                )}
              </div>

              <div className="rounded-card border border-line bg-raised/40 p-4">
                <p className="flex items-center gap-2 font-ui text-micro uppercase tracking-[0.14em] text-accent">
                  <Building2 size={13} /> The password is generated
                </p>
                <p className="mt-2 text-[0.8rem] leading-relaxed text-muted">
                  You never choose it. A temporary password is issued when this business is created,
                  shown to you once on the next screen, and replaced by the owner the first time they sign in.
                </p>
              </div>

              {features?.groups?.length > 0 && (
                <div>
                  <p className="mb-1 font-ui text-micro uppercase tracking-[0.14em] text-accent">
                    Extra capabilities · {form.grantFeatures.length} selected
                  </p>
                  <p className="mb-3 text-[0.78rem] text-faint">
                    Granted on top of the plan. Everything here can be changed later from Client settings.
                  </p>
                  <div className="max-h-52 space-y-3 overflow-y-auto rounded-card border border-line p-3">
                    {features.groups.map((g: any) => (
                      <div key={g.group}>
                        <p className="mb-1.5 text-[0.75rem] font-medium text-muted">{g.group}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {g.items.map((f: any) => {
                            const on = form.grantFeatures.includes(f.key);
                            return (
                              <button key={f.key} type="button" title={f.description}
                                onClick={() => set('', {
                                  grantFeatures: on
                                    ? form.grantFeatures.filter((k) => k !== f.key)
                                    : [...form.grantFeatures, f.key],
                                })}
                                className={clsx('inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-[0.74rem] transition-colors',
                                  on ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-ink')}>
                                {on ? <Check size={11} /> : <Plus size={11} />}
                                {f.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </Modal>
  );
}
