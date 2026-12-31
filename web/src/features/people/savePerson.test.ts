import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db';
import { repoFor } from '../../db/repo';
import {
  buildPersonPatch,
  emptyPersonValues,
  personToValues,
  toPersonInput,
  validatePerson,
} from './personForm';
import { savePerson } from './savePerson';

const CHW_A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const CHW_B = '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13';
const TODAY = '2026-12-12';

const values = {
  type: 'child' as const,
  name: 'Baraka Kamau',
  dateOfBirth: '2024-09-15',
  sex: 'male' as const,
};

describe('emptyPersonValues', () => {
  it('defaults to Mother when the household has none, else Child', () => {
    expect(emptyPersonValues(false).type).toBe('mother');
    expect(emptyPersonValues(false).sex).toBe('female');
    expect(emptyPersonValues(true).type).toBe('child');
  });
});

describe('toPersonInput', () => {
  it('trims the name and date', () => {
    expect(toPersonInput({ ...values, name: '  Baraka  ', dateOfBirth: ' 2024-09-15 ' })).toEqual({
      ...values,
      name: 'Baraka',
    });
  });
});

describe('validatePerson', () => {
  it('requires a name and a date of birth, treating whitespace as empty', () => {
    expect(validatePerson({ ...values, name: '   ', dateOfBirth: '' }, TODAY)).toEqual({
      name: 'Enter a name',
      dateOfBirth: 'Pick a date of birth',
    });
  });

  it('rejects a future date of birth and accepts today', () => {
    expect(validatePerson({ ...values, dateOfBirth: '2026-12-13' }, TODAY).dateOfBirth).toBe(
      "Date of birth can't be in the future",
    );
    expect(validatePerson({ ...values, dateOfBirth: TODAY }, TODAY)).toEqual({});
  });

  it('rejects an implausibly old date and an over-long name', () => {
    expect(validatePerson({ ...values, dateOfBirth: '1899-12-31' }, TODAY).dateOfBirth).toBe(
      'Check the date of birth',
    );
    expect(validatePerson({ ...values, name: 'x'.repeat(201) }, TODAY).name).toMatch(/too long/);
  });

  it('rejects a malformed date', () => {
    expect(validatePerson({ ...values, dateOfBirth: '15/09/2024' }, TODAY).dateOfBirth).toBe(
      'Pick a date of birth',
    );
  });
});

describe('buildPersonPatch', () => {
  const existing = {
    id: crypto.randomUUID(),
    householdId: crypto.randomUUID(),
    version: 0,
    updatedAt: '2026-12-01T08:00:00.000Z',
    deleted: false,
    ...values,
  };

  it('is empty when nothing changed', () => {
    expect(buildPersonPatch(existing, toPersonInput(personToValues(existing)))).toEqual({});
  });

  it('contains only changed fields', () => {
    expect(buildPersonPatch(existing, { ...values, name: 'Baraka K.', sex: 'female' })).toEqual({
      name: 'Baraka K.',
      sex: 'female',
    });
  });
});

describe('savePerson', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    db.close();
  });

  async function household(chwId: string) {
    return repoFor(chwId).createHousehold({ headName: 'Wanjiru', village: 'Kiambu' });
  }

  it('create raises the pending count by exactly one', async () => {
    const repo = repoFor(CHW_A);
    const h = await household(CHW_A);
    const before = await repo.pendingCount();

    const outcome = await savePerson(repo, values, { householdId: h.id }, TODAY);

    expect(outcome.status).toBe('created');
    expect(await repo.pendingCount()).toBe(before + 1);
    expect(await repo.listClients(h.id)).toMatchObject([{ name: 'Baraka Kamau', type: 'child' }]);
  });

  it('editing without changes writes nothing', async () => {
    const repo = repoFor(CHW_A);
    const h = await household(CHW_A);
    const created = await repo.createClient({ ...toPersonInput(values), householdId: h.id });
    const before = await repo.pendingCount();

    const outcome = await savePerson(repo, personToValues(created), { existing: created }, TODAY);

    expect(outcome.status).toBe('unchanged');
    expect(await repo.pendingCount()).toBe(before);
  });

  it('editing a field adds exactly one op and keeps the household', async () => {
    const repo = repoFor(CHW_A);
    const h = await household(CHW_A);
    const created = await repo.createClient({ ...toPersonInput(values), householdId: h.id });
    const before = await repo.pendingCount();

    const outcome = await savePerson(
      repo,
      { ...values, name: ' Baraka K. ' },
      { existing: created },
      TODAY,
    );

    expect(outcome.status).toBe('updated');
    expect(await repo.pendingCount()).toBe(before + 1);
    expect(await repo.getClient(created.id)).toMatchObject({
      name: 'Baraka K.',
      householdId: h.id,
      version: 0,
    });
  });

  it('writes nothing for invalid input', async () => {
    const repo = repoFor(CHW_A);
    const h = await household(CHW_A);
    const before = await repo.pendingCount();

    const outcome = await savePerson(repo, { ...values, name: '' }, { householdId: h.id }, TODAY);

    expect(outcome).toMatchObject({ status: 'invalid', errors: { name: 'Enter a name' } });
    expect(await repo.pendingCount()).toBe(before);
  });

  it("CHW B cannot add to or edit CHW A's records", async () => {
    const h = await household(CHW_A);
    const created = await repoFor(CHW_A).createClient({ ...toPersonInput(values), householdId: h.id });
    const repoB = repoFor(CHW_B);

    expect((await savePerson(repoB, values, { householdId: h.id }, TODAY)).status).toBe('not-found');
    expect(
      (await savePerson(repoB, { ...values, name: 'Hacked' }, { existing: created }, TODAY)).status,
    ).toBe('not-found');
    expect(await repoB.pendingCount()).toBe(0);
    expect(await repoB.getClient(created.id)).toBeUndefined();
    expect((await repoFor(CHW_A).getClient(created.id))?.name).toBe('Baraka Kamau');
  });

  it('reports storage-full and leaves no record or op behind', async () => {
    const repo = repoFor(CHW_A);
    const h = await household(CHW_A);
    const before = await repo.pendingCount();
    vi.spyOn(db.outbox, 'add').mockRejectedValue(new DOMException('full', 'QuotaExceededError'));

    const outcome = await savePerson(repo, values, { householdId: h.id }, TODAY);

    expect(outcome.status).toBe('storage-full');
    expect(await db.clients.count()).toBe(0);
    expect(await repo.pendingCount()).toBe(before);
  });
});
