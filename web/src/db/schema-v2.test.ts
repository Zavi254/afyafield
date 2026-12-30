import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Household } from '@afyafield/shared'
import { AfyaFieldDb, UNASSIGNED_CHW, db, type OutboxOp } from './index'
import { getMeta, setMeta } from './meta'

const A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02'
const B = '9e5c8b63-2d4f-4a72-b1c3-4dae6f8a2b03'
const HH = '2f1c1f0e-5a53-4c0e-9d52-7f0a1d1b6a01'
const CL = '3a2d2a1f-6b64-4d1f-8e63-8a1b2e2c7b02'
const VI = '4b3e3b20-7c75-4e20-9f74-9b2c3f3d8c03'
const stamp = { version: 0, updatedAt: '2026-12-30T08:00:00.000Z', deleted: false }

const household: Household = { ...stamp, id: HH, chwId: A, headName: 'Amina', village: 'Kibera' }
const client = {
  ...stamp,
  id: CL,
  householdId: HH,
  type: 'child' as const,
  name: 'Baby',
  dateOfBirth: '2025-01-01',
  sex: 'female' as const,
}
const visit = {
  ...stamp,
  id: VI,
  clientId: CL,
  visitedAt: '2026-12-30T09:00:00.000Z',
  weightKg: 7.5,
  dangerSigns: ['none' as const],
}

function op(opId: string, chwId: string, createdAt: string): OutboxOp {
  return {
    opId,
    chwId,
    entityType: 'household',
    entity: { entityType: 'household', data: household },
    baseVersion: 0,
    createdAt,
    attempts: 0,
    nextAttemptAt: createdAt,
  }
}

describe('v1 -> v2 upgrade', () => {
  let n = 0
  let name: string
  let upgraded: AfyaFieldDb | undefined

  // Distinct database name per test so the legacy instance never collides with the `db` singleton.
  beforeEach(() => {
    name = `legacy-${n++}`
  })
  afterEach(async () => {
    upgraded?.close()
    upgraded = undefined
    await Dexie.delete(name)
  })

  async function seedV1() {
    const v1 = new Dexie(name)
    v1.version(1).stores({
      households: 'id, chwId, updatedAt, deleted',
      clients: 'id, householdId, updatedAt, deleted',
      visits: 'id, clientId, updatedAt, deleted',
      outbox: 'opId, entityType, createdAt, nextAttemptAt',
    })
    await v1.table('households').put(household)
    await v1.table('clients').bulkPut([client, { ...client, id: 'orphan-client', householdId: 'missing' }])
    await v1.table('visits').bulkPut([visit, { ...visit, id: 'orphan-visit', clientId: 'orphan-client' }])
    // v1 outbox rows have no chwId.
    const { chwId: _noChwInV1, ...v1Op } = op('op-1', A, '2026-12-30T08:00:01.000Z')
    await v1.table('outbox').put({ ...v1Op, entityType: 'client', entity: { entityType: 'client', data: client } })
    v1.close()
  }

  it('keeps all rows, adds the new tables and backfills chwId through the household', async () => {
    await seedV1()
    upgraded = new AfyaFieldDb(name)
    await upgraded.open()

    expect(await upgraded.households.get(HH)).toEqual(household)
    expect(await upgraded.clients.get(CL)).toEqual({ ...client, chwId: A })
    expect(await upgraded.visits.get(VI)).toEqual({ ...visit, chwId: A })
    expect((await upgraded.outbox.get('op-1'))?.chwId).toBe(A)

    // Unattributable rows are kept but quarantined, not deleted.
    expect((await upgraded.clients.get('orphan-client'))?.chwId).toBe(UNASSIGNED_CHW)
    expect((await upgraded.visits.get('orphan-visit'))?.chwId).toBe(UNASSIGNED_CHW)

    expect(await upgraded.photos.count()).toBe(0)
    expect(await upgraded.meta.count()).toBe(0)
    expect(await upgraded.outboxFor(A).count()).toBe(1)
  })
})

describe('v2 db', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(() => {
    db.close()
  })

  it("returns only one CHW's ops, oldest first, and counts them", async () => {
    await db.outbox.bulkPut([
      op('a-late', A, '2026-12-30T10:00:00.000Z'),
      op('b-1', B, '2026-12-30T09:00:00.000Z'),
      op('a-early', A, '2026-12-30T08:00:00.000Z'),
    ])

    expect((await db.outboxFor(A).toArray()).map((o) => o.opId)).toEqual(['a-early', 'a-late'])
    expect(await db.outboxFor(A).count()).toBe(2)
    expect(await db.outboxFor(B).count()).toBe(1)
    expect(await db.outboxFor('nobody').count()).toBe(0)
    expect(await db.outbox.count()).toBe(3)
  })

  it('round-trips installId and session through meta', async () => {
    const session = { chwId: A, email: 'jane@afyafield.test', token: 'tok', tokenExp: 1_800_000_000 }
    await setMeta('installId', 'install-1')
    await setMeta('session', session)

    expect(await getMeta('installId')).toBe('install-1')
    expect(await getMeta('session')).toEqual(session)
    expect(await getMeta('activeChwId')).toBeUndefined()
    expect(await db.meta.count()).toBe(2)
  })
})
