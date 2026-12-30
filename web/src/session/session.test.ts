import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoginSuccess } from '../api/auth';
import { db } from '../db';
import { getMeta, setMeta } from '../db/meta';
import { activeRepo, repoFor } from '../db/repo';
import { gateDecision } from './gate';
import { getActiveChwId, signIn, signOut } from './session';

const CHW_A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const CHW_B = '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13';

function tokenExpiring(exp: number, tag: string): string {
  const encode = (value: unknown) =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'HS256' })}.${encode({ sub: tag, exp })}.${tag}-signature`;
}

function login(chwId: string, email: string, exp = 4_000_000_000): LoginSuccess {
  return { token: tokenExpiring(exp, email.split('@')[0] ?? 'x'), chw: { id: chwId, email } };
}

const a = (exp?: number) => login(CHW_A, 'amina@example.test', exp);
const b = (exp?: number) => login(CHW_B, 'beatrice@example.test', exp);

async function counts() {
  return {
    households: await db.households.count(),
    clients: await db.clients.count(),
    visits: await db.visits.count(),
    photos: await db.photos.count(),
    outbox: await db.outbox.count(),
  };
}

describe('session helpers', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    db.close();
  });

  describe('signIn', () => {
    it('stores the session, decodes exp for display and activates the CHW', async () => {
      await signIn(a(4_000_000_000));

      expect(await getActiveChwId()).toBe(CHW_A);
      expect(await getMeta('session')).toEqual({
        chwId: CHW_A,
        email: 'amina@example.test',
        token: a().token,
        tokenExp: 4_000_000_000,
      });
    });

    it('stores tokenExp null for an undecodable token', async () => {
      await signIn({ token: 'opaque', chw: { id: CHW_A, email: 'amina@example.test' } });
      expect((await getMeta('session'))?.tokenExp).toBeNull();
    });

    it('replaces the previous session and drops the previous token, keeping their data', async () => {
      await signIn(a());
      await repoFor(CHW_A).createHousehold({ headName: 'Grace Wanjiru', village: 'Karatina' });
      await signOut();
      await signIn(b());

      expect(await getActiveChwId()).toBe(CHW_B);
      expect((await getMeta('session'))?.chwId).toBe(CHW_B);
      const stored = JSON.stringify(await db.meta.toArray());
      expect(stored).not.toContain(a().token);
      expect(await db.households.count()).toBe(1);
    });

    it('replaces a still-active session when another CHW signs in directly', async () => {
      await signIn(a());
      await signIn(b());

      expect(await getActiveChwId()).toBe(CHW_B);
      expect(JSON.stringify(await db.meta.toArray())).not.toContain(a().token);
    });

    it('writes session and activeChwId atomically', async () => {
      await signIn(a());

      const original = db.meta.put.bind(db.meta);
      let calls = 0;
      vi.spyOn(db.meta, 'put').mockImplementation(((...args: Parameters<typeof original>) => {
        calls += 1;
        return calls === 2 ? Promise.reject(new Error('disk full')) : original(...args);
      }) as typeof original);

      await expect(signIn(b())).rejects.toThrow('disk full');

      expect(await getActiveChwId()).toBe(CHW_A);
      expect((await getMeta('session'))?.chwId).toBe(CHW_A);
    });

    it('refuses the quarantine id and writes nothing', async () => {
      await expect(signIn(login('', 'x@example.test'))).rejects.toThrow();
      expect(await db.meta.count()).toBe(0);
    });
  });

  describe('getActiveChwId', () => {
    it('is null when nobody is signed in', async () => {
      expect(await getActiveChwId()).toBeNull();
    });

    it('never exposes the quarantine id as an active CHW', async () => {
      await setMeta('activeChwId', '');
      expect(await getActiveChwId()).toBeNull();
      expect(gateDecision(await getActiveChwId(), 'app')).toBe('to-login');
    });
  });

  describe('signOut', () => {
    it('clears only activeChwId and the session, deleting no records or ops', async () => {
      await signIn(a());
      const repo = repoFor(CHW_A);
      const household = await repo.createHousehold({ headName: 'Grace Wanjiru', village: 'Karatina' });
      await repo.createClient({
        householdId: household.id,
        type: 'mother',
        name: 'Mary Kamau',
        dateOfBirth: '1995-04-02',
        sex: 'female',
      });
      await setMeta('installId', 'install-1');
      const before = await counts();
      expect(before.households).toBe(1);
      expect(before.outbox).toBe(2);

      await signOut();

      expect(await counts()).toEqual(before);
      expect(await getMeta('activeChwId')).toBeUndefined();
      expect(await getMeta('session')).toBeUndefined();
      expect(await getMeta('installId')).toBe('install-1');
      expect(await getActiveChwId()).toBeNull();
      expect(await activeRepo()).toBeUndefined();
      expect(await repoFor(CHW_A).pendingCount()).toBe(2);
    });

    it('is safe to call when nobody is signed in', async () => {
      await expect(signOut()).resolves.toBeUndefined();
    });
  });

  describe('expired token', () => {
    it('still opens the app and still accepts local writes', async () => {
      await signIn(a(1));
      expect((await getMeta('session'))?.tokenExp).toBe(1);

      expect(gateDecision(await getActiveChwId(), 'app')).toBe('allow');

      const repo = await activeRepo();
      expect(repo).toBeDefined();
      const household = await repo?.createHousehold({ headName: 'Grace Wanjiru', village: 'Karatina' });
      expect(household?.chwId).toBe(CHW_A);
      expect(await repo?.pendingCount()).toBe(1);
    });

    it('still opens the app with no token expiry recorded', async () => {
      await signIn({ token: 'opaque', chw: { id: CHW_A, email: 'amina@example.test' } });
      expect(gateDecision(await getActiveChwId(), 'app')).toBe('allow');
      expect(await activeRepo()).toBeDefined();
    });
  });

  describe('switching CHWs', () => {
    it('keeps A data on disk and invisible to B', async () => {
      await signIn(a());
      const repoA = repoFor(CHW_A);
      const household = await repoA.createHousehold({ headName: 'Grace Wanjiru', village: 'Karatina' });
      await repoA.createClient({
        householdId: household.id,
        type: 'mother',
        name: 'Mary Kamau',
        dateOfBirth: '1995-04-02',
        sex: 'female',
      });
      const before = await counts();

      await signOut();
      await signIn(b());
      const repoB = repoFor(CHW_B);

      expect(await repoB.listHouseholds()).toEqual([]);
      expect(await repoB.pendingCount()).toBe(0);
      expect(await db.outboxFor(CHW_B).count()).toBe(0);
      expect(await counts()).toEqual(before);
      expect(await db.outboxFor(CHW_A).count()).toBe(2);
      expect(await repoA.listHouseholds()).toHaveLength(1);

      await repoB.createHousehold({ headName: 'Beatrice Household', village: 'Othaya' });
      expect(await repoB.listHouseholds()).toHaveLength(1);
      expect(await repoA.listHouseholds()).toHaveLength(1);
      expect(await repoB.pendingCount()).toBe(1);
      expect(await repoA.pendingCount()).toBe(2);
    });
  });

  describe('logging', () => {
    it('never writes the token to the console', async () => {
      const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
        vi.spyOn(console, m).mockImplementation(() => undefined),
      );

      await signIn(a());
      await signOut();
      await signIn(b());

      const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
      expect(logged).not.toContain(a().token);
      expect(logged).not.toContain(b().token);
    });
  });
});
