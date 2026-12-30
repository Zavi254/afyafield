const DEV_API_URL = 'http://localhost:4000';

export function apiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  const base = configured || (import.meta.env.DEV ? DEV_API_URL : '');
  return base.replace(/\/+$/, '');
}
