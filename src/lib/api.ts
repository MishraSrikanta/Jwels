/** Thin fetch wrapper: attaches the bearer token, unwraps JSON, normalises errors. */

import { STORAGE_PREFIX } from '@config';

const TOKEN_KEY = `${STORAGE_PREFIX}.token`;

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  code?: string;
  payload: any;

  constructor(message: string, status: number, payload: any = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload?.code;
    this.payload = payload;
  }

  /** True when the server refused because the plan does not include the feature. */
  get isEntitlement() {
    return this.code === 'FEATURE_NOT_ENTITLED' || this.code === 'LIMIT_REACHED';
  }
}

type Options = RequestInit & { query?: Record<string, any> };

/**
 * Same-origin by default, so the Vite dev proxy handles it locally and no
 * absolute URLs appear in the app code. When the frontend is deployed apart
 * from the API — a static host like Vercel, say — set VITE_API_BASE_URL to the
 * API's origin at build time and every call is redirected there.
 */
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

function buildUrl(path: string, query?: Record<string, any>) {
  const url = `${API_BASE}${path.startsWith('/api') ? path : `/api${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

/**
 * True once a request has failed to reach the API at all. Cached so we try the
 * network once and then serve the demo shop instantly, rather than waiting on a
 * doomed fetch before every render.
 */
let apiUnreachable = false;

/** Explicitly configured API — never shadow a real backend with demo data. */
const HAS_REAL_API = API_BASE.length > 0;

export async function request<T = any>(path: string, options: Options = {}): Promise<T> {
  const { query, headers, ...rest } = options;
  const token = tokenStore.get();
  const method = (rest.method ?? 'GET').toUpperCase();

  // Already know there is no API: go straight to the demo shop.
  if (apiUnreachable && !HAS_REAL_API) {
    return demoResponse<T>(method, buildUrl(path), query, rest.body);
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      ...rest,
      headers: {
        ...(rest.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (networkError) {
    // The fetch never completed — no server, DNS failure, offline. If an API
    // was configured, that is a real outage and must surface as one.
    if (HAS_REAL_API) throw new ApiError('The server could not be reached.', 0, { code: 'NETWORK' });
    apiUnreachable = true;
    return demoResponse<T>(method, buildUrl(path), query, rest.body);
  }

  /**
   * The fetch completed, but not necessarily from an API. Two common shapes:
   *
   *   404 + index.html   a static host (Vercel) with no backend behind it
   *   502/500 + text     a dev proxy whose target is down, or a dead gateway
   *
   * A real API reports its errors as JSON with a `code`, so "not ok and not
   * JSON" is the reliable tell that nothing is actually serving the API. A
   * genuine JSON error is never swallowed.
   */
  if (!HAS_REAL_API && !res.ok
      && !res.headers.get('content-type')?.includes('application/json')) {
    apiUnreachable = true;
    return demoResponse<T>(method, buildUrl(path), query, rest.body);
  }

  if (res.status === 204) return undefined as T;

  const isJson = res.headers.get('content-type')?.includes('application/json');

  /**
   * A *successful* response that is not JSON means an SPA catch-all answered
   * the /api request with index.html — the deploy has no backend. Without this
   * the HTML string would be handed to a component expecting data, and the
   * page would crash on the first property access.
   */
  if (!HAS_REAL_API && !isJson) {
    apiUnreachable = true;
    return demoResponse<T>(method, buildUrl(path), query, rest.body);
  }

  const payload = isJson ? await res.json().catch(() => ({})) : await res.text();

  if (!res.ok) {
    const message = (isJson && payload?.error) || `Request failed (${res.status})`;
    // An expired or revoked token should drop the session rather than loop.
    if (res.status === 401 && token) tokenStore.clear();
    throw new ApiError(message, res.status, payload);
  }

  return payload as T;
}

/**
 * Serve a request from the in-browser demo shop. Loaded lazily so the demo data
 * and pricing engine never weigh down a deploy that has a real API.
 */
async function demoResponse<T>(
  method: string, url: string, query: Record<string, any> | undefined, body: any,
): Promise<T> {
  const { handleDemoRequest, DemoUnsupported } = await import('./demo/router');
  const q: Record<string, string> = {};
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') q[k] = String(v);
  }

  let parsed: any;
  try {
    parsed = typeof body === 'string' ? JSON.parse(body) : undefined;
  } catch {
    parsed = undefined;
  }

  try {
    return handleDemoRequest(method, url, q, parsed) as T;
  } catch (err: any) {
    if (err instanceof DemoUnsupported) {
      // Console endpoints have no demo data on purpose — the books of a real
      // business should not be invented. Say so precisely.
      throw new ApiError(
        'This part of the console needs the API. The public storefront is running on demo data.',
        503, { code: 'DEMO_MODE' },
      );
    }
    throw new ApiError(err?.message ?? 'Demo request failed', err?.demoStatus ?? 500, {
      code: err?.demoStatus === 404 ? 'NOT_FOUND' : 'DEMO_ERROR',
    });
  }
}

/** True when the app is running with no backend behind it. */
export const isDemoMode = () => apiUnreachable && !HAS_REAL_API;

export const api = {
  get: <T = any>(path: string, query?: Record<string, any>) => request<T>(path, { method: 'GET', query }),
  post: <T = any>(path: string, body?: any, query?: Record<string, any>) =>
    request<T>(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body ?? {}), query }),
  patch: <T = any>(path: string, body?: any) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  put: <T = any>(path: string, body?: any) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: <T = any>(path: string, query?: Record<string, any>) => request<T>(path, { method: 'DELETE', query }),
};

/** Uploads bypass JSON encoding and return the stored public URLs. */
export async function uploadFiles(files: File[]) {
  const form = new FormData();
  for (const file of files) form.append('files', file);
  return request<{ files: { url: string; kind: 'image' | 'video'; size: number }[] }>('/uploads', {
    method: 'POST',
    body: form,
  });
}
