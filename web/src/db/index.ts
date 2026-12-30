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

    this.version(3)
      .stores({
        outbox: 'opId, entityType, nextAttemptAt, [chwId+seq]',
      })
      .upgrade(async (tx) => {
        const outbox = tx.table<OutboxOp>('outbox');
        const ops = await outbox.toArray();
        const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
        ops.sort((a, b) => cmp(a.createdAt, b.createdAt) || cmp(a.opId, b.opId));
        let seq = 0;
        for (const op of ops) {
          seq += 1;
          await outbox.update(op.opId, { seq });
        }
        if (seq > 0) await tx.table<MetaRow>('meta').put({ key: 'outboxSeq', value: seq });
      });
  }

  // One CHW's ops, oldest first (insertion order, never the clock), via the [chwId+seq] index.
  outboxFor(chwId: string) {
    return this.outbox
      .where('[chwId+seq]')
      .between([chwId, Dexie.minKey], [chwId, Dexie.maxKey]);
  }
}

export const db = new AfyaFieldDb();
