import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { entityPayloadSchema } from '@afyafield/shared'
import { db } from './index'
import { setMeta } from './meta'
import { OwnershipError, ValidationError, activeRepo, repoFor } from './repo'

const A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02'
const B = '9e5c8b63-2d4f-4a72-b1c3-4dae6f8a2b03'

const hhInput = { headName: 'Amina Wanjiru', village: 'Kibera' }
const clientInput = (householdId: string) => ({
  householdId,
  type: 'child' as const,
  name: 'Baby',
  dateOfBirth: '2025-01-01',
  sex: 'female' as const,
})
const visitInput = (clientId: string, visitedAt = '2026-12-30T09:00:00.000Z') => ({
  clientId,
  visitedAt,
  weightKg: 7.5,
  dangerSigns: ['none' as const],
})

async function counts() {
  return {
    households: await db.households.count(),
    clients: await db.clients.count(),
    visits: await db.visits.count(),
    outbox: await db.outbox.count(),
  }
}

async function seedChain(chwId: string) {
  const repo = repoFor(chwId)
  const h = await repo.createHousehold(hhInput)
  const c = await repo.createClient(clientInput(h.id))
  const v = await repo.createVisit(visitInput(c.id))
  return { h, c, v }
}

describe('repo write path', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    db.close()
  })

  it('one create writes exactly one record and one op', async () => {
    const h = await repoFor(A).createHousehold(hhInput)

    expect(await counts()).toEqual({ households: 1, clients: 0, visits: 0, outbox: 1 })
    expect(h).toMatchObject({ chwId: A, version: 0, deleted: false })
    const [op] = await db.outbox.toArray()
    expect(op).toMatchObject({ chwId: A, entityType: 'household', baseVersion: 0, attempts: 0 })
    expect(op.nextAttemptAt).toBe(op.createdAt)
  })

  it('op payloads validate against the shared schema and carry no local chwId', async () => {
    const { h, c, v } = await seedChain(A)

    const ops = await db.outbox.toArray()
    expect(ops).toHaveLength(3)
    for (const op of ops) expect(entityPayloadSchema.safeParse(op.entity).success).toBe(true)

    const byType = Object.fromEntries(ops.map((o) => [o.entityType, o.entity.data]))
    expect(byType.household).toMatchObject({ id: h.id, chwId: A })
    expect(byType.client).not.toHaveProperty('chwId')
    expect(byType.visit).not.toHaveProperty('chwId')
    expect(await db.clients.get(c.id)).toHaveProperty('chwId', A)
    expect(await db.visits.get(v.id)).toHaveProperty('chwId', A)
  })

  it('an edit appends an op with the current version as baseVersion and never bumps version', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-30T08:00:00.000Z'))
    const repo = repoFor(A)
    const h = await repo.createHousehold(hhInput)

    vi.setSystemTime(new Date('2026-12-30T08:05:00.000Z'))
    const edited = await repo.updateHousehold(h.id, { village: 'Mathare' })

    expect(edited.version).toBe(0)
    expect(edited.village).toBe('Mathare')
    expect(edited.headName).toBe(hhInput.headName)
    expect(edited.updatedAt > h.updatedAt).toBe(true)
    expect((await db.households.get(h.id))?.version).toBe(0)

    const ops = await db.outboxFor(A).toArray()
    expect(ops.map((o) => o.baseVersion)).toEqual([0, 0])
    expect(new Set(ops.map((o) => o.opId)).size).toBe(2)
  })

  it('edit uses the record version as baseVersion when it is above zero', async () => {
    const repo = repoFor(A)
    const h = await repo.createHousehold(hhInput)
    await db.households.update(h.id, { version: 3 })

    await repo.updateHousehold(h.id, { village: 'Mathare' })

    const ops = await db.outboxFor(A).toArray()
    expect(ops.map((o) => o.baseVersion).sort()).toEqual([0, 3])
    expect((await db.households.get(h.id))?.version).toBe(3)
  })

  it('client and visit edits also append one op each, chwId stripped', async () => {
    const repo = repoFor(A)
    const { c, v } = await seedChain(A)

    await repo.updateClient(c.id, { name: 'Baby Two' })
    await repo.updateVisit(v.id, { notes: 'ok', weightKg: 8 })

    expect((await counts()).outbox).toBe(5)
    expect((await repo.getClient(c.id))?.name).toBe('Baby Two')
    expect((await repo.getVisit(v.id))?.weightKg).toBe(8)
    for (const op of await db.outbox.toArray()) {
      expect(entityPayloadSchema.safeParse(op.entity).success).toBe(true)
    }
  })

  it('opIds are unique across many writes', async () => {
    const repo = repoFor(A)
    const h = await repo.createHousehold(hhInput)
    for (let i = 0; i < 25; i++) await repo.updateHousehold(h.id, { notes: `n${i}` })

    const ops = await db.outbox.toArray()
    expect(ops).toHaveLength(26)
    expect(new Set(ops.map((o) => o.opId)).size).toBe(26)
  })

  it('rejects invalid input with a typed error and writes nothing', async () => {
    const repo = repoFor(A)
    const h = await repo.createHousehold(hhInput)
    const before = await counts()

    await expect(repo.createHousehold({ headName: '', village: 'x' })).rejects.toBeInstanceOf(ValidationError)
    await expect(repo.createClient({ ...clientInput(h.id), dateOfBirth: 'nope' })).rejects.toBeInstanceOf(
      ValidationError,
    )
    await expect(repo.createVisit({ ...visitInput(h.id), dangerSigns: [] })).rejects.toBeInstanceOf(
      ValidationError,
    )
    await expect(repo.updateHousehold(h.id, { village: '' })).rejects.toBeInstanceOf(ValidationError)

    expect(await counts()).toEqual(before)
  })
})

describe('repo per-CHW scoping', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    db.close()
  })

  it("B cannot list or get A's rows; B's pending count excludes A's ops", async () => {
    const { h, c, v } = await seedChain(A)
    const b = repoFor(B)

    expect(await b.listHouseholds()).toEqual([])
    expect(await b.listClients(h.id)).toEqual([])
    expect(await b.listVisits(c.id)).toEqual([])
    expect(await b.getHousehold(h.id)).toBeUndefined()
    expect(await b.getClient(c.id)).toBeUndefined()
    expect(await b.getVisit(v.id)).toBeUndefined()
    expect(await b.pendingCount()).toBe(0)

    expect(await repoFor(A).pendingCount()).toBe(3)
    expect(await db.outbox.count()).toBe(3)
  })

  it('switching the acting CHW deletes nothing', async () => {
    await seedChain(A)
    await seedChain(B)
    const before = await counts()

    await setMeta('activeChwId', B)
    const active = await activeRepo()
    expect(active?.chwId).toBe(B)
    await setMeta('activeChwId', A)

    expect(await counts()).toEqual(before)
    expect(await repoFor(A).listHouseholds()).toHaveLength(1)
    expect(await repoFor(B).listHouseholds()).toHaveLength(1)
    expect(await repoFor(A).pendingCount()).toBe(3)
    expect(await repoFor(B).pendingCount()).toBe(3)
  })

  it("B cannot update A's records or attach children to them, even with valid ids", async () => {
    const { h, c, v } = await seedChain(A)
    const b = repoFor(B)
    const before = await counts()
    const snapshot = await db.households.get(h.id)

    await expect(b.updateHousehold(h.id, { village: 'Hacked' })).rejects.toBeInstanceOf(OwnershipError)
    await expect(b.updateClient(c.id, { name: 'Hacked' })).rejects.toBeInstanceOf(OwnershipError)
    await expect(b.updateVisit(v.id, { notes: 'Hacked' })).rejects.toBeInstanceOf(OwnershipError)
    await expect(b.createClient(clientInput(h.id))).rejects.toBeInstanceOf(OwnershipError)
    await expect(b.createVisit(visitInput(c.id))).rejects.toBeInstanceOf(OwnershipError)

    expect(await counts()).toEqual(before)
    expect(await db.households.get(h.id)).toEqual(snapshot)
  })

  it('does not return or accept soft-deleted rows', async () => {
    const { h, c } = await seedChain(A)
    const repo = repoFor(A)
    await db.households.update(h.id, { deleted: true })

    expect(await repo.listHouseholds()).toEqual([])
    expect(await repo.getHousehold(h.id)).toBeUndefined()
    await expect(repo.createClient(clientInput(h.id))).rejects.toBeInstanceOf(OwnershipError)

    await db.clients.update(c.id, { deleted: true })
    expect(await repo.listClients(h.id)).toEqual([])
  })

  it('refuses an empty chwId (the quarantine bucket)', () => {
    expect(() => repoFor('')).toThrow(OwnershipError)
  })

  it('sorts visits newest first', async () => {
    const repo = repoFor(A)
    const h = await repo.createHousehold(hhInput)
    const c = await repo.createClient(clientInput(h.id))
    await repo.createVisit(visitInput(c.id, '2026-12-01T09:00:00.000Z'))
    await repo.createVisit(visitInput(c.id, '2026-12-20T09:00:00.000Z'))

    const visits = await repo.listVisits(c.id)
    expect(visits.map((v) => v.visitedAt)).toEqual(['2026-12-20T09:00:00.000Z', '2026-12-01T09:00:00.000Z'])
  })
})

describe('repo atomicity', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    db.close()
  })

  it('a failed outbox add rolls back the record on create', async () => {
    const { h, c } = await seedChain(A)
    const before = await counts()
    vi.spyOn(db.outbox, 'add').mockRejectedValueOnce(new Error('disk full'))

    await expect(repoFor(A).createHousehold(hhInput)).rejects.toThrow('disk full')

    expect(await counts()).toEqual(before)
    expect(await db.households.get(h.id)).toBeDefined()
    expect(await db.clients.get(c.id)).toBeDefined()
  })

  it('a failed outbox add rolls back the record on update', async () => {
    const { c } = await seedChain(A)
    const before = await counts()
    vi.spyOn(db.outbox, 'add').mockRejectedValueOnce(new Error('disk full'))

    await expect(repoFor(A).updateClient(c.id, { name: 'Changed' })).rejects.toThrow('disk full')

    expect(await counts()).toEqual(before)
    expect((await db.clients.get(c.id))?.name).toBe('Baby')
  })
})
