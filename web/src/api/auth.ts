import { loginRequestSchema } from '@afyafield/shared';
import { z } from 'zod';
import { apiBaseUrl } from './config';

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  chw: z.object({
    id: z.string().uuid(),
    email: z.string().email(),
  }),
});
export type LoginSuccess = z.infer<typeof loginResponseSchema>;

export type LoginError =
  | 'invalid-request'
  | 'invalid-credentials'
  | 'rate-limited'
  | 'server'
  | 'network'
  | 'bad-response';

export type LoginResult =
  | { ok: true; value: LoginSuccess }
  | { ok: false; error: LoginError };

export interface LoginOptions {
  fetch?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
}

export const LOGIN_TIMEOUT_MS = 10_000;

function failure(error: LoginError): LoginResult {
  return { ok: false, error };
}

function errorForStatus(status: number): LoginError {
  if (status === 401) return 'invalid-credentials';
  if (status === 429) return 'rate-limited';
  if (status >= 500) return 'server';
  return 'bad-response';
}

export async function login(
  email: string,
  password: string,
  options: LoginOptions = {},
): Promise<LoginResult> {
  const request = loginRequestSchema.safeParse({ email, password });
  if (!request.success) return failure('invalid-request');

  const base = options.baseUrl ?? apiBaseUrl();
  if (!base) return failure('bad-response');

  const doFetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? LOGIN_TIMEOUT_MS);

  try {
    const response = await doFetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request.data),
      credentials: 'omit',
      signal: controller.signal,
    });

    if (!response.ok) return failure(errorForStatus(response.status));

    const body: unknown = await response.json().catch(() => undefined);
    const parsed = loginResponseSchema.safeParse(body);
    return parsed.success ? { ok: true, value: parsed.data } : failure('bad-response');
  } catch {
    return failure('network');
  } finally {
    clearTimeout(timer);
  }
}
