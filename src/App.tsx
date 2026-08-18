/**
 * Route map.
 *
 *   /store/:slug/*  public storefront (theme switches per collection)
 *   /login          shared sign-in
 *   /app/*          owner console — module routes are entitlement-gated
 *   /dev/*          platform super-admin
 *
 * The heavy owner and developer bundles are lazily imported so a customer
 * visiting the storefront never downloads the back office.
 */
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { ThemeProvider } from './theme/ThemeProvider';
import { ToastProvider, FeatureLocked } from './components/ui';
import LoadingScreen from './components/LoadingScreen';
import DemoBadge from './components/DemoBadge';
import { store, SHOP_LOADING_NAME } from '@config';

import StoreLayout from './store/StoreLayout';
import Home from './store/Home';
import Collection from './store/Collection';
import ProductDetail from './store/ProductDetail';
import { About, Collections, Contact } from './store/Pages';
import Login from './pages/Login';

const OwnerLayout = lazy(() => import('./owner/OwnerLayout'));
const Dashboard = lazy(() => import('./owner/Dashboard'));
const Products = lazy(() => import('./owner/Products'));
const Inventory = lazy(() => import('./owner/Inventory'));
const POS = lazy(() => import('./owner/POS'));
const Customers = lazy(() => import('./owner/Customers'));
const Settings = lazy(() => import('./owner/Settings'));
const SetupWizard = lazy(() => import('./owner/SetupWizard'));
const Activate = lazy(() => import('./pages/Activate'));
const StorefrontSettings = lazy(() => import('./owner/StorefrontSettings'));

const DevLayout = lazy(() => import('./dev/DevLayout'));

/**
 * Wraps a console route in its entitlement check. The server enforces the same
 * rule; this only decides what to render.
 */
function Gated({ feature, name, children }: { feature: string; name: string; children: React.ReactNode }) {
  const { can } = useAuth();
  return can(feature) ? <>{children}</> : <FeatureLocked feature={name} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider initial="gold">
        <ToastProvider>
          <AuthProvider>
            <DemoBadge />
            <Suspense fallback={<LoadingScreen label={SHOP_LOADING_NAME} />}>
              <Routes>
                {/* The demo lands on the flagship storefront named in the config. */}
                <Route path="/" element={<Navigate to={`/store/${store.slug}`} replace />} />

                <Route path="/store/:slug" element={<StoreLayout />}>
                  <Route index element={<Home />} />
                  <Route path="c/:category" element={<Collection />} />
                  <Route path="product/:productId" element={<ProductDetail />} />
                  <Route path="collections" element={<Collections />} />
                  <Route path="about" element={<About />} />
                  <Route path="contact" element={<Contact />} />
                </Route>

                <Route path="/login" element={<Login />} />

                {/* Both sit outside OwnerLayout — they are full-bleed and self-guarding. */}
                <Route path="/app/activate" element={<Activate />} />
                <Route path="/app/setup" element={<SetupWizardRoute />} />
                <Route path="/app" element={<OwnerLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="products" element={<Products />} />
                  <Route path="inventory" element={
                    <Gated feature="module.inventory" name="Inventory"><Inventory /></Gated>
                  } />
                  <Route path="pos" element={
                    <Gated feature="module.billing" name="Point of sale"><POS /></Gated>
                  } />
                  <Route path="customers" element={
                    <Gated feature="module.customers" name="Customer management"><Customers /></Gated>
                  } />
                  <Route path="invoices" element={
                    <Gated feature="module.billing" name="Invoicing"><InvoicesRoute /></Gated>
                  } />
                  <Route path="invoices/:id" element={
                    <Gated feature="module.billing" name="Invoicing"><InvoiceViewRoute /></Gated>
                  } />
                  <Route path="gst" element={<GstRoute />} />
                  <Route path="reports" element={<ReportsRoute />} />
                  <Route path="storefront" element={
                    <Gated feature="module.storefront" name="The storefront"><StorefrontSettings /></Gated>
                  } />
                  <Route path="settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/app" replace />} />
                </Route>

                <Route path="/dev" element={<DevLayout />}>
                  <Route index element={<DevDashboardRoute />} />
                  <Route path="businesses" element={<BusinessesRoute />} />
                  <Route path="businesses/:id" element={<BusinessDetailRoute />} />
                  <Route path="settings" element={<ClientSettingsRoute />} />
                  <Route path="plans" element={<PlansRoute />} />
                  <Route path="features" element={<FeaturesRoute />} />
                  <Route path="themes" element={<ThemesRoute />} />
                  <Route path="subscriptions" element={<SubscriptionsRoute />} />
                  <Route path="audit" element={<AuditRoute />} />
                  <Route path="*" element={<Navigate to="/dev" replace />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

/* Named lazy wrappers keep the route table above readable. */
const InvoicesModule = lazy(() => import('./owner/Invoices').then((m) => ({ default: m.Invoices })));
const InvoiceViewModule = lazy(() => import('./owner/Invoices').then((m) => ({ default: m.InvoiceView })));
const GstModule = lazy(() => import('./owner/Reports').then((m) => ({ default: m.GST })));
const ReportsModule = lazy(() => import('./owner/Reports').then((m) => ({ default: m.Reports })));

const DevDashboardModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.DevDashboard })));
const BusinessesModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.Businesses })));
const BusinessDetailModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.BusinessDetail })));
const ClientSettingsModule = lazy(() => import('./dev/ClientSettings'));
const PlansModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.Plans })));
const FeaturesModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.Features })));
const ThemesModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.Themes })));
const SubscriptionsModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.Subscriptions })));
const AuditModule = lazy(() => import('./dev/DevPages').then((m) => ({ default: m.AuditLog })));

/** Setup sits outside OwnerLayout (it is full-bleed) so it guards itself. */
function SetupWizardRoute() {
  const { user, business, loading } = useAuth();
  if (loading) return <LoadingScreen label={SHOP_LOADING_NAME} />;
  if (!user || !business) return <Navigate to="/login" replace />;
  if (user.role === 'developer') return <Navigate to="/dev" replace />;
  // A temporary password outranks onboarding — activate first.
  if (user.mustChangePassword) return <Navigate to="/app/activate" replace />;
  if (business.onboardingComplete) return <Navigate to="/app" replace />;
  return <SetupWizard />;
}

const InvoicesRoute = () => <InvoicesModule />;
const InvoiceViewRoute = () => <InvoiceViewModule />;
const GstRoute = () => <GstModule />;
const ReportsRoute = () => <ReportsModule />;
const DevDashboardRoute = () => <DevDashboardModule />;
const BusinessesRoute = () => <BusinessesModule />;
const BusinessDetailRoute = () => <BusinessDetailModule />;
const ClientSettingsRoute = () => <ClientSettingsModule />;
const PlansRoute = () => <PlansModule />;
const FeaturesRoute = () => <FeaturesModule />;
const ThemesRoute = () => <ThemesModule />;
const SubscriptionsRoute = () => <SubscriptionsModule />;
const AuditRoute = () => <AuditModule />;
