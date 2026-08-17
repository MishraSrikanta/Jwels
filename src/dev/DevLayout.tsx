/** Developer super-admin shell — a deliberately different, darker register. */
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2, CreditCard, LayoutDashboard, LogOut, Palette,
  ScrollText, Settings2, ShieldCheck, Sliders,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/format';
import { ThemeScope } from '../theme/ThemeProvider';
import LoadingScreen from '../components/LoadingScreen';
import { platform } from '@config';

const NAV = [
  { to: '/dev', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/dev/businesses', label: 'Businesses', icon: Building2 },
  { to: '/dev/settings', label: 'Client settings', icon: Settings2 },
  { to: '/dev/plans', label: 'Plans', icon: CreditCard },
  { to: '/dev/features', label: 'Features', icon: Sliders },
  { to: '/dev/themes', label: 'Themes', icon: Palette },
  { to: '/dev/subscriptions', label: 'Subscriptions', icon: ShieldCheck },
  { to: '/dev/audit', label: 'Audit log', icon: ScrollText },
];

export default function DevLayout() {
  const { user, loading, signOut } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen label="PLATFORM" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'developer') return <Navigate to="/app" replace />;

  return (
    <ThemeScope theme="platform">
      <div className="min-h-screen bg-canvas text-ink">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] flex-col border-r border-line bg-surface lg:flex">
          <div className="border-b border-line px-5 py-5">
            <p className="font-display text-[1.15rem] font-medium uppercase tracking-[0.22em] text-accent">
              {platform.name}
            </p>
            <p className="mt-0.5 text-[0.68rem] uppercase tracking-[0.18em] text-faint">Platform Console</p>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => clsx(
                  'relative flex items-center gap-3 rounded-card px-3 py-2.5 text-[0.85rem] transition-colors duration-300',
                  isActive ? 'bg-raised text-ink' : 'text-muted hover:bg-raised/60 hover:text-ink',
                )}
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span layoutId="dev-nav" className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-accent"
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} />
                    )}
                    <Icon size={17} strokeWidth={1.5} />
                    {label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-line px-4 py-4">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-accent/15 font-ui text-[0.7rem] font-semibold text-accent">
                {initials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.8rem] text-ink">{user.name}</p>
                <p className="truncate text-[0.68rem] text-faint">Super admin</p>
              </div>
              <button onClick={signOut} aria-label="Sign out"
                className="p-1.5 text-faint transition-colors hover:text-critical">
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </aside>

        {/* mobile top bar */}
        <header className="sticky top-0 z-40 border-b border-line bg-surface lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="font-display text-[1rem] uppercase tracking-[0.22em] text-accent">{platform.name}</span>
            <button onClick={signOut} className="text-faint"><LogOut size={17} /></button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) => clsx(
                  'whitespace-nowrap rounded-pill px-3 py-1.5 text-[0.76rem] transition-colors',
                  isActive ? 'bg-accent/15 text-accent' : 'text-muted',
                )}>
                {label}
              </NavLink>
            ))}
          </nav>
        </header>

        <div className="lg:pl-[236px]">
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

export function DevHeader({
  title, subtitle, actions,
}: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-surface px-5 py-6 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[1.9rem] font-medium tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-[0.86rem] text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function DevBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={clsx('px-5 py-6 sm:px-8', className)}>{children}</div>;
}
