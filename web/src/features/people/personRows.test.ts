import type { Client, Visit } from '@afyafield/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db';
import { repoFor } from '../../db/repo';
import { buildPersonRows } from './personRows';

const CHW_A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const CHW_B = '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13';
const HOUSEHOLD = '0b6f4c1e-2a3d-4b5c-8d7e-9f0a1b2c3d4e';

let counter = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;

function client(over: Partial<Client>): Client {
  return {
    id: uuid(),
    version: 0,
    updatedAt: '2026-12-01T08:00:00.000Z',
    deleted: false,
    householdId: HOUSEHOLD,
    type: 'child',
    name: 'Baraka',
    dateOfBirth: '2024-09-15',
    sex: 'male',
    ...over,
  };
}

function visit(clientId: string, over: Partial<Visit>): Visit {
  return {
    id: uuid(),
    version: 0,
    updatedAt: '2026-12-01T08:00:00.000Z',
    deleted: false,
    clientId,
    visitedAt: '2026-12-12T11:32:00.000Z',
    weightKg: 4.2,
    dangerSigns: ['none'],
    ...over,
  };
}

describe('buildPersonRows', () => {
  it('lists mothers first, then children oldest first, then by name', () => {
    const mother = client({ type: 'mother', name: 'Mary', sex: 'female', dateOfBirth: '1997-03-10' });
    const older = client({ name: 'Zawadi', dateOfBirth: '2021-01-01' });
    const younger = client({ name: 'Amani', dateOfBirth: '2025-01-01' });
    const rows = buildPersonRows([younger, older, mother], []);
    expect(rows.map((r) => r.name)).toEqual(['Mary', 'Zawadi', 'Amani']);
  });

  it('orders visits newest first and exposes the latest as lastVisit', () => {
    const child = client({});
    const old = visit(child.id, { visitedAt: '2026-11-14T09:40:00.000Z', weightKg: 3.9 });
    const recent = visit(child.id, { visitedAt: '2026-12-12T11:32:00.000Z' });
    const middle = visit(child.id, { visitedAt: '2026-11-28T07:15:00.000Z' });
    const [row] = buildPersonRows([child], [old, recent, middle]);
    expect(row?.visits.map((v) => v.id)).toEqual([recent.id, middle.id, old.id]);
    expect(row?.lastVisit?.weightKg).toBe(4.2);
  });

  it('excludes deleted people and visits and drops the none sign from danger signs', () => {
    const live = client({});
    const gone = client({ deleted: true, name: 'Gone' });
    const kept = visit(live.id, { dangerSigns: ['fever', 'convulsions'] });
    const removed = visit(live.id, { deleted: true });
    const orphan = visit(gone.id, {});
    const rows = buildPersonRows([live, gone], [kept, removed, orphan]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.visits).toHaveLength(1);
    expect(rows[0]?.visits[0]?.dangerSigns).toEqual(['fever', 'convulsions']);
  });

  it('reports no last visit for a person with none', () => {
    const [row] = buildPersonRows([client({})], []);
    expect(row?.lastVisit).toBeUndefined();
    expect(row?.visits).toEqual([]);
  });
});

describe('repo reads feeding the household detail', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    db.close();
  });

  async function seed(chwId: string) {
    const repo = repoFor(chwId);
    const household = await repo.createHousehold({ headName: 'Wanjiru', village: 'Kiambu' });
    const child = await repo.createClient({
      householdId: household.id,
      type: 'child',
      name: 'Baraka',
      dateOfBirth: '2024-09-15',
      sex: 'male',
    });
    const v = await repo.createVisit({
      clientId: child.id,
      visitedAt: '2026-12-12T11:32:00.000Z',
      weightKg: 4.2,
      dangerSigns: ['none'],
    });
    return { repo, household, child, visit: v };
  }

  it('is scoped to the acting CHW', async () => {
    const a = await seed(CHW_A);
    const b = await seed(CHW_B);

    const clients = await a.repo.listClients(a.household.id);
    const visits = await a.repo.listVisitsForClients(clients.map((c) => c.id));
    expect(buildPersonRows(clients, visits)[0]?.visits).toHaveLength(1);

    expect(await a.repo.listClients(b.household.id)).toEqual([]);
    expect(await a.repo.listVisitsForClients([b.child.id])).toEqual([]);
    expect(await a.repo.getClient(b.child.id)).toBeUndefined();
    expect(await a.repo.getVisit(b.visit.id)).toBeUndefined();
  });

  it('excludes soft-deleted rows', async () => {
    const a = await seed(CHW_A);
    await db.visits.update(a.visit.id, { deleted: true });
    expect(await a.repo.listVisitsForClients([a.child.id])).toEqual([]);
    await db.clients.update(a.child.id, { deleted: true });
    expect(await a.repo.listClients(a.household.id)).toEqual([]);
  });
});
