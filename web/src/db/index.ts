import Dexie, { type EntityTable } from 'dexie';
import type { Household } from '@afyafield/shared';
import {
  UNASSIGNED_CHW,
  type LocalClient,
  type LocalVisit,
  type MetaRow,
  type OutboxOp,
  type PhotoRecord,
} from './types';

export * from './types';

export class AfyaFieldDb extends Dexie {
  households!: EntityTable<Household, 'id'>;
  clients!: EntityTable<LocalClient, 'id'>;
  visits!: EntityTable<LocalVisit, 'id'>;
  outbox!: EntityTable<OutboxOp, 'opId'>;
  photos!: EntityTable<PhotoRecord, 'id'>;
  meta!: EntityTable<MetaRow, 'key'>;

  constructor(name = 'afyafield') {
    super(name);

    this.version(1).stores({
      households: 'id, chwId, updatedAt, deleted',
      clients: 'id, householdId, updatedAt, deleted',
      visits: 'id, clientId, updatedAt, deleted',
      outbox: 'opId, entityType, createdAt, nextAttemptAt',
    });

    this.version(2)
      .stores({
        clients: 'id, chwId, householdId, updatedAt, deleted',
        visits: 'id, chwId, clientId, updatedAt, deleted',
        outbox: 'opId, entityType, nextAttemptAt, [chwId+createdAt]',
        photos: 'id, visitId',
        meta: 'key',
      })
      .upgrade(async (tx) => {
        const chwByHousehold = new Map<string, string>();
        for (const h of await tx.table<Household>('households').toArray()) {
          chwByHousehold.set(h.id, h.chwId);
        }

        const chwByClient = new Map<string, string>();
        await tx.table<LocalClient>('clients').toCollection().modify((c) => {
          c.chwId = chwByHousehold.get(c.householdId) ?? UNASSIGNED_CHW;
          chwByClient.set(c.id, c.chwId);
        });

        await tx.table<LocalVisit>('visits').toCollection().modify((v) => {
          v.chwId = chwByClient.get(v.clientId) ?? UNASSIGNED_CHW;
        });

        await tx.table<OutboxOp>('outbox').toCollection().modify((op) => {
          const { entityType, data } = op.entity;
          op.chwId =
            (entityType === 'household'
              ? data.chwId
              : entityType === 'client'
                ? chwByHousehold.get(data.householdId)
                : chwByClient.get(data.clientId)) ?? UNASSIGNED_CHW;
        });
      });
  }

  // One CHW's ops, oldest first, via the [chwId+createdAt] index.
  outboxFor(chwId: string) {
    return this.outbox
      .where('[chwId+createdAt]')
      .between([chwId, Dexie.minKey], [chwId, Dexie.maxKey]);
  }
}

export const db = new AfyaFieldDb();
