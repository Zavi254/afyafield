import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from './index'
import { ValidationError, repoFor } from './repo'

const A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02'
const B = '9e5c8b63-2d4f-4a72-b1c3-4dae6f8a2b03'
const hh = { headName: 'Amina', village: 'Kibera' }
const cl = (householdId: string) => ({
  householdId,
  type: 'child' as const,
  name: 'Baby',
  dateOfBirth: '2025-01-01',
  sex: 'female' as const,
})
const vi_ = (clientId: string) => ({
  clientId,
  visitedAt: '2026-12-30T09:00:00.000Z',
  weightKg: 7.5,
  dangerSigns: ['none' as const],
})

async function snapshot() {
  return {
    h: await db.households.toArray(),
    c: await db.clients.toArray(),
    v: await db.visits.toArray(),
    o: await db.outbox.toArray(),
  }
}

async function seed() {
  const r = repoFor(A)
  const h = await r.createHousehold(hh)
  const c = await r.createClient(cl(h.id))
  const v = await r.createVisit(vi_(c.id))
  return { r, h, c, v }
}

type Write = (ids: { h: string; c: string; v: string }) => Promise<unknown>
const writes: Record<string, Write> = {
  createHousehold: () => repoFor(A).createHousehold(hh),
  updateHousehold: ({ h }) => repoFor(A).updateHousehold(h, { village: 'X' }),
  createClient: ({ h }) => repoFor(A).createClient(cl(h)),
  updateClient: ({ c }) => repoFor(A).updateClient(c, { name: 'X' }),
  createVisit: ({ c }) => repoFor(A).createVisit(vi_(c)),
  updateVisit: ({ v }) => repoFor(A).updateVisit(v, { notes: 'X' }),
}

describe('QA: atomicity at every failure point of all six writes', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    db.close()
  })

  describe.each(Object.keys(writes))('%s', (name) => {
    it('rolls back when the outbox write is rejected (after the record write)', async () => {
      const { h, c, v } = await seed()
      const before = await snapshot()
      vi.spyOn(db.outbox, 'add').mockRejectedValueOnce(new Error('boom'))
      await expect(writes[name]({ h: h.id, c: c.id, v: v.id })).rejects.toThrow('boom')
      expect(await snapshot()).toEqual(before)
    })

    it('rolls back when something throws AFTER both writes succeeded', async () => {
      const { h, c, v } = await seed()
      const before = await snapshot()
      const real = db.outbox.add.bind(db.outbox)
      vi.spyOn(db.outbox, 'add').mockImplementationOnce(((...args: Parameters<typeof real>) =>
        real(...args).then(() => {
          throw new Error('late')
        })) as never)
      await expect(writes[name]({ h: h.id, c: c.id, v: v.id })).rejects.toThrow('late')
      expect(await snapshot()).toEqual(before)
    })

    it('leaves nothing behind when makeOp (randomUUID for the opId) throws', async () => {
      const { h, c, v } = await seed()
      const before = await snapshot()
      const real = crypto.randomUUID.bind(crypto)
      let calls = 0
      const isCreate = name.startsWith('create')
      vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
        calls++
        // creates call randomUUID twice (record id, then opId); updates once (opId)
        if (calls === (isCreate ? 2 : 1)) throw new Error('no entropy')
        return real()
      })
      await expect(writes[name]({ h: h.id, c: c.id, v: v.id })).rejects.toThrow('no entropy')
      expect(await snapshot()).toEqual(before)
    })
  })

  it('rolls back when the record write itself is rejected (create paths)', async () => {
    const { h, c } = await seed()
    const before = await snapshot()
    vi.spyOn(db.clients, 'add').mockRejectedValueOnce(new Error('rec'))
    await expect(repoFor(A).createClient(cl(h.id))).rejects.toThrow('rec')
    vi.spyOn(db.visits, 'add').mockRejectedValueOnce(new Error('rec'))
    await expect(repoFor(A).createVisit(vi_(c.id))).rejects.toThrow('rec')
    expect(await snapshot()).toEqual(before)
  })
})

describe('QA: isolation and smuggling', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    db.close()
  })

  it('cannot create a household for another CHW via chwId/extra/proto keys', async () => {
    const evil = JSON.parse(
      `{"headName":"x","village":"y","chwId":"${B}","id":"${B}","version":9,"deleted":true,"__proto__":{"chwId":"${B}"},"constructor":{"x":1}}`,
    )
    const rec = await repoFor(A).createHousehold(evil)
    expect(rec).toMatchObject({ chwId: A, version: 0, deleted: false })
    expect(rec.id).not.toBe(B)
    expect(await repoFor(B).listHouseholds()).toEqual([])
    expect((await db.outbox.toArray())[0]).toMatchObject({ chwId: A, baseVersion: 0 })
  })

  it('cannot smuggle id/version/deleted/updatedAt/chwId/photoId through create or patch', async () => {
    const { r, h, c, v } = await seed()
    const smug = { id: B, version: 99, deleted: true, updatedAt: '1999-01-01T00:00:00.000Z', chwId: B, photoId: B }
    const h2 = await r.updateHousehold(h.id, { ...smug, village: 'Z' } as never)
    const c2 = await r.updateClient(c.id, { ...smug, name: 'Z' } as never)
    const v2 = await r.updateVisit(v.id, { ...smug, notes: 'Z' } as never)
    for (const x of [h2, c2, v2]) {
      expect(x).toMatchObject({ version: 0, deleted: false })
      expect(x.updatedAt).not.toBe(smug.updatedAt)
    }
    expect(h2.chwId).toBe(A)
    expect(c2.chwId).toBe(A)
    expect(v2.chwId).toBe(A)
    expect(v2.photoId).toBeUndefined()
    expect(h2.id).toBe(h.id)
    const c3 = await r.createClient({ ...cl(h.id), ...smug } as never)
    const v3 = await r.createVisit({ ...vi_(c.id), ...smug } as never)
    expect(c3).toMatchObject({ version: 0, deleted: false, chwId: A })
    expect(v3).toMatchObject({ version: 0, deleted: false, chwId: A })
    expect(v3.photoId).toBeUndefined()
  })

  it('a patch cannot re-parent a client or visit (householdId/clientId ignored)', async () => {
    const { r, h, c, v } = await seed()
    const other = await r.createHousehold(hh)
    const c2 = await r.updateClient(c.id, { householdId: other.id, name: 'M' } as never)
    expect(c2.householdId).toBe(h.id)
    const v2 = await r.updateVisit(v.id, { clientId: B } as never)
    expect(v2.clientId).toBe(c.id)
  })

  it('repoFor rejects only ""; a non-UUID chwId fails at write time', async () => {
    await expect(repoFor('not-a-uuid').createHousehold(hh)).rejects.toThrow()
    expect(await db.households.count()).toBe(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('quarantined rows (chwId "") are invisible to any CHW and cannot be written to', async () => {
    await db.clients.put({
      id: '3a2d2a1f-6b64-4d1f-8e63-8a1b2e2c7b02', householdId: '2f1c1f0e-5a53-4c0e-9d52-7f0a1d1b6a01',
      type: 'child', name: 'q', dateOfBirth: '2025-01-01', sex: 'male', version: 0,
      updatedAt: '2026-12-30T08:00:00.000Z', deleted: false, chwId: '',
    })
    const r = repoFor(A)
    expect(await r.getClient('3a2d2a1f-6b64-4d1f-8e63-8a1b2e2c7b02')).toBeUndefined()
    expect(await r.listClients('2f1c1f0e-5a53-4c0e-9d52-7f0a1d1b6a01')).toEqual([])
    await expect(r.updateClient('3a2d2a1f-6b64-4d1f-8e63-8a1b2e2c7b02', { name: 'x' })).rejects.toThrow()
  })
})

describe('QA: validation boundaries', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(() => db.close())

  it.each([
    ['weight 0', { weightKg: 0 }],
    ['weight negative', { weightKg: -1 }],
    ['weight 300.01', { weightKg: 300.01 }],
    ['weight NaN', { weightKg: NaN }],
    ['weight Infinity', { weightKg: Infinity }],
    ['weight string', { weightKg: '7' }],
    ['muac 0', { muacCm: 0 }],
    ['muac 50.1', { muacCm: 50.1 }],
    ['unknown danger sign', { dangerSigns: ['plague'] }],
    ['empty danger signs', { dangerSigns: [] }],
    ['visitedAt invalid', { visitedAt: '2026-13-45T00:00:00Z' }],
    ['visitedAt date only', { visitedAt: '2026-12-30' }],
    ['notes 2001 chars', { notes: 'x'.repeat(2001) }],
    ['gps lat 91', { gps: { lat: 91, lng: 0 } }],
    ['gps lng NaN', { gps: { lat: 0, lng: NaN } }],
  ])('visit create rejects %s and writes nothing', async (_n, bad) => {
    const { c } = await seed()
    const before = await snapshot()
    await expect(repoFor(A).createVisit({ ...vi_(c.id), ...bad } as never)).rejects.toBeInstanceOf(ValidationError)
    expect(await snapshot()).toEqual(before)
  })

  it('accepts exact boundaries (300 kg, 50 cm, 2000 chars, 200-char names, lat/lng extremes)', async () => {
    const { r, h, c } = await seed()
    await r.createVisit({ ...vi_(c.id), weightKg: 300, muacCm: 50, notes: 'x'.repeat(2000), gps: { lat: -90, lng: 180 } })
    await r.createHousehold({ headName: 'x'.repeat(200), village: 'y'.repeat(200) })
    await expect(r.createHousehold({ headName: 'x'.repeat(201), village: 'y' })).rejects.toBeInstanceOf(ValidationError)
    expect(h).toBeDefined()
  })

  it('rejects impossible calendar dates for dateOfBirth', async () => {
    const { h } = await seed()
    await expect(repoFor(A).createClient({ ...cl(h.id), dateOfBirth: '2025-02-30' })).rejects.toBeInstanceOf(ValidationError)
  })

  it('patch with null is rejected as ValidationError and writes nothing', async () => {
    const { h } = await seed()
    const before = await snapshot()
    await expect(repoFor(A).updateHousehold(h.id, { notes: null } as never)).rejects.toBeInstanceOf(ValidationError)
    expect(await snapshot()).toEqual(before)
  })

  it('patch { village: undefined } is rejected with the typed ValidationError', async () => {
    const { h } = await seed()
    const before = await snapshot()
    await expect(repoFor(A).updateHousehold(h.id, { village: undefined })).rejects.toBeInstanceOf(ValidationError)
    expect(await snapshot()).toEqual(before)
  })
})

describe('QA: outbox ordering', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(() => {
    vi.useRealTimers()
    db.close()
  })

  it('ops written in the same millisecond drain in write order', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-30T08:00:00.000Z'))
    const r = repoFor(A)
    const h = await r.createHousehold(hh)
    for (let i = 0; i < 20; i++) await r.updateHousehold(h.id, { notes: `n${i}` })
    const drained = await db.outboxFor(A).toArray()
    const notes = drained.map((o) => (o.entity.data as { notes?: string }).notes ?? 'create')
    expect(notes).toEqual(['create', ...Array.from({ length: 20 }, (_, i) => `n${i}`)])
  })

  it('ops drain in write order even if the device clock steps backwards', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const r = repoFor(A)
    vi.setSystemTime(new Date('2026-12-30T08:05:00.000Z'))
    const h = await r.createHousehold(hh)
    vi.setSystemTime(new Date('2026-12-30T08:00:00.000Z'))
    await r.updateHousehold(h.id, { notes: 'later write, earlier clock' })
    const drained = await db.outboxFor(A).toArray()
    expect(drained.map((o) => o.entityType)).toEqual(['household', 'household'])
    expect((drained[1].entity.data as { notes?: string }).notes).toBe('later write, earlier clock')
  })
})

describe('QA: update semantics', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(() => {
    vi.useRealTimers()
    db.close()
  })

  it('explicitly passing undefined for an optional field clears it and queues one op', async () => {
    const { r, h } = await seed()
    await r.updateHousehold(h.id, { notes: 'hello' })
    const before = await db.outbox.count()
    const cleared = await r.updateHousehold(h.id, { notes: undefined })
    expect(cleared.notes).toBeUndefined()
    expect(await db.outbox.count()).toBe(before + 1)
  })

  it('an empty patch is a no-op: returns the record, writes no record and no op', async () => {
    const { r, h, c, v } = await seed()
    const before = await snapshot()
    expect(await r.updateHousehold(h.id, {})).toEqual(h)
    expect(await r.updateClient(c.id, {})).toEqual(c)
    expect(await r.updateVisit(v.id, {})).toEqual(v)
    expect(await snapshot()).toEqual(before)
  })

  it('an empty patch on a record the CHW cannot see still fails the ownership check', async () => {
    const { h } = await seed()
    await expect(repoFor(B).updateHousehold(h.id, {})).rejects.toThrow('not found')
  })

  it('updatedAt never goes backwards when the clock steps back', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-30T08:05:00.000Z'))
    const r = repoFor(A)
    const h = await r.createHousehold(hh)
    vi.setSystemTime(new Date('2026-12-30T08:00:00.000Z'))
    const edited = await r.updateHousehold(h.id, { village: 'Z' })
    expect(edited.updatedAt).toBe('2026-12-30T08:05:00.000Z')
    vi.setSystemTime(new Date('2026-12-30T09:00:00.000Z'))
    expect((await r.updateHousehold(h.id, { village: 'Y' })).updatedAt).toBe('2026-12-30T09:00:00.000Z')
  })

  it('seq is strictly increasing across CHWs and a rolled-back write does not consume one', async () => {
    const a = repoFor(A)
    const b = repoFor(B)
    await a.createHousehold(hh)
    await expect(a.createHousehold({ headName: '', village: 'x' })).rejects.toBeInstanceOf(ValidationError)
    vi.spyOn(db.outbox, 'add').mockRejectedValueOnce(new Error('boom'))
    await expect(b.createHousehold(hh)).rejects.toThrow('boom')
    vi.restoreAllMocks()
    await b.createHousehold(hh)
    await a.createHousehold(hh)
    const seqs = (await db.outbox.orderBy('opId').toArray()).map((o) => o.seq).sort((x, y) => x - y)
    expect(seqs).toEqual([1, 2, 3])
  })

  it('concurrent writes get distinct seqs', async () => {
    const r = repoFor(A)
    await Promise.all(Array.from({ length: 10 }, () => r.createHousehold(hh)))
    const seqs = (await db.outboxFor(A).toArray()).map((o) => o.seq)
    expect(seqs).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })
})
