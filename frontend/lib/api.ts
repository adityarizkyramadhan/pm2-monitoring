import type { ApiResponse } from './types';

const CSRF_COOKIE = 'pm2_dash_csrf';

/**
 * Backend base URL. In dev set `NEXT_PUBLIC_API_BASE=http://localhost:4000`
 * so the browser talks to the backend directly — that keeps the JWT and CSRF
 * cookies on the backend's origin and lets socket.io upgrade the WebSocket
 * (the Next.js dev `rewrites` proxy does not). In production behind Nginx
 * leave it unset so requests stay same-origin.
 *
 * Cookies are shared across ports on the same hostname, so `localhost:3000`
 * and `localhost:4000` see the same `pm2_dash_*` cookies in dev.
 */
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || '').replace(/\/$/, '');

function url(path: string): string {
  if (!API_BASE) return path;
  return API_BASE + path;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResponse<T>> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const csrf = readCookie(CSRF_COOKIE);
    if (csrf) headers.set('x-csrf-token', csrf);
  }
  const res = await fetch(url(path), {
    ...init,
    method,
    headers,
    credentials: 'include',
  });
  let body: ApiResponse<T>;
  try {
    body = (await res.json()) as ApiResponse<T>;
  } catch {
    body = { success: res.ok, message: res.statusText } as ApiResponse<T>;
  }
  if (!res.ok || body.success === false) {
    throw new Error(body.message || `Request failed (${res.status})`);
  }
  return body;
}

export const api = {
  get:  <T>(p: string) => request<T>(p),
  post: <T>(p: string, body?: unknown) => request<T>(p, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch:<T>(p: string, body?: unknown) => request<T>(p, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  del:  <T>(p: string) => request<T>(p, { method: 'DELETE' }),
};

// Touch the API once so the CSRF cookie is set before any POST.
export async function primeCsrf(): Promise<void> {
  try {
    await fetch(url('/api/health'), { credentials: 'include' });
  } catch {
    // ignore — server may be down; user will see a clearer error on actual requests
  }
}
