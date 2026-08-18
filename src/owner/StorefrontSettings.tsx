/** Storefront configuration: hero media, published collections, copy. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Film, Lock, Upload } from 'lucide-react';
import clsx from 'clsx';
import { api, uploadFiles, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { THEMES } from '../theme/ThemeProvider';
import { Button, Field, Input, Switch, Textarea, useToast } from '../components/ui';
import { PageBody, PageHeader } from './OwnerLayout';
import { Panel } from './Dashboard';
import { SHOP_INSTAGRAM } from '@config';

export default function StorefrontSettings() {
  const { business, refresh, can, categories, themes } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'video' | 'poster' | null>(null);

  const canVideo = can('brand.custom_hero_video');

  const [form, setForm] = useState<any>(() => {
    const stored = business?.settings?.storefront ?? {};
    // Visible = everything granted, minus what the owner has deliberately hidden.
    const hidden: string[] = Array.isArray(stored.hiddenCategories) ? stored.hiddenCategories : [];
    return {
      defaultTheme: themes[0] ?? 'gold', showPrices: true,
      heroVideoUrl: '', heroPosterUrl: '', heroHeadline: '', heroSubtext: '',
      aboutText: '', instagram: '', whatsapp: '',
      ...stored,
      categories: categories.filter((c) => !hidden.includes(c)),
    };
  });
  const set = (p: any) => setForm((f: any) => ({ ...f, ...p }));

  const upload = async (files: FileList | null, kind: 'video' | 'poster') => {
    if (!files?.length) return;
    setUploading(kind);
    try {
      const res = await uploadFiles([files[0]]);
      const file = res.files[0];
      set(kind === 'video' ? { heroVideoUrl: file.url } : { heroPosterUrl: file.url });
      toast.push(`${kind === 'video' ? 'Video' : 'Poster'} uploaded — remember to save.`, 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setUploading(null);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/business/settings/storefront', form);
      await refresh();
      toast.push('Storefront updated.', 'success');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Storefront"
        subtitle="What the public sees at /store/{slug}"
        actions={
          <>
            <Link to={`/store/${business?.slug}`} target="_blank">
              <Button variant="secondary" icon={<ExternalLink size={15} />}>Preview</Button>
            </Link>
            <Button onClick={save} loading={saving}>Save changes</Button>
          </>
        }
      />

      <PageBody className="space-y-4">
        <Panel title="Published collections" subtitle="Only collections your plan includes can be shown">
          <div className="grid gap-3 sm:grid-cols-3">
            {(['gold', 'silver', 'diamond'] as const).map((c) => {
              const allowed = categories.includes(c);
              const on = form.categories.includes(c);
              return (
                <button
                  key={c}
                  disabled={!allowed}
                  onClick={() => set({
                    categories: on ? form.categories.filter((x: string) => x !== c) : [...form.categories, c],
                  })}
                  className={clsx('rounded-card border p-5 text-left transition-all duration-400',
                    !allowed && 'cursor-not-allowed opacity-45',
                    on && allowed ? 'border-accent shadow-soft' : 'border-line hover:border-accent/50')}
                >
                  <span className="block h-10 w-10 rounded-full" style={{ background: THEMES[c].swatch }} />
                  <p className="mt-3 flex items-center gap-2 font-display text-[1.3rem] text-ink">
                    {THEMES[c].label}
                    {!allowed && <Lock size={13} className="text-faint" />}
                    {on && allowed && <Check size={15} className="text-accent" />}
                  </p>
                  <p className="text-[0.76rem] text-faint">{THEMES[c].tagline}</p>
                  {!allowed && <p className="mt-2 text-[0.72rem] text-muted">Not in your plan</p>}
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Default theme" hint="Which experience the homepage opens in">
              <select
                value={form.defaultTheme}
                onChange={(e) => set({ defaultTheme: e.target.value })}
                className="h-11 w-full rounded-card border border-line bg-surface px-3.5 text-[0.9rem]"
              >
                {themes.map((t) => <option key={t} value={t}>{THEMES[t as 'gold'].label}</option>)}
              </select>
            </Field>

            <label className="flex items-end gap-3 pb-2.5">
              <Switch checked={form.showPrices !== false} onChange={(v) => set({ showPrices: v })} />
              <span className="text-[0.88rem] text-ink">Show prices publicly</span>
            </label>
          </div>
        </Panel>

        <Panel title="Hero" subtitle="The cinematic block at the top of the homepage">
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Headline">
                <Input value={form.heroHeadline} onChange={(e) => set({ heroHeadline: e.target.value })}
                  placeholder="Timeless Gold. Designed for You." />
              </Field>
              <Field label="Supporting line">
                <Input value={form.heroSubtext} onChange={(e) => set({ heroSubtext: e.target.value })}
                  placeholder="Discover a collection crafted to celebrate every moment." />
              </Field>
            </div>

            <div className={clsx('rounded-card border p-5', canVideo ? 'border-line' : 'border-line bg-raised/40')}>
              {!canVideo && (
                <p className="mb-4 flex items-center gap-2 text-[0.8rem] text-muted">
                  <Lock size={13} /> Custom hero video is not part of your plan — a curated still is used instead.
                </p>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="mb-2 font-ui text-micro uppercase tracking-[0.14em] text-muted">Background video</p>
                  {form.heroVideoUrl ? (
                    <div className="relative overflow-hidden rounded-card border border-line">
                      <video src={form.heroVideoUrl} className="aspect-video w-full object-cover" muted loop autoPlay playsInline />
                      <button onClick={() => set({ heroVideoUrl: '' })}
                        className="absolute right-2 top-2 rounded bg-ink/70 px-2 py-1 text-[0.68rem] text-canvas">
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className={clsx('flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line transition-colors hover:border-accent',
                      !canVideo && 'pointer-events-none opacity-50')}>
                      <Film size={20} className="text-accent" />
                      <span className="text-[0.82rem] text-ink">{uploading === 'video' ? 'Uploading…' : 'Upload MP4 or WebM'}</span>
                      <span className="text-[0.72rem] text-faint">Muted, looping, up to 25 MB</span>
                      <input type="file" accept="video/mp4,video/webm" className="hidden"
                        onChange={(e) => upload(e.target.files, 'video')} disabled={!canVideo} />
                    </label>
                  )}
                </div>

                <div>
                  <p className="mb-2 font-ui text-micro uppercase tracking-[0.14em] text-muted">Fallback poster</p>
                  {form.heroPosterUrl ? (
                    <div className="relative overflow-hidden rounded-card border border-line">
                      <img src={form.heroPosterUrl} alt="" className="aspect-video w-full object-cover" />
                      <button onClick={() => set({ heroPosterUrl: '' })}
                        className="absolute right-2 top-2 rounded bg-ink/70 px-2 py-1 text-[0.68rem] text-canvas">
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className={clsx('flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line transition-colors hover:border-accent',
                      !canVideo && 'pointer-events-none opacity-50')}>
                      <Upload size={20} className="text-accent" />
                      <span className="text-[0.82rem] text-ink">{uploading === 'poster' ? 'Uploading…' : 'Upload a still'}</span>
                      <span className="text-[0.72rem] text-faint">Shown on mobile and while the video loads</span>
                      <input type="file" accept="image/*" className="hidden"
                        onChange={(e) => upload(e.target.files, 'poster')} disabled={!canVideo} />
                    </label>
                  )}
                </div>
              </div>

              <p className="mt-4 text-[0.76rem] leading-relaxed text-faint">
                The video autoplays muted and loops. On touch devices, slow connections and when the visitor prefers
                reduced motion, only the poster is loaded — so the page stays fast without losing the impression.
              </p>
            </div>
          </div>
        </Panel>

        <Panel title="Story & contact">
          <div className="max-w-2xl space-y-5">
            <Field label="About your house" hint="Shown on the About page">
              <Textarea rows={6} value={form.aboutText} onChange={(e) => set({ aboutText: e.target.value })} maxLength={4000} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Instagram handle"><Input value={form.instagram} onChange={(e) => set({ instagram: e.target.value })} placeholder={SHOP_INSTAGRAM} /></Field>
              <Field label="WhatsApp number"><Input value={form.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} placeholder="+919840021188" /></Field>
            </div>
          </div>
        </Panel>
      </PageBody>
    </>
  );
}
