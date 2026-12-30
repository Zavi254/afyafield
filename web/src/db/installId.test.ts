import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from './index';
import { ensureInstallId } from './installId';
import { getMeta } from './meta';

describe('ensureInstallId', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    db.close();
  });

  it('creates a uuid on first call and stores it in meta', async () => {
    const id = await ensureInstallId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(await getMeta('installId')).toBe(id);
  });

  it('is idempotent', async () => {
    const first = await ensureInstallId();
    expect(await ensureInstallId()).toBe(first);
    expect(await ensureInstallId()).toBe(first);
  });

  it('survives closing and reopening the database', async () => {
    const first = await ensureInstallId();
    db.close();
    await db.open();
    expect(await ensureInstallId()).toBe(first);
  });

  it('yields exactly one value for concurrent first calls', async () => {
    const ids = await Promise.all(Array.from({ length: 10 }, () => ensureInstallId()));
    expect(new Set(ids).size).toBe(1);
    expect(await db.meta.where('key').equals('installId').count()).toBe(1);
  });
});
