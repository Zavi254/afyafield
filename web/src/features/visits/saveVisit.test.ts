import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db';
import { repoFor } from '../../db/repo';
import { saveVisit } from './saveVisit';
import {
  DANGER_SIGNS_REQUIRED,
  buildVisitPatch,
  muacWarning,
  parseDecimal,
  toVisitMeasurements,
  validateVisit,
  visitToValues,
  weightWarning,
  type VisitFormValues,
} from './visitForm';

const CHW_A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const CHW_B = '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13';
const VISITED_AT = '2026-12-12T11:32:00.000Z';

const values: VisitFormValues = { weight: '11.4', muac: '13.2', dangerSigns: ['fever'], notes: 'ok' };

describe('parseDecimal', () => {
  it('accepts dot, comma, leading and trailing separators and surrounding spaces', () => {
    expect(parseDecimal('12.5')).toBe(12.5);
    expect(parseDecimal(' 12,5 ')).toBe(12.5);
    expect(parseDecimal('.5')).toBe(0.5);
    expect(parseDecimal('12.')).toBe(12);
    expect(parseDecimal('7')).toBe(7);
  });

  it('rejects garbage', () => {
    for (const bad of ['', 'abc', '1,2,3', '12.5.1', '1e3', '-3', '+3', '12 5', '.', ',', '0x10', 'Infinity']) {
      expect(parseDecimal(bad)).toBeNull();
    }
  });
});

describe('validateVisit', () => {
  it('requires a weight and at least one danger sign with the Stitch copy', () => {
    expect(validateVisit({ ...values, weight: '', dangerSigns: [] })).toEqual({
      weight: 'Enter the weight in kg',
      dangerSigns: DANGER_SIGNS_REQUIRED,
    });
  });

  it('rejects non-numeric, zero and over-limit numbers', () => {
    expect(validateVisit({ ...values, weight: 'abc' }).weight).toBe('Enter the weight as a number, like 12.5');
    expect(validateVisit({ ...values, weight: '0' }).weight).toBe('Weight must be more than 0');
    expect(validateVisit({ ...values, weight: '301' }).weight).toBe("Weight can't be over 300 kg");
    expect(validateVisit({ ...values, muac: 'x' }).muac).toBe('Enter MUAC as a number, like 13.2');
    expect(validateVisit({ ...values, muac: '0' }).muac).toBe('MUAC must be more than 0');
    expect(validateVisit({ ...values, muac: '51' }).muac).toBe("MUAC can't be over 50 cm");
  });

  it('allows an empty MUAC and empty notes, and flags over-long notes', () => {
    expect(validateVisit({ ...values, muac: '', notes: '' })).toEqual({});
    expect(validateVisit({ ...values, notes: 'x'.repeat(2001) }).notes).toMatch(/too long/);
  });
});

describe('soft warnings', () => {
  it('flags implausible child weights at the 1 and 40 kg limits only', () => {
    expect(weightWarning('40', 'child')).toBeUndefined();
    expect(weightWarning('40,5', 'child')).toMatch(/Check this number.*heavy for a child/);
    expect(weightWarning('1', 'child')).toBeUndefined();
    expect(weightWarning('0.9', 'child')).toMatch(/very light/);
  });

  it('uses adult limits of 30 and 150 kg for mothers', () => {
    expect(weightWarning('62', 'mother')).toBeUndefined();
    expect(weightWarning('29.9', 'mother')).toMatch(/very light for an adult/);
    expect(weightWarning('151', 'mother')).toMatch(/very heavy/);
  });

  it('flags MUAC outside 5 to 40 cm and stays quiet for blanks and invalid values', () => {
    expect(muacWarning('13.2')).toBeUndefined();
    expect(muacWarning('5')).toBeUndefined();
    expect(muacWarning('40')).toBeUndefined();
    expect(muacWarning('4.9')).toMatch(/MUAC looks unusual/);
    expect(muacWarning('41')).toMatch(/MUAC looks unusual/);
    expect(muacWarning('')).toBeUndefined();
    expect(muacWarning('abc')).toBeUndefined();
    expect(weightWarning('', 'child')).toBeUndefined();
  });
});

describe('toVisitMeasurements', () => {
  it('parses decimal commas, trims notes and omits empty optionals', () => {
    expect(toVisitMeasurements({ weight: '11,4', muac: ' ', dangerSigns: ['none'], notes: '  ' })).toEqual({
      weightKg: 11.4,
      dangerSigns: ['none'],
    });
    expect(toVisitMeasurements({ ...values, muac: '13,2', notes: '  fever  ' })).toEqual({
      weightKg: 11.4,
      muacCm: 13.2,
      dangerSigns: ['fever'],
      notes: 'fever',
    });
  });

  it('normalises danger signs so none is exclusive and order is stable', () => {
    expect(toVisitMeasurements({ ...values, dangerSigns: ['none', 'fever', 'convulsions'] })?.dangerSigns).toEqual([
      'convulsions',
      'fever',
    ]);
  });

  it('returns undefined for unparseable numbers', () => {
    expect(toVisitMeasurements({ ...values, weight: 'abc' })).toBeUndefined();
  });
});

describe('saveVisit', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    db.close();
  });

  async function seedClient(chwId: string) {
    const repo = repoFor(chwId);
    const household = await repo.createHousehold({ headName: 'Wanjiru', village: 'Kiambu' });
    const client = await repo.createClient({
      householdId: household.id,
      type: 'child',
      name: 'Baraka',
      dateOfBirth: '2024-09-15',
      sex: 'male',
    });
    return { repo, client };
  }

  it('create raises the pending count by exactly one and keeps the open time', async () => {
    const { repo, client } = await seedClient(CHW_A);
    const before = await repo.pendingCount();

    const outcome = await saveVisit(repo, values, { clientId: client.id, visitedAt: VISITED_AT });

    expect(outcome.status).toBe('created');
    expect(await repo.pendingCount()).toBe(before + 1);
    expect(await repo.listVisits(client.id)).toMatchObject([
      { weightKg: 11.4, muacCm: 13.2, dangerSigns: ['fever'], visitedAt: VISITED_AT },
    ]);
  });

  it('editing without changes writes nothing', async () => {
    const { repo, client } = await seedClient(CHW_A);
    const created = await repo.createVisit({
      clientId: client.id,
      visitedAt: VISITED_AT,
      weightKg: 11.4,
      muacCm: 13.2,
      dangerSigns: ['fever'],
      notes: 'ok',
    });
    const before = await repo.pendingCount();

    const outcome = await saveVisit(repo, visitToValues(created), { existing: created });

    expect(outcome.status).toBe('unchanged');
    expect(await repo.pendingCount()).toBe(before);
  });

  it('clearing MUAC and notes on edit removes them with exactly one op', async () => {
    const { repo, client } = await seedClient(CHW_A);
    const created = await repo.createVisit({
      clientId: client.id,
      visitedAt: VISITED_AT,
      weightKg: 11.4,
      muacCm: 13.2,
      dangerSigns: ['fever'],
      notes: 'ok',
    });
    const before = await repo.pendingCount();

    const outcome = await saveVisit(repo, { ...values, muac: '', notes: '' }, { existing: created });

    expect(outcome.status).toBe('updated');
    expect(await repo.pendingCount()).toBe(before + 1);
    const saved = await repo.getVisit(created.id);
    expect(saved?.muacCm).toBeUndefined();
    expect(saved?.notes).toBeUndefined();
    expect(saved?.visitedAt).toBe(VISITED_AT);
  });

  it('buildVisitPatch contains only changed fields', () => {
    const existing = {
      id: crypto.randomUUID(),
      clientId: crypto.randomUUID(),
      version: 0,
      updatedAt: VISITED_AT,
      deleted: false,
      visitedAt: VISITED_AT,
      weightKg: 11.4,
      dangerSigns: ['fever' as const],
    };
    const patch = buildVisitPatch(existing, { weightKg: 12, dangerSigns: ['fever'] });
    expect(patch).toEqual({ weightKg: 12 });
    expect('muacCm' in patch).toBe(false);
  });

  it('returns field errors and writes nothing for invalid input', async () => {
    const { repo, client } = await seedClient(CHW_A);
    const before = await repo.pendingCount();

    const outcome = await saveVisit(repo, { ...values, weight: '', dangerSigns: [] }, {
      clientId: client.id,
      visitedAt: VISITED_AT,
    });

    expect(outcome).toMatchObject({
      status: 'invalid',
      errors: { weight: 'Enter the weight in kg', dangerSigns: DANGER_SIGNS_REQUIRED },
    });
    expect(await repo.pendingCount()).toBe(before);
  });

  it("CHW B cannot add to or edit CHW A's visits", async () => {
    const a = await seedClient(CHW_A);
    const created = await a.repo.createVisit({
      clientId: a.client.id,
      visitedAt: VISITED_AT,
      weightKg: 11.4,
      dangerSigns: ['none'],
    });
    const repoB = repoFor(CHW_B);

    expect(
      (await saveVisit(repoB, values, { clientId: a.client.id, visitedAt: VISITED_AT })).status,
    ).toBe('not-found');
    expect((await saveVisit(repoB, values, { existing: created })).status).toBe('not-found');
    expect(await repoB.pendingCount()).toBe(0);
    expect(await repoB.getVisit(created.id)).toBeUndefined();
    expect((await a.repo.getVisit(created.id))?.weightKg).toBe(11.4);
  });

  it('reports storage-full and leaves no record or op behind', async () => {
    const { repo, client } = await seedClient(CHW_A);
    const before = await repo.pendingCount();
    vi.spyOn(db.outbox, 'add').mockRejectedValue(new DOMException('full', 'QuotaExceededError'));

    const outcome = await saveVisit(repo, values, { clientId: client.id, visitedAt: VISITED_AT });

    expect(outcome.status).toBe('storage-full');
    expect(await db.visits.count()).toBe(0);
    expect(await repo.pendingCount()).toBe(before);
  });
});
