/**
 * Session + entitlement context.
 *
 * `can(feature)` mirrors the server's resolution exactly. It governs what is
 * rendered — the API enforces the same rules independently, so a user who
 * forges the client state still gets a 403 from every write path.
 */
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { api, tokenStore, ApiError } from './api';

export type Role = 'developer' | 'owner' | 'staff';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  businessId: string | null;
  /** Stable human-readable login handle, e.g. AUREVIA-OWN-01. Display only. */
  userId?: string;
  /**
   * Set on accounts the platform generated. Until the holder replaces the
   * temporary password every console route bounces them to /app/activate, and
   * the server refuses anything but the change-password call.
   */
  mustChangePassword?: boolean;
}

export interface Entitlements {
  features: string[];
  limits: Record<string, number>;
  status: string;
  plan: { id: string; name: string; tier: string } | null;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  legalName?: string;
  ownerName?: string;
  email?: string;
  phone?: string;
  website?: string;
  tagline?: string;
  logoUrl?: string;
  faviconUrl?: string;
  address?: Record<string, string>;
  gst?: Record<string, any>;
  settings?: Record<string, any>;
  onboardingComplete?: boolean;
  entitlements: Entitlements;
}

interface AuthValue {
  user: User | null;
  business: Business | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signOut: () => void;
  refresh: () => Promise<void>;
  setBusiness: (b: Business) => void;
  can: (feature: string) => boolean;
  canAny: (...features: string[]) => boolean;
  limit: (key: string) => number;
  themes: string[];
  categories: string[];
}

const AuthContext = createContext<AuthValue | null>(null);

const THEME_KEYS = ['gold', 'silver', 'diamond'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusinessState] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setBusinessState(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get<{ user: User; business: Business | null }>('/auth/me');
      setUser(data.user);
      setBusinessState(data.business);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) tokenStore.clear();
      setUser(null);
      setBusinessState(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  /**
   * One call, everything the console needs: the token, the user, their business
   * and the resolved entitlements. Nothing else is fetched before first paint.
   */
  const signIn = useCallback(async (email: string, password: string) => {
    const data = await api.post<{ token: string; user: User; business: Business | null }>(
      '/auth/login', { email, password },
    );
    tokenStore.set(data.token);
    setUser(data.user);
    setBusinessState(data.business);
    setLoading(false);
    return data.user;
  }, []);

  const signOut = useCallback(() => {
    void api.post('/auth/logout').catch(() => {});
    tokenStore.clear();
    setUser(null);
    setBusinessState(null);
  }, []);

  const features = useMemo(
    () => new Set(business?.entitlements?.features ?? []),
    [business],
  );

  const value = useMemo<AuthValue>(() => ({
    user,
    business,
    loading,
    signIn,
    signOut,
    refresh: load,
    setBusiness: setBusinessState,
    // The developer role is unconstrained by construction; the server agrees.
    can: (feature) => (user?.role === 'developer' ? true : features.has(feature)),
    canAny: (...keys) => (user?.role === 'developer' ? true : keys.some((k) => features.has(k))),
    limit: (key) => business?.entitlements?.limits?.[key] ?? -1,
    themes: THEME_KEYS.filter((t) => features.has(`theme.${t}`)),
    categories: THEME_KEYS.filter((t) => features.has(`catalog.${t}`)),
  }), [user, business, loading, signIn, signOut, load, features]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Convenience hook for a single gate: `const canGst = useFeature('module.gst')`. */
export function useFeature(key: string) {
  return useAuth().can(key);
}
