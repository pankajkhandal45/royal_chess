export const BACKEND_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const API_BASE = `${BACKEND_URL}/api`;
export const GOOGLE_AUTH_URL = `${BACKEND_URL}/api/auth/google`;

export function getStoredToken(): string | null {
  return localStorage.getItem('shatranj_token');
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem('shatranj_token', token);
  else localStorage.removeItem('shatranj_token');
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
