/**
 * Storefront shell.
 *
 * Loads the public store profile once and shares it with every child route via
 * outlet context. Navigation is built from the server's `nav` array, which only
 * ever contains collections the developer has granted — a disabled collection
 * has no link, no route content and no API surface.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  Link, NavLink, Outlet, useNavigate, useOutletContext, useParams, useLocation,
} from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Instagram, LogIn, Menu, Phone, RefreshCw, X } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '../lib/api';
import { useAsync, useLockBodyScroll, useScrolled } from '../lib/hooks';
import { THEMES, useTheme, type ThemeName } from '../theme/ThemeProvider';
import { JewelGlyph, EmptyState, Button } from '../components/ui';
import LoadingScreen from '../components/LoadingScreen';
import { copy, platform, store, SHOP_LOADING_NAME } from '@config';

export interface StoreProfile {
  store: {
    slug: string; name: string; tagline: string | null; logoUrl: string | null;
    phone?: string; email?: string; website?: string;
    address?: Record<string, string>;
    gst?: { gstin: string; legalName: string; state: string } | null;
    social: { instagram: string | null; whatsapp: string | null };
  };
  themes: string[];
  categories: string[];
  defaultTheme: string | null;
  hero: { videoUrl: string | null; posterUrl: string | null; headline: string | null; subtext: string | null };
  about: string | null;
  showPrices: boolean;
  nav: string[];
}

export const useStore = () => useOutletContext<{ profile: StoreProfile; slug: string }>();

export default function StoreLayout() {
  const { slug = '' } = useParams();
  const { setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const { data, loading, error, reload } = useAsync<StoreProfile>(
    () => api.get(`/store/${slug}`), [slug],
  );

  /**
   * The active theme is derived from the URL: a collection route themes the
   * whole page, everything else falls back to the store's default.
   */
  const routeTheme = useMemo<ThemeName>(() => {
    const match = location.pathname.match(/\/c\/(gold|silver|diamond)/);
    if (match && data?.themes.includes(match[1])) return match[1] as ThemeName;
    const fallback = data?.defaultTheme ?? data?.themes[0] ?? 'gold';
    return fallback as ThemeName;
  }, [location.pathname, data]);

  useEffect(() => { setTheme(routeTheme); }, [routeTheme, setTheme]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [location.pathname]);

  if (loading) return <LoadingScreen label={SHOP_LOADING_NAME} />;

  if (error || !data) {
    /**
     * Two very different failures used to share one message and one dead-end
     * button. A missing store really is closed; an unreachable API is our
     * problem, not the boutique's — and telling someone to go "back to the
     * platform" when they are *already* on the platform's flagship store just
     * reloads the same wall. So: name the failure, and always offer a retry.
     */
    const status = error instanceof ApiError ? error.status : 0;
    const missing = status === 404 || status === 403;
    const isOfficialStore = slug === store.slug;

    return (
      <div className="grid min-h-screen place-items-center bg-canvas px-6">
        <EmptyState
          title={missing ? copy.empty.storeClosed.title : 'We can’t reach the boutique'}
          body={missing
            ? copy.empty.storeClosed.body
            : `${platform.name} is not responding right now, so this storefront could not be loaded. `
              + 'Nothing is wrong with the store itself — please try again in a moment.'}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button onClick={() => void reload()} icon={<RefreshCw size={15} />}>Try again</Button>
              {/* Only offer the flagship when it isn't the page that just failed. */}
              {!isOfficialStore && (
                <Button variant="secondary" onClick={() => navigate(`/store/${store.slug}`)}>
                  {`Visit ${store.name}`}
                </Button>
              )}
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="grain min-h-screen bg-canvas">
      <StoreNav profile={data} slug={slug} />
      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet context={{ profile: data, slug }} />
          </motion.div>
        </AnimatePresence>
      </main>
      <StoreFooter profile={data} slug={slug} />
    </div>
  );
}

/* --------------------------------------------------------------- navigation */

function StoreNav({ profile, slug }: { profile: StoreProfile; slug: string }) {
  const scrolled = useScrolled(60);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useLockBodyScroll(open);
  useEffect(() => { setOpen(false); }, [location.pathname]);

  const links = [
    { to: `/store/${slug}`, label: 'Home', end: true },
    ...profile.categories.map((c) => ({
      to: `/store/${slug}/c/${c}`, label: THEMES[c as keyof typeof THEMES]?.label ?? c, end: false,
    })),
    { to: `/store/${slug}/collections`, label: 'Collections', end: false },
    { to: `/store/${slug}/about`, label: 'About', end: false },
    { to: `/store/${slug}/contact`, label: 'Contact', end: false },
  ];

  return (
    <>
      <header
        className={clsx(
          'fixed inset-x-0 top-0 z-50 transition-all duration-700 ease-luxe',
          scrolled
            ? 'glass border-b border-line/60 py-3'
            : 'border-b border-transparent bg-transparent py-6',
        )}
      >
        <div className="shell flex items-center justify-between gap-6">
          <Link to={`/store/${slug}`} className="group flex items-center gap-3">
            {profile.store.logoUrl ? (
              <img src={profile.store.logoUrl} alt="" className="h-9 w-9 object-contain" />
            ) : (
              <JewelGlyph size={28} className={clsx('transition-opacity', scrolled ? 'opacity-100' : 'opacity-90')} />
            )}
            <span className={clsx(
              'font-display text-[1.35rem] font-light uppercase tracking-[0.3em] transition-colors duration-500',
              scrolled ? 'text-ink' : 'text-white',
            )}>
              {profile.store.name.split(' ')[0]}
            </span>
          </Link>

          <nav className="hidden items-center gap-9 lg:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => clsx(
                  'relative font-ui text-[0.74rem] uppercase tracking-[0.2em] transition-colors duration-400',
                  scrolled ? 'text-muted hover:text-ink' : 'text-white/75 hover:text-white',
                  isActive && (scrolled ? 'text-ink' : 'text-white'),
                )}
              >
                {({ isActive }) => (
                  <>
                    {l.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        className={clsx('absolute -bottom-1.5 left-0 h-px w-full', scrolled ? 'bg-accent' : 'bg-white')}
                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {profile.store.phone && (
              <a
                href={`tel:${profile.store.phone.replace(/\s/g, '')}`}
                className={clsx(
                  'hidden items-center gap-2 font-ui text-[0.74rem] tracking-[0.1em] transition-colors xl:flex',
                  scrolled ? 'text-muted hover:text-accent' : 'text-white/75 hover:text-white',
                )}
              >
                <Phone size={14} /> {profile.store.phone}
              </a>
            )}

            {/* Staff entrance — owners and staff reach their console from here. */}
            <Link
              to="/login"
              className={clsx(
                'hidden items-center gap-2 rounded-pill border px-4 py-2 font-ui text-[0.7rem]',
                'uppercase tracking-[0.16em] transition-all duration-500 ease-luxe md:inline-flex',
                scrolled
                  ? 'border-ink/25 text-ink hover:border-accent hover:bg-accent hover:text-accent-ink'
                  : 'border-white/45 text-white backdrop-blur-sm hover:border-white hover:bg-white/15',
              )}
            >
              <LogIn size={13} />
              Sign In
            </Link>

            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className={clsx('p-1.5 lg:hidden', scrolled ? 'text-ink' : 'text-white')}
            >
              <Menu size={22} strokeWidth={1.4} />
            </button>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------- mobile nav */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[60] bg-canvas lg:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="shell flex h-full flex-col py-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-xl uppercase tracking-[0.3em] text-ink">
                  {profile.store.name.split(' ')[0]}
                </span>
                <button onClick={() => setOpen(false)} aria-label="Close menu" className="p-1.5 text-ink">
                  <X size={24} strokeWidth={1.4} />
                </button>
              </div>

              <nav className="mt-16 flex flex-col gap-1">
                {links.map((l, i) => (
                  <motion.div
                    key={l.to}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.06 * i, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <NavLink
                      to={l.to}
                      end={l.end}
                      className={({ isActive }) => clsx(
                        'block border-b border-line py-5 font-display text-[2rem] font-light tracking-tight',
                        isActive ? 'text-accent' : 'text-ink',
                      )}
                    >
                      {l.label}
                    </NavLink>
                  </motion.div>
                ))}
              </nav>

              <div className="mt-auto pt-8">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-pill border border-ink/25 px-5 py-2.5 font-ui text-[0.72rem] uppercase tracking-[0.16em] text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  <LogIn size={13} /> Sign In
                </Link>
                <div className="mt-5 text-[0.8rem] text-muted">
                  {profile.store.phone && <p>{profile.store.phone}</p>}
                  {profile.store.email && <p className="mt-1">{profile.store.email}</p>}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------------- footer */

function StoreFooter({ profile, slug }: { profile: StoreProfile; slug: string }) {
  const { store, categories } = profile;
  const addr = store.address ?? {};

  return (
    <footer className="mt-32 border-t border-line bg-raised/40">
      <div className="shell grid gap-12 py-20 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <JewelGlyph size={26} />
            <span className="font-display text-[1.3rem] uppercase tracking-[0.3em] text-ink">
              {store.name.split(' ')[0]}
            </span>
          </div>
          {store.tagline && (
            <p className="mt-4 max-w-[28ch] text-[0.88rem] leading-relaxed text-muted">{store.tagline}</p>
          )}
          {store.social.instagram && (
            <a
              href={`https://instagram.com/${store.social.instagram}`}
              target="_blank" rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 font-ui text-[0.76rem] uppercase tracking-[0.16em] text-muted transition-colors hover:text-accent"
            >
              <Instagram size={15} /> @{store.social.instagram}
            </a>
          )}
        </div>

        <FooterColumn title="Collections">
          {categories.map((c) => (
            <FooterLink key={c} to={`/store/${slug}/c/${c}`}>
              {THEMES[c as keyof typeof THEMES]?.label ?? c}
            </FooterLink>
          ))}
          <FooterLink to={`/store/${slug}/collections`}>All Collections</FooterLink>
        </FooterColumn>

        <FooterColumn title="The House">
          {copy.footer.columns.house.map((l) => (
            <FooterLink key={l.label} to={l.absolute ? l.to : `/store/${slug}/${l.to}`}>
              {l.label}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Visit">
          <address className="not-italic text-[0.86rem] leading-relaxed text-muted">
            {[addr.line1, addr.line2].filter(Boolean).join(', ')}
            {addr.city && <><br />{addr.city}{addr.state ? `, ${addr.state}` : ''}</>}
            {addr.pincode && <> — {addr.pincode}</>}
          </address>
          {store.phone && <p className="mt-3 text-[0.86rem] text-muted">{store.phone}</p>}
          {store.email && <p className="text-[0.86rem] text-muted">{store.email}</p>}
        </FooterColumn>
      </div>

      <div className="border-t border-line">
        <div className="shell flex flex-col gap-3 py-6 text-[0.74rem] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {store.gst?.legalName || store.name}. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {store.gst?.gstin && <span>GSTIN {store.gst.gstin}</span>}
            {copy.footer.legal.map((l) => <span key={l}>{l}</span>)}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="font-ui text-micro uppercase tracking-[0.2em] text-accent">{title}</h4>
      <div className="mt-5 flex flex-col gap-2.5">{children}</div>
    </div>
  );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="w-fit font-ui text-[0.86rem] text-muted transition-colors duration-400 hover:text-accent"
    >
      {children}
    </Link>
  );
}
