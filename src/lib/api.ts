/** Thin fetch wrapper: attaches the bearer token, unwraps JSON, normalises errors. */

const TOKEN_KEY = 'aurevia.token';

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

function buildUrl(path: string, query?: Record<string, any>) {
  const url = path.startsWith('/api') ? path : `/api${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function request<T = any>(path: string, options: Options = {}): Promise<T> {
  const { query, headers, ...rest } = options;
  const token = tokenStore.get();

  const res = await fetch(buildUrl(path, query), {
    ...rest,
    headers: {
      ...(rest.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (res.status === 204) return undefined as T;

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await res.json().catch(() => ({})) : await res.text();

  if (!res.ok) {
    const message = (isJson && payload?.error) || `Request failed (${res.status})`;
    // An expired or revoked token should drop the session rather than loop.
    if (res.status === 401 && token) tokenStore.clear();
    throw new ApiError(message, res.status, payload);
  }

  return payload as T;
}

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
