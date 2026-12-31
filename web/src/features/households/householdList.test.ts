import type { Household } from '@afyafield/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { repoFor } from '../../db/repo';
import { buildHouseholdRows, filterHouseholdRows, recentVillages } from './householdList';

const CHW_A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const CHW_B = '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13';

function household(overrides: Partial<Household>): Household {
  return {
    id: crypto.randomUUID(),
    chwId: CHW_A,
    version: 0,
    updatedAt: '2026-12-30T08:00:00.000Z',
    deleted: false,
    headName: 'Grace Wanjiru',
    village: 'Karatina',
    ...overrides,
  };
}

const childOf = (householdId: string) => ({
  householdId,
  type: 'child' as const,
  name: 'Baby',
  dateOfBirth: '2025-01-01',
  sex: 'female' as const,
});

describe('buildHouseholdRows', () => {
  it('sorts by head name ignoring case, drops deleted rows, defaults the count to 0', () => {
    const b = household({ headName: 'beatrice muthoni' });
    const a = household({ headName: 'Alice Njeri' });
    const c = household({ headName: 'Zawadi', deleted: true });

    const rows = buildHouseholdRows([b, c, a], new Map([[b.id, 2]]));

    expect(rows.map((r) => [r.headName, r.clientCount])).toEqual([
      ['Alice Njeri', 0],
      ['beatrice muthoni', 2],
    ]);
  });
});

describe('filterHouseholdRows', () => {
  const rows = buildHouseholdRows(
    [
      household({ headName: 'Grace Wanjiru', village: 'Karatina' }),
      household({ headName: 'Peter Kamau', village: 'Nyeri Town' }),
    ],
    new Map(),
  );

  it('returns every row for an empty term', () => {
    expect(filterHouseholdRows(rows, '  ')).toHaveLength(2);
  });

  it('matches on name or village and returns none when nothing matches', () => {
    expect(filterHouseholdRows(rows, 'NYERI').map((r) => r.headName)).toEqual(['Peter Kamau']);
    expect(filterHouseholdRows(rows, 'grace').map((r) => r.village)).toEqual(['Karatina']);
    expect(filterHouseholdRows(rows, 'mary')).toEqual([]);
  });
});

describe('recentVillages', () => {
  it('lists distinct villages, newest use first, ignoring case and deleted rows', () => {
    const villages = recentVillages([
      household({ village: 'Karatina', updatedAt: '2026-12-01T00:00:00.000Z' }),
      household({ village: 'Othaya', updatedAt: '2026-12-03T00:00:00.000Z' }),
      household({ village: 'karatina', updatedAt: '2026-12-02T00:00:00.000Z' }),
      household({ village: 'Gone', updatedAt: '2026-12-09T00:00:00.000Z', deleted: true }),
    ]);

    expect(villages).toEqual(['Othaya', 'karatina']);
  });
});

describe('clientCountsByHousehold', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    db.close();
  });

  it('counts live clients per household for the CHW only', async () => {
    const a = repoFor(CHW_A);
    const b = repoFor(CHW_B);
    const h1 = await a.createHousehold({ headName: 'Grace Wanjiru', village: 'Karatina' });
    const h2 = await a.createHousehold({ headName: 'Peter Kamau', village: 'Nyeri' });
    const hb = await b.createHousehold({ headName: 'Other', village: 'Elsewhere' });

    await a.createClient(childOf(h1.id));
    const second = await a.createClient(childOf(h1.id));
    await a.createClient(childOf(h1.id));
    await a.createClient(childOf(h2.id));
    await b.createClient(childOf(hb.id));
    await db.clients.update(second.id, { deleted: true });

    const counts = await a.clientCountsByHousehold();

    expect(counts.get(h1.id)).toBe(2);
    expect(counts.get(h2.id)).toBe(1);
    expect(counts.has(hb.id)).toBe(false);
    expect((await b.clientCountsByHousehold()).get(hb.id)).toBe(1);
  });
});
