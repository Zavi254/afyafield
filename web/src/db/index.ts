import Dexie, { type EntityTable } from 'dexie';
import type { Household, Client, Visit, EntityType, EntityPayload } from '@afyafield/shared';

/**
 * One outbox row per pending sync op. Shape follows the offline-sync skill's
 * invariants: a client-generated opId the server dedupes on, the entity payload
 * being synced, and retry bookkeeping. No read/write logic lives here yet —
 * that's Phase 2 (offline-first for real).
 */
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

    // Schema-only for now: index the fields we'll query/sync on. Record
    // shapes come from @afyafield/shared — never redefined here.
    this.version(1).stores({
      households: 'id, chwId, updatedAt, deleted',
      clients: 'id, householdId, updatedAt, deleted',
      visits: 'id, clientId, updatedAt, deleted',
      outbox: 'opId, entityType, createdAt, nextAttemptAt',
    });
  }
}

export const db = new AfyaFieldDb();
