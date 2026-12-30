import { afterEach, describe, expect, it, vi } from 'vitest';
import { login } from './auth';

const CHW_ID = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const BASE = 'http://api.test';
const TOKEN = 'header.payload.signature';

function respond(status: number, body?: unknown): typeof fetch {
  return vi.fn(async () =>
    typeof body === 'string'
      ? new Response(body, { status })
      : new Response(JSON.stringify(body ?? {}), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
  ) as unknown as typeof fetch;
}

function attempt(fetchImpl: typeof fetch, email = 'demo.chw@afyafield.test', password = 'pw') {
  return login(email, password, { fetch: fetchImpl, baseUrl: BASE, timeoutMs: 50 });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('login result mapping', () => {
  it('returns the token and chw on 200', async () => {
    const fetchImpl = respond(200, { token: TOKEN, chw: { id: CHW_ID, email: 'a@b.test' } });
    const result = await attempt(fetchImpl);

    expect(result).toEqual({ ok: true, value: { token: TOKEN, chw: { id: CHW_ID, email: 'a@b.test' } } });
    const [url, init] = vi.mocked(fetchImpl).mock.calls[0] ?? [];
    expect(url).toBe(`${BASE}/auth/login`);
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('omit');
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'demo.chw@afyafield.test', password: 'pw' });
  });

  it.each([
    [401, 'invalid-credentials'],
    [429, 'rate-limited'],
    [500, 'server'],
    [503, 'server'],
    [400, 'bad-response'],
    [404, 'bad-response'],
  ] as const)('maps status %i to %s', async (status, error) => {
    expect(await attempt(respond(status, { error: 'x' }))).toEqual({ ok: false, error });
  });

  it('maps a fetch failure to network', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    expect(await attempt(fetchImpl)).toEqual({ ok: false, error: 'network' });
  });

  it('aborts a hung request and reports network', async () => {
    const fetchImpl = vi.fn(
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }),
    ) as unknown as typeof fetch;
    expect(await attempt(fetchImpl)).toEqual({ ok: false, error: 'network' });
  });

  it.each([
    ['not json', respond(200, 'not json')],
    ['missing token', respond(200, { chw: { id: CHW_ID, email: 'a@b.test' } })],
    ['non-uuid chw id', respond(200, { token: TOKEN, chw: { id: 'abc', email: 'a@b.test' } })],
    ['empty object', respond(200, {})],
  ])('maps a malformed 200 body (%s) to bad-response', async (_name, fetchImpl) => {
    expect(await attempt(fetchImpl)).toEqual({ ok: false, error: 'bad-response' });
  });

  it('rejects invalid input without calling the network', async () => {
    const fetchImpl = respond(200);
    expect(await attempt(fetchImpl, 'not-an-email', 'pw')).toEqual({
      ok: false,
      error: 'invalid-request',
    });
    expect(await attempt(fetchImpl, 'a@b.test', '')).toEqual({ ok: false, error: 'invalid-request' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('never logs the token or password', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );

    await attempt(respond(200, { token: TOKEN, chw: { id: CHW_ID, email: 'a@b.test' } }), 'a@b.test', 'secret-pw');
    await attempt(respond(401, { error: 'x' }), 'a@b.test', 'secret-pw');

    const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    expect(logged).not.toContain(TOKEN);
    expect(logged).not.toContain('secret-pw');
  });
});
