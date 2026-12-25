import Dexie, { type EntityTable } from 'dexie';
import type { Household, Client, Visit, EntityType, EntityPayload } from '@afyafield/shared';


export interface OutboxOp {
  opId: string;
  entityType: EntityType;
  entity: EntityPayload;
  baseVersion: number;
  createdAt: string;
  attempts: number;
  nextAttemptAt: string;
}

class AfyaFieldDb extends Dexie {
  households!: EntityTable<Household, 'id'>;
  clients!: EntityTable<Client, 'id'>;
  visits!: EntityTable<Visit, 'id'>;
  outbox!: EntityTable<OutboxOp, 'opId'>;

  constructor() {
    super('afyafield');

    this.version(1).stores({
      households: 'id, chwId, updatedAt, deleted',
      clients: 'id, householdId, updatedAt, deleted',
      visits: 'id, clientId, updatedAt, deleted',
      outbox: 'opId, entityType, createdAt, nextAttemptAt',
    });
  }
}

export const db = new AfyaFieldDb();
