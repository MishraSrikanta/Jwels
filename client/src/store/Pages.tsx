/** Collections index, About and Contact — the quieter storefront pages. */
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { number } from '../lib/format';
import { Reveal, RevealGroup, RevealItem, RevealWords, Parallax } from '../components/Reveal';
import { Button, EmptyState, Field, Input, Textarea, useToast } from '../components/ui';
import { useStore } from './StoreLayout';
import ProductCard, { ProductCardSkeleton, type StoreProduct } from './components/ProductCard';
import { SectionHead } from './Home';
import { THEMES } from '../theme/ThemeProvider';
import { copy, images } from '@config';

/* ------------------------------------------------------------- Collections */

const COLLECTION_IMAGES: Record<string, string> = images.collectionCard;

export function Collections() {
  const { profile, slug } = useStore();
  const { data, loading } = useAsync<{ products: StoreProduct[]; pagination: { total: number } }>(
    () => api.get(`/store/${slug}/products`, { perPage: 12, sort: 'featured' }), [slug],
  );

  return (
    <div className="pt-36 sm:pt-44">
      <div className="shell">
        <Reveal>
          <p className="script-accent">{copy.collectionsPage.eyebrow}</p>
          <h1 className="display mt-5 max-w-[16ch] text-display-md text-ink">
            <RevealWords text={copy.collectionsPage.title} />
          </h1>
          <p className="mt-6 max-w-[52ch] text-[1.05rem] leading-relaxed text-muted">
            {copy.collectionsPage.body}
          </p>
        </Reveal>

        <RevealGroup className="mt-16 grid gap-6 md:grid-cols-3">
          {profile.categories.map((category) => {
            const meta = THEMES[category as keyof typeof THEMES];
            return (
              <RevealItem key={category}>
                <Link to={`/store/${slug}/c/${category}`} className="group block">
                  <div className="zoom-frame aspect-[3/4] rounded-card">
                    <img src={COLLECTION_IMAGES[category]} alt={meta?.label} loading="lazy"
                      className="h-full w-full object-cover" />
                    <div className="absolute inset-0 z-[2] bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 z-[2] p-7">
                      <p className="font-ui text-micro uppercase tracking-[0.2em] text-white/70">
                        {meta?.tagline}
                      </p>
                      <h2 className="mt-2 font-display text-[2rem] font-light text-white">{meta?.label}</h2>
                    </div>
                  </div>
                </Link>
              </RevealItem>
            );
          })}
        </RevealGroup>

        <div className="pt-28">
          <SectionHead eyebrow={copy.collectionsPage.listEyebrow} title={copy.collectionsPage.listTitle} />
          <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-14 sm:gap-x-8 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : data?.products.map((p, i) => <ProductCard key={p.id} product={p} slug={slug} index={i} />)}
          </div>
          {!loading && !data?.products.length && (
            <EmptyState
              title={copy.empty.collection.title}
              body={copy.empty.collection.body}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- About */

export function About() {
  const { profile } = useStore();
  const { store } = profile;

  return (
    <div className="pt-36 sm:pt-44">
      <div className="shell-narrow">
        <Reveal>
          <p className="script-accent">{copy.about.eyebrow}</p>
          <h1 className="display mt-5 text-display-md text-ink">
            <RevealWords text={copy.about.title} />
          </h1>
        </Reveal>
      </div>

      <Parallax strength={70} className="mt-16 overflow-hidden">
        <img
          src={images.aboutBench}
          alt="At the bench"
          className="h-[52vh] min-h-[320px] w-full object-cover"
          loading="lazy"
        />
      </Parallax>

      <div className="shell-narrow pt-20">
        <Reveal>
          <div className="space-y-6 text-[1.05rem] leading-[1.9] text-muted">
            <p className="text-[1.25rem] leading-[1.7] text-ink">
              {profile.about
                ?? copy.about.lead}
            </p>
            {copy.about.paragraphs.map((para) => <p key={para.slice(0, 24)}>{para}</p>)}
          </div>
        </Reveal>

        <RevealGroup className="mt-16 grid gap-10 border-t border-line pt-12 sm:grid-cols-3">
          {copy.about.stats.map((s) => (
            <RevealItem key={s.label}>
              <p className="num font-display text-[3rem] font-light leading-none text-accent">{s.value}</p>
              <p className="mt-2 font-ui text-micro uppercase tracking-[0.16em] text-muted">{s.label}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Contact */

export function Contact() {
  const { profile, slug } = useStore();
  const { store } = profile;
  const [params] = useSearchParams();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '', phone: '', email: '',
    message: params.get('piece') ? `I'd like to know more about ${params.get('piece')}.` : '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const addr = store.address ?? {};

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.push('Please share a name and a phone number.', 'error');
      return;
    }
    setSending(true);
    try {
      await api.post(`/store/${slug}/enquiries`, form);
      setSent(true);
      toast.push('Thank you — our atelier will be in touch shortly.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-36 sm:pt-44">
      <div className="shell grid gap-16 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
        <div>
          <Reveal>
            <p className="script-accent">{copy.contact.eyebrow}</p>
            <h1 className="display mt-5 text-display-sm text-ink">
              <RevealWords text={copy.contact.title} />
            </h1>
            <p className="mt-6 max-w-[44ch] text-[1rem] leading-relaxed text-muted">
              {copy.contact.body}
            </p>
          </Reveal>

          <div className="mt-12 space-y-7">
            {[
              {
                icon: MapPin, label: 'The showroom',
                lines: [
                  [addr.line1, addr.line2].filter(Boolean).join(', '),
                  [addr.city, addr.state, addr.pincode].filter(Boolean).join(', '),
                ].filter(Boolean),
              },
              store.phone && { icon: Phone, label: 'Telephone', lines: [store.phone] },
              store.email && { icon: Mail, label: 'Email', lines: [store.email] },
              { icon: Clock, label: 'Hours', lines: copy.contact.hours },
            ].filter(Boolean).map((item: any) => (
              <div key={item.label} className="flex gap-4">
                <item.icon size={18} strokeWidth={1.2} className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="font-ui text-micro uppercase tracking-[0.16em] text-faint">{item.label}</p>
                  {item.lines.map((line: string) => (
                    <p key={line} className="mt-1 text-[0.95rem] leading-relaxed text-ink">{line}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <Reveal delay={0.15}>
          <div className="glass rounded-card p-8 sm:p-10">
            {sent ? (
              <EmptyState
                title={copy.contact.successTitle}
                body={copy.contact.successBody}
                action={<Button variant="outline" onClick={() => { setSent(false); setForm({ name: '', phone: '', email: '', message: '' }); }}>Send another</Button>}
              />
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <h2 className="font-display text-[1.8rem] font-light tracking-tight text-ink">
                  {copy.contact.formTitle}
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Your name" required>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Full name"
                      maxLength={120}
                      required
                    />
                  </Field>
                  <Field label="Phone" required>
                    <Input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91"
                      maxLength={24}
                      required
                    />
                  </Field>
                </div>

                <Field label="Email">
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </Field>

                <Field label="What are you looking for?">
                  <Textarea
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder={copy.contact.placeholder}
                    maxLength={2000}
                  />
                </Field>

                <Button type="submit" size="lg" loading={sending} icon={<Send size={15} />} className="w-full">
                  Send enquiry
                </Button>

                <p className="text-center text-[0.75rem] text-faint">
                  {copy.contact.privacyNote}
                </p>
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
