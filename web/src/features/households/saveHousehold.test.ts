import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db';
import { ValidationError, repoFor } from '../../db/repo';
import {
  buildHouseholdPatch,
  householdToValues,
  issuesToFieldErrors,
  toHouseholdInput,
  validateHousehold,
} from './householdForm';
import { buildHouseholdRows } from './householdList';
import { isStorageFull, saveHousehold } from './saveHousehold';

const CHW_A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const CHW_B = '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13';

const values = { headName: 'Grace Wanjiru', village: 'Karatina', notes: '' };

describe('toHouseholdInput', () => {
  it('trims every field and omits empty notes', () => {
    expect(toHouseholdInput({ headName: '  Grace  ', village: ' Karatina ', notes: '   ' })).toEqual({
      headName: 'Grace',
      village: 'Karatina',
    });
    expect(toHouseholdInput({ ...values, notes: ' by the river ' }).notes).toBe('by the river');
  });
});

describe('validateHousehold', () => {
  it('requires a name and a village, treating whitespace as empty', () => {
    expect(validateHousehold({ headName: '   ', village: '', notes: '' })).toEqual({
      headName: "Enter the head of household's name",
      village: 'Enter the village',
    });
  });

  it('reports over-long fields and accepts valid input', () => {
    expect(validateHousehold({ ...values, headName: 'x'.repeat(201) }).headName).toMatch(/too long/);
    expect(validateHousehold({ ...values, notes: 'x'.repeat(2001) }).notes).toMatch(/too long/);
    expect(validateHousehold(values)).toEqual({});
  });
});

describe('issuesToFieldErrors', () => {
  it('maps issues to their field, first issue wins, unknown paths are ignored', () => {
    expect(
      issuesToFieldErrors([
        { path: ['village'], message: 'raw', code: 'too_small' },
        { path: ['village'], message: 'second', code: 'too_big' },
        { path: ['chwId'], message: 'ignored', code: 'invalid_string' },
        { path: ['notes'], message: 'custom message' },
      ]),
    ).toEqual({ village: 'Enter the village', notes: 'custom message' });
  });
});

describe('buildHouseholdPatch', () => {
  const existing = {
    id: crypto.randomUUID(),
    chwId: CHW_A,
    version: 0,
    updatedAt: '2026-12-30T08:00:00.000Z',
    deleted: false,
    headName: 'Grace Wanjiru',
    village: 'Karatina',
    notes: 'blue gate',
  };

  it('is empty when nothing changed, including a note that stays empty', () => {
    expect(buildHouseholdPatch(existing, toHouseholdInput(householdToValues(existing)))).toEqual({});
    const noNotes = { ...existing, notes: undefined };
    expect(buildHouseholdPatch(noNotes, toHouseholdInput(householdToValues(noNotes)))).toEqual({});
  });

  it('contains only changed fields and clears notes with an explicit undefined', () => {
    const patch = buildHouseholdPatch(existing, { headName: 'Grace W.', village: 'Karatina' });
    expect(patch).toEqual({ headName: 'Grace W.', notes: undefined });
    expect('notes' in patch).toBe(true);
    expect('village' in patch).toBe(false);
  });
});

describe('isStorageFull', () => {
  it('finds a quota error directly or wrapped', () => {
    const quota = new DOMException('full', 'QuotaExceededError');
    expect(isStorageFull(quota)).toBe(true);
    expect(isStorageFull(Object.assign(new Error('wrapped'), { inner: quota }))).toBe(true);
    expect(isStorageFull(new Error('other'))).toBe(false);
    expect(isStorageFull('nope')).toBe(false);
  });
});

describe('saveHousehold', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    db.close();
  });

  it('create raises the pending count by exactly one and the list returns it', async () => {
    const repo = repoFor(CHW_A);
    expect(await repo.pendingCount()).toBe(0);

    const outcome = await saveHousehold(repo, values);

    expect(outcome.status).toBe('created');
    expect(await repo.pendingCount()).toBe(1);
    const rows = buildHouseholdRows(await repo.listHouseholds(), await repo.clientCountsByHousehold());
    expect(rows).toMatchObject([{ headName: 'Grace Wanjiru', village: 'Karatina', clientCount: 0 }]);
  });

  it('editing without changes writes nothing', async () => {
    const repo = repoFor(CHW_A);
    const created = await repo.createHousehold(toHouseholdInput(values));
    const before = await repo.pendingCount();

    const outcome = await saveHousehold(repo, householdToValues(created), created);

    expect(outcome.status).toBe('unchanged');
    expect(await repo.pendingCount()).toBe(before);
  });

  it('editing a field adds exactly one op and keeps the version', async () => {
    const repo = repoFor(CHW_A);
    const created = await repo.createHousehold(toHouseholdInput(values));

    const outcome = await saveHousehold(repo, { ...values, village: ' Othaya ' }, created);

    expect(outcome.status).toBe('updated');
    expect(await repo.pendingCount()).toBe(2);
    expect(await repo.getHousehold(created.id)).toMatchObject({ village: 'Othaya', version: 0 });
  });

  it('returns field errors and writes nothing for invalid input', async () => {
    const repo = repoFor(CHW_A);

    const outcome = await saveHousehold(repo, { headName: '', village: '', notes: '' });

    expect(outcome).toMatchObject({ status: 'invalid', errors: { headName: expect.any(String) } });
    expect(await repo.pendingCount()).toBe(0);
  });

  it('maps a repo ValidationError to field errors', async () => {
    const repo = repoFor(CHW_A);
    vi.spyOn(repo, 'createHousehold').mockRejectedValue(
      new ValidationError([{ path: ['village'], message: 'x', code: 'too_small' }]),
    );

    expect(await saveHousehold(repo, values)).toEqual({
      status: 'invalid',
      errors: { village: 'Enter the village' },
    });
  });

  it("reports not-found when editing another CHW's household", async () => {
    const foreign = await repoFor(CHW_B).createHousehold(toHouseholdInput(values));

    const outcome = await saveHousehold(repoFor(CHW_A), { ...values, village: 'Elsewhere' }, foreign);

    expect(outcome.status).toBe('not-found');
    expect(await repoFor(CHW_B).pendingCount()).toBe(1);
  });

  it('reports storage-full and leaves no record or op behind', async () => {
    const repo = repoFor(CHW_A);
    vi.spyOn(db.outbox, 'add').mockRejectedValue(new DOMException('full', 'QuotaExceededError'));

    const outcome = await saveHousehold(repo, values);

    expect(outcome.status).toBe('storage-full');
    expect(await db.households.count()).toBe(0);
    expect(await repo.pendingCount()).toBe(0);
  });
});
