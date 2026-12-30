import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Household } from '@afyafield/shared'
import { db } from './index'

describe('db', () => {
  // Fresh database per test: drop everything, then reopen.
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  afterEach(() => {
    db.close()
  })

  it('writes a household and reads it back', async () => {
    const household: Household = {
      id: '2f1c1f0e-5a53-4c0e-9d52-7f0a1d1b6a01',
      version: 1,
      updatedAt: '2026-12-30T08:00:00.000Z',
      deleted: false,
      chwId: '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02',
      headName: 'Amina Wanjiru',
      village: 'Kibera',
    }

    await db.households.put(household)

    expect(await db.households.get(household.id)).toEqual(household)
    expect(await db.households.count()).toBe(1)
  })
})
