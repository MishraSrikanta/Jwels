/**
 * First-run setup.
 *
 * Five steps: business, address, GST, billing, storefront. The last step only
 * offers categories the developer has granted — the owner cannot switch on a
 * collection their plan does not include, and the server re-filters the same
 * list on save.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { titleCase } from '../lib/format';
import { ThemeScope, THEMES } from '../theme/ThemeProvider';
import { Button, Field, Input, JewelGlyph, Select, Switch, Textarea, useToast } from '../components/ui';
import { SHOP_NAME } from '@config';

const STEPS = [
  { id: 'business', title: 'Your business', blurb: 'The name above the door and who to reach.' },
  { id: 'address', title: 'Where you trade', blurb: 'Printed on every invoice and shown on the storefront.' },
  { id: 'gst', title: 'Tax registration', blurb: 'Determines how tax is computed and displayed.' },
  { id: 'billing', title: 'Billing', blurb: 'Invoice numbering and how you take payment.' },
  { id: 'storefront', title: 'Your storefront', blurb: 'Which collections you show the world.' },
];

export default function SetupWizard() {
  const { business, refresh, can, categories, themes } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<any>({
    name: business?.name ?? '',
    legalName: business?.legalName ?? business?.name ?? '',
    ownerName: business?.ownerName ?? '',
    phone: business?.phone ?? '',
    email: business?.email ?? '',
    website: business?.website ?? '',
    tagline: business?.tagline ?? '',
    address: { line1: '', line2: '', city: '', district: '', state: '', country: 'India', pincode: '', ...(business?.address ?? {}) },
    gst: {
      registered: false, gstin: '', legalName: '', tradeName: '',
      state: '', stateCode: '', defaultRate: 3, ...(business?.gst ?? {}),
    },
    billing: {
      invoicePrefix: 'INV', invoiceStartNumber: 1, currency: 'INR',
      paymentMethods: ['cash', 'upi', 'card'], roundOff: true,
      ...(business?.settings?.billing ?? {}),
    },
    storefront: (() => {
      const stored = business?.settings?.storefront ?? {};
      const hidden: string[] = Array.isArray(stored.hiddenCategories) ? stored.hiddenCategories : [];
      return {
        defaultTheme: themes[0] ?? 'gold', showPrices: true,
        heroHeadline: '', heroSubtext: '', aboutText: '',
        ...stored,
        categories: categories.filter((c) => !hidden.includes(c)),
      };
    })(),
  });

  const set = (path: string, patch: any) =>
    setForm((f: any) => (path ? { ...f, [path]: { ...f[path], ...patch } } : { ...f, ...patch }));

  const canAdvance = () => {
    if (step === 0) return form.name.trim().length > 1 && form.phone.trim().length > 5;
    if (step === 1) return form.address.city.trim() && form.address.state.trim();
    if (step === 2) return !form.gst.registered || (form.gst.gstin.length >= 15 && form.gst.stateCode);
    return true;
  };

  const finish = async () => {
    setSaving(true);
    try {
      await api.patch('/business', {
        name: form.name, legalName: form.legalName, ownerName: form.ownerName,
        phone: form.phone, email: form.email, website: form.website,
        tagline: form.tagline, address: form.address,
      });
      if (can('module.gst')) {
        await api.put('/business/gst', { ...form.gst, defaultRate: Number(form.gst.defaultRate) });
      }
      await api.patch('/business/settings/billing', {
        ...form.billing, invoiceStartNumber: Number(form.billing.invoiceStartNumber),
      });
      await api.patch('/business/settings/storefront', form.storefront);
      await api.patch('/business', { onboardingComplete: true });

      await refresh();
      toast.push('Your store is set up. Welcome aboard.', 'success');
      navigate('/app');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const current = STEPS[step];

  return (
    <ThemeScope theme="console">
      <div className="min-h-screen bg-canvas">
        <div className="mx-auto max-w-3xl px-6 py-12 sm:py-20">
          <header className="flex items-center gap-4">
            <JewelGlyph size={36} />
            <div>
              <p className="font-ui text-micro uppercase tracking-[0.2em] text-accent">Setting up</p>
              <h1 className="font-display text-[1.6rem] text-ink">{business?.name}</h1>
            </div>
          </header>

          {/* progress */}
          <ol className="mt-10 flex gap-2">
            {STEPS.map((s, i) => (
              <li key={s.id} className="flex-1">
                <button
                  onClick={() => i < step && setStep(i)}
                  disabled={i > step}
                  className="w-full text-left"
                >
                  <div className={clsx('h-[3px] rounded-full transition-colors duration-500',
                    i < step ? 'bg-accent' : i === step ? 'bg-accent/60' : 'bg-line')} />
                  <span className={clsx('mt-2 hidden text-[0.7rem] uppercase tracking-[0.1em] sm:block',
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
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10"
            >
              <h2 className="font-display text-[2.2rem] font-light tracking-tight text-ink">{current.title}</h2>
              <p className="mt-2 text-[0.95rem] text-muted">{current.blurb}</p>

              <div className="mt-8 space-y-5">
                {step === 0 && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Shop name" required className="sm:col-span-2">
                      <Input value={form.name} onChange={(e) => set('', { name: e.target.value })} placeholder={SHOP_NAME} />
                    </Field>
                    <Field label="Legal business name" hint="As registered">
                      <Input value={form.legalName} onChange={(e) => set('', { legalName: e.target.value })} />
                    </Field>
                    <Field label="Owner name">
                      <Input value={form.ownerName} onChange={(e) => set('', { ownerName: e.target.value })} />
                    </Field>
                    <Field label="Phone" required>
                      <Input value={form.phone} onChange={(e) => set('', { phone: e.target.value })} placeholder="+91" />
                    </Field>
                    <Field label="Email">
                      <Input type="email" value={form.email} onChange={(e) => set('', { email: e.target.value })} />
                    </Field>
                    <Field label="Website">
                      <Input value={form.website} onChange={(e) => set('', { website: e.target.value })} />
                    </Field>
                    <Field label="Tagline" className="sm:col-span-2"
                      hint={can('brand.custom_branding') ? 'Shown across the storefront' : 'Custom branding is not on your plan'}>
                      <Input value={form.tagline} onChange={(e) => set('', { tagline: e.target.value })}
                        disabled={!can('brand.custom_branding')} placeholder="Hand-made since 1974" />
                    </Field>
                  </div>
                )}

                {step === 1 && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Address line 1" className="sm:col-span-2">
                      <Input value={form.address.line1} onChange={(e) => set('address', { line1: e.target.value })} />
                    </Field>
                    <Field label="Address line 2" className="sm:col-span-2">
                      <Input value={form.address.line2} onChange={(e) => set('address', { line2: e.target.value })} />
                    </Field>
                    <Field label="City" required><Input value={form.address.city} onChange={(e) => set('address', { city: e.target.value })} /></Field>
                    <Field label="District"><Input value={form.address.district} onChange={(e) => set('address', { district: e.target.value })} /></Field>
                    <Field label="State" required><Input value={form.address.state} onChange={(e) => set('address', { state: e.target.value })} /></Field>
                    <Field label="PIN code"><Input value={form.address.pincode} onChange={(e) => set('address', { pincode: e.target.value })} /></Field>
                    <Field label="Country"><Input value={form.address.country} onChange={(e) => set('address', { country: e.target.value })} /></Field>
                  </div>
                )}

                {step === 2 && (
                  can('module.gst') ? (
                    <div className="space-y-5">
                      <label className="flex items-center gap-3 rounded-card border border-line p-4">
                        <Switch checked={form.gst.registered} onChange={(v) => set('gst', { registered: v })} />
                        <div>
                          <p className="text-[0.9rem] text-ink">We are registered for GST</p>
                          <p className="text-[0.78rem] text-faint">Turn off to raise invoices without tax</p>
                        </div>
                      </label>

                      {form.gst.registered && (
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="GSTIN" required className="sm:col-span-2">
                            <Input value={form.gst.gstin} maxLength={15}
                              onChange={(e) => set('gst', { gstin: e.target.value.toUpperCase() })}
                              placeholder="33AAGCA1234K1ZP" />
                          </Field>
                          <Field label="Legal name"><Input value={form.gst.legalName} onChange={(e) => set('gst', { legalName: e.target.value })} /></Field>
                          <Field label="Trade name"><Input value={form.gst.tradeName} onChange={(e) => set('gst', { tradeName: e.target.value })} /></Field>
                          <Field label="State"><Input value={form.gst.state} onChange={(e) => set('gst', { state: e.target.value })} /></Field>
                          <Field label="State code" required hint="Decides CGST/SGST vs IGST">
                            <Input value={form.gst.stateCode} maxLength={2} onChange={(e) => set('gst', { stateCode: e.target.value })} placeholder="33" />
                          </Field>
                          <Field label="Default GST rate (%)" hint="Jewellery is normally 3%">
                            <Input type="number" step="0.5" value={form.gst.defaultRate} onChange={(e) => set('gst', { defaultRate: e.target.value })} />
                          </Field>
                        </div>
                      )}
                    </div>
                  ) : (
                    <LockedNotice text="The GST module is not enabled for your account. Invoices will be raised without tax." />
                  )
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-3">
                      <Field label="Invoice prefix" hint={can('billing.custom_invoice_prefix') ? 'e.g. INV, AUR' : 'Not on your plan'}>
                        <Input value={form.billing.invoicePrefix} maxLength={8}
                          onChange={(e) => set('billing', { invoicePrefix: e.target.value.toUpperCase() })}
                          disabled={!can('billing.custom_invoice_prefix')} />
                      </Field>
                      <Field label="Start number">
                        <Input type="number" min={1} value={form.billing.invoiceStartNumber}
                          onChange={(e) => set('billing', { invoiceStartNumber: e.target.value })} />
                      </Field>
                      <Field label="Currency">
                        <Select value={form.billing.currency} onChange={(e) => set('billing', { currency: e.target.value })}>
                          <option value="INR">INR — ₹</option>
                        </Select>
                      </Field>
                    </div>

                    <div>
                      <p className="mb-2 font-ui text-micro uppercase tracking-[0.14em] text-muted">Payment methods</p>
                      <div className="flex flex-wrap gap-2">
                        {['cash', 'upi', 'card', 'bank_transfer', 'cheque'].map((m) => (
                          <button key={m}
                            onClick={() => set('billing', {
                              paymentMethods: form.billing.paymentMethods.includes(m)
                                ? form.billing.paymentMethods.filter((x: string) => x !== m)
                                : [...form.billing.paymentMethods, m],
                            })}
                            className={clsx('rounded-card border px-4 py-2.5 text-[0.82rem] transition-colors',
                              form.billing.paymentMethods.includes(m)
                                ? 'border-accent bg-accent/8 text-accent' : 'border-line text-muted hover:text-ink')}>
                            {titleCase(m)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div>
                      <p className="mb-1 font-ui text-micro uppercase tracking-[0.14em] text-muted">Collections to publish</p>
                      <p className="mb-3 text-[0.8rem] text-faint">
                        Only the collections your plan includes can be published.
                      </p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {(['gold', 'silver', 'diamond'] as const).map((c) => {
                          const allowed = categories.includes(c);
                          const on = form.storefront.categories.includes(c);
                          return (
                            <button
                              key={c}
                              disabled={!allowed}
                              onClick={() => set('storefront', {
                                categories: on
                                  ? form.storefront.categories.filter((x: string) => x !== c)
                                  : [...form.storefront.categories, c],
                              })}
                              className={clsx(
                                'rounded-card border p-4 text-left transition-all duration-400',
                                !allowed && 'cursor-not-allowed opacity-45',
                                on && allowed ? 'border-accent shadow-soft' : 'border-line',
                              )}
                            >
                              <span className="block h-9 w-9 rounded-full" style={{ background: THEMES[c].swatch }} />
                              <p className="mt-3 flex items-center gap-1.5 font-display text-[1.2rem] text-ink">
                                {THEMES[c].label}
                                {!allowed && <Lock size={12} className="text-faint" />}
                                {on && allowed && <Check size={14} className="text-accent" />}
                              </p>
                              <p className="text-[0.74rem] text-faint">{THEMES[c].tagline}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <Field label="Default theme" hint="Which experience the homepage opens in">
                      <Select value={form.storefront.defaultTheme}
                        onChange={(e) => set('storefront', { defaultTheme: e.target.value })}>
                        {themes.map((t) => <option key={t} value={t}>{THEMES[t as 'gold'].label}</option>)}
                      </Select>
                    </Field>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Hero headline" className="sm:col-span-2">
                        <Input value={form.storefront.heroHeadline}
                          onChange={(e) => set('storefront', { heroHeadline: e.target.value })}
                          placeholder="Timeless Gold. Designed for You." />
                      </Field>
                      <Field label="Hero subtext" className="sm:col-span-2">
                        <Input value={form.storefront.heroSubtext}
                          onChange={(e) => set('storefront', { heroSubtext: e.target.value })}
                          placeholder="Discover a collection crafted to celebrate every moment." />
                      </Field>
                    </div>

                    <Field label="About your house" hint="Shown on the About page">
                      <Textarea rows={4} value={form.storefront.aboutText}
                        onChange={(e) => set('storefront', { aboutText: e.target.value })} />
                    </Field>

                    <label className="flex items-center gap-3">
                      <Switch checked={form.storefront.showPrices !== false}
                        onChange={(v) => set('storefront', { showPrices: v })} />
                      <span className="text-[0.88rem] text-ink">Show prices on the public storefront</span>
                    </label>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          <footer className="mt-12 flex items-center justify-between border-t border-line pt-6">
            <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
              Back
            </Button>

            <span className="text-[0.78rem] text-faint">Step {step + 1} of {STEPS.length}</span>

            {step < STEPS.length - 1 ? (
              <Button icon={<ArrowRight size={15} />} onClick={() => setStep((s) => s + 1)} disabled={!canAdvance()}>
                Continue
              </Button>
            ) : (
              <Button icon={<Check size={15} />} onClick={finish} loading={saving}>Finish setup</Button>
            )}
          </footer>
        </div>
      </div>
    </ThemeScope>
  );
}

function LockedNotice({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-card border border-line bg-raised/40 p-5">
      <Lock size={16} className="mt-0.5 shrink-0 text-faint" />
      <p className="text-[0.88rem] leading-relaxed text-muted">{text}</p>
    </div>
  );
}
