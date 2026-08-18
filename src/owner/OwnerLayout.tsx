/**
 * Owner console shell.
 *
 * The sidebar is generated from entitlements: a module the developer has not
 * granted produces no nav item *and* no route. Direct URL access still lands on
 * the locked state, and the API refuses independently.
 */
import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3, Boxes, ExternalLink, FileText, Gem, LayoutDashboard, LogOut, Menu,
  Package, Percent, Receipt, Settings, ShoppingBag, Users, X,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../lib/auth';
import { useLockBodyScroll } from '../lib/hooks';
import { initials } from '../lib/format';
import { ThemeScope } from '../theme/ThemeProvider';
import { Badge, JewelGlyph } from '../components/ui';
import LoadingScreen from '../components/LoadingScreen';
import { SHOP_LOADING_NAME } from '@config';

interface NavEntry {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  feature?: string;
  end?: boolean;
  ownerOnly?: boolean;
}

const NAV: NavEntry[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/products', label: 'Products', icon: Package },
  { to: '/app/inventory', label: 'Inventory', icon: Boxes, feature: 'module.inventory' },
  { to: '/app/pos', label: 'Point of Sale', icon: ShoppingBag, feature: 'module.billing' },
  { to: '/app/customers', label: 'Customers', icon: Users, feature: 'module.customers' },
  { to: '/app/invoices', label: 'Invoices', icon: Receipt, feature: 'module.billing' },
  { to: '/app/gst', label: 'GST', icon: Percent, feature: 'module.gst' },
  { to: '/app/reports', label: 'Reports', icon: BarChart3, feature: 'module.reports_basic' },
  { to: '/app/storefront', label: 'Storefront', icon: Gem, feature: 'module.storefront', ownerOnly: true },
  { to: '/app/settings', label: 'Settings', icon: Settings, ownerOnly: true },
];

export default function OwnerLayout() {
  const { user, business, loading, can, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useLockBodyScroll(mobileOpen);

  if (loading) return <LoadingScreen label={SHOP_LOADING_NAME} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role === 'developer') return <Navigate to="/dev" replace />;
  if (!business) return <Navigate to="/login" replace />;

  // A platform-issued temporary password must be replaced before anything else.
  if (user.mustChangePassword) return <Navigate to="/app/activate" replace />;

  // First run: everything is gated behind finishing the business profile.
  if (!business.onboardingComplete && location.pathname !== '/app/setup') {
    return <Navigate to="/app/setup" replace />;
  }

  const items = NAV.filter((n) => (!n.feature || can(n.feature)) && (!n.ownerOnly || user.role === 'owner'));

  return (
    <ThemeScope theme="console">
      <div className="min-h-screen bg-canvas">
        {/* ------------------------------------------------------- desktop rail */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-line bg-surface lg:flex">
          <BrandBlock business={business} />

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            {items.map((item) => <NavItem key={item.to} item={item} />)}
          </nav>

          <PlanFooter business={business} onSignOut={signOut} user={user} />
        </aside>

        {/* --------------------------------------------------------- mobile bar */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-surface px-4 py-3 lg:hidden">
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="p-1.5 text-ink">
            <Menu size={22} strokeWidth={1.4} />
          </button>
          <span className="font-display text-[1.05rem] uppercase tracking-[0.24em] text-ink">
            {business.name.split(' ')[0]}
          </span>
          <Link to={`/store/${business.slug}`} className="p-1.5 text-muted" aria-label="View storefront">
            <ExternalLink size={18} />
          </Link>
        </header>

        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                className="fixed inset-0 z-50 bg-ink/40 lg:hidden"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
              />
              <motion.aside
                className="fixed inset-y-0 left-0 z-[60] flex w-[280px] flex-col bg-surface lg:hidden"
                initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                  <span className="font-display text-[1.05rem] uppercase tracking-[0.24em]">
                    {business.name.split(' ')[0]}
                  </span>
                  <button onClick={() => setMobileOpen(false)} aria-label="Close" className="p-1 text-muted">
                    <X size={20} />
                  </button>
                </div>
                <nav className="flex-1 overflow-y-auto px-3 py-4" onClick={() => setMobileOpen(false)}>
                  {items.map((item) => <NavItem key={item.to} item={item} />)}
                </nav>
                <PlanFooter business={business} onSignOut={signOut} user={user} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* ------------------------------------------------------------ content */}
        <div className="lg:pl-[248px]">
          <AnimatePresence mode="wait">
            <motion.main
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="min-h-screen"
            >
              <Outlet />
            </motion.main>
          </AnimatePresence>
        </div>
      </div>
    </ThemeScope>
  );
}

function BrandBlock({ business }: { business: any }) {
  return (
    <div className="border-b border-line px-5 py-5">
      <Link to="/app" className="flex items-center gap-3">
        {business.logoUrl ? (
          <img src={business.logoUrl} alt="" className="h-9 w-9 rounded object-contain" />
        ) : (
          <JewelGlyph size={30} />
        )}
        <div className="min-w-0">
          <p className="truncate font-display text-[1.05rem] font-normal leading-tight text-ink">
            {business.name}
          </p>
          <p className="truncate text-[0.7rem] text-faint">{business.entitlements.plan?.name ?? 'No plan'}</p>
        </div>
      </Link>

      <Link
        to={`/store/${business.slug}`}
        className="mt-4 flex items-center justify-between rounded-card border border-line px-3 py-2 text-[0.72rem] text-muted transition-colors hover:border-accent hover:text-accent"
      >
        View storefront
        <ExternalLink size={12} />
      </Link>
    </div>
  );
}

function NavItem({ item }: { item: NavEntry }) {
  const { icon: Icon } = item;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) => clsx(
        'relative flex items-center gap-3 rounded-card px-3 py-2.5 text-[0.85rem] transition-colors duration-300',
        isActive ? 'bg-raised text-ink' : 'text-muted hover:bg-raised/60 hover:text-ink',
      )}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="owner-nav-active"
              className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-accent"
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          )}
          <Icon size={17} strokeWidth={1.5} />
          {item.label}
        </>
      )}
    </NavLink>
  );
}

function PlanFooter({ business, user, onSignOut }: { business: any; user: any; onSignOut: () => void }) {
  const status = business.entitlements.status;
  return (
    <div className="border-t border-line px-4 py-4">
      {status === 'trial' && (
        <Badge tone="warning" className="mb-3 w-full justify-center">Trial</Badge>
      )}
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/12 font-ui text-[0.7rem] font-semibold text-accent">
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.8rem] text-ink">{user.name}</p>
          <p className="truncate text-[0.68rem] capitalize text-faint">{user.role}</p>
        </div>
        <button
          onClick={onSignOut}
          aria-label="Sign out"
          className="p-1.5 text-faint transition-colors hover:text-critical"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------ shared page scaffold */

export function PageHeader({
  title, subtitle, actions, meta,
}: { title: string; subtitle?: string; actions?: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-surface px-5 py-6 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[2rem] font-normal leading-tight tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-[0.88rem] text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {meta && <div className="mt-5">{meta}</div>}
    </header>
  );
}

export function PageBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={clsx('px-5 py-6 sm:px-8', className)}>{children}</div>;
}
