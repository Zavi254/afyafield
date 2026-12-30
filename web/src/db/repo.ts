import {
  clientSchema,
  entityPayloadSchema,
  householdSchema,
  visitSchema,
  type EntityPayload,
  type Household,
} from '@afyafield/shared';
import { db } from './index';
import type { LocalClient, LocalVisit, OutboxOp } from './types';
import { OwnershipError, ValidationError, type ValidationIssue } from './errors';
import {
  clientCreateSchema,
  clientUpdateSchema,
  householdCreateSchema,
  householdUpdateSchema,
  visitCreateSchema,
  visitUpdateSchema,
  type ClientCreate,
  type ClientUpdate,
  type HouseholdCreate,
  type HouseholdUpdate,
  type VisitCreate,
  type VisitUpdate,
} from './inputs';
import { getMeta } from './meta';

export { OwnershipError, ValidationError } from './errors';

interface Parser<T> {
  safeParse(
    input: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: readonly ValidationIssue[] } };
}

function validate<T>(schema: Parser<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ValidationError(result.error.issues);
  return result.data;
}

function makeOp(chwId: string, entity: EntityPayload, baseVersion: number, now: string): OutboxOp {
  return {
    opId: crypto.randomUUID(),
    chwId,
    entityType: entity.entityType,
    entity,
    baseVersion,
    createdAt: now,
    attempts: 0,
    nextAttemptAt: now,
  };
}

// Parsing through the shared payload schema also strips the local-only chwId column.
function payload(entityType: EntityPayload['entityType'], data: unknown): EntityPayload {
  return entityPayloadSchema.parse({ entityType, data });
}

function owned<T extends { chwId: string; deleted: boolean }>(
  row: T | undefined,
  chwId: string,
  what: string,
): T {
  if (!row || row.deleted || row.chwId !== chwId) throw new OwnershipError(what);
  return row;
}

function visibleTo<T extends { chwId: string; deleted: boolean }>(row: T | undefined, chwId: string) {
  return row && !row.deleted && row.chwId === chwId ? row : undefined;
}

export function repoFor(chwId: string) {
  if (!chwId) throw new OwnershipError('A non-empty chwId');

  return {
    chwId,

    async createHousehold(input: HouseholdCreate): Promise<Household> {
      const data = validate(householdCreateSchema, input);
      const now = new Date().toISOString();
      const record = householdSchema.parse({
        ...data,
        id: crypto.randomUUID(),
        chwId,
        version: 0,
        updatedAt: now,
        deleted: false,
      });
      await db.transaction('rw', db.households, db.clients, db.visits, db.outbox, async () => {
        await db.households.add(record);
        await db.outbox.add(makeOp(chwId, payload('household', record), 0, now));
      });
      return record;
    },

    async updateHousehold(id: string, patch: HouseholdUpdate): Promise<Household> {
      const data = validate(householdUpdateSchema, patch);
      const now = new Date().toISOString();
      return db.transaction('rw', db.households, db.clients, db.visits, db.outbox, async () => {
        const existing = owned(await db.households.get(id), chwId, 'Household');
        const next = householdSchema.parse({ ...existing, ...data, updatedAt: now });
        await db.households.put(next);
        await db.outbox.add(makeOp(chwId, payload('household', next), existing.version, now));
        return next;
      });
    },

    async createClient(input: ClientCreate): Promise<LocalClient> {
      const data = validate(clientCreateSchema, input);
      const now = new Date().toISOString();
      const record: LocalClient = {
        ...clientSchema.parse({
          ...data,
          id: crypto.randomUUID(),
          version: 0,
          updatedAt: now,
          deleted: false,
        }),
        chwId,
      };
      await db.transaction('rw', db.households, db.clients, db.visits, db.outbox, async () => {
        owned(await db.households.get(record.householdId), chwId, 'Household');
        await db.clients.add(record);
        await db.outbox.add(makeOp(chwId, payload('client', record), 0, now));
      });
      return record;
    },

    async updateClient(id: string, patch: ClientUpdate): Promise<LocalClient> {
      const data = validate(clientUpdateSchema, patch);
      const now = new Date().toISOString();
      return db.transaction('rw', db.households, db.clients, db.visits, db.outbox, async () => {
        const existing = owned(await db.clients.get(id), chwId, 'Client');
        const next: LocalClient = {
          ...clientSchema.parse({ ...existing, ...data, updatedAt: now }),
          chwId,
        };
        await db.clients.put(next);
        await db.outbox.add(makeOp(chwId, payload('client', next), existing.version, now));
        return next;
      });
    },

    async createVisit(input: VisitCreate): Promise<LocalVisit> {
      const data = validate(visitCreateSchema, input);
      const now = new Date().toISOString();
      const record: LocalVisit = {
        ...visitSchema.parse({
          ...data,
          id: crypto.randomUUID(),
          version: 0,
          updatedAt: now,
          deleted: false,
        }),
        chwId,
      };
      await db.transaction('rw', db.households, db.clients, db.visits, db.outbox, async () => {
        owned(await db.clients.get(record.clientId), chwId, 'Client');
        await db.visits.add(record);
        await db.outbox.add(makeOp(chwId, payload('visit', record), 0, now));
      });
      return record;
    },

    async updateVisit(id: string, patch: VisitUpdate): Promise<LocalVisit> {
      const data = validate(visitUpdateSchema, patch);
      const now = new Date().toISOString();
      return db.transaction('rw', db.households, db.clients, db.visits, db.outbox, async () => {
        const existing = owned(await db.visits.get(id), chwId, 'Visit');
        const next: LocalVisit = {
          ...visitSchema.parse({ ...existing, ...data, updatedAt: now }),
          chwId,
        };
        await db.visits.put(next);
        await db.outbox.add(makeOp(chwId, payload('visit', next), existing.version, now));
        return next;
      });
    },

    async listHouseholds(): Promise<Household[]> {
      const rows = await db.households
        .where('chwId')
        .equals(chwId)
        .filter((h) => !h.deleted)
        .toArray();
      return rows.sort((a, b) => a.headName.localeCompare(b.headName));
    },

    async listClients(householdId: string): Promise<LocalClient[]> {
      const rows = await db.clients
        .where('householdId')
        .equals(householdId)
        .filter((c) => c.chwId === chwId && !c.deleted)
        .toArray();
      return rows.sort((a, b) => a.name.localeCompare(b.name));
    },

    async listVisits(clientId: string): Promise<LocalVisit[]> {
      const rows = await db.visits
        .where('clientId')
        .equals(clientId)
        .filter((v) => v.chwId === chwId && !v.deleted)
        .toArray();
      return rows.sort((a, b) => b.visitedAt.localeCompare(a.visitedAt));
    },

    async getHousehold(id: string): Promise<Household | undefined> {
      return visibleTo(await db.households.get(id), chwId);
    },

    async getClient(id: string): Promise<LocalClient | undefined> {
      return visibleTo(await db.clients.get(id), chwId);
    },

    async getVisit(id: string): Promise<LocalVisit | undefined> {
      return visibleTo(await db.visits.get(id), chwId);
    },

    pendingCount(): Promise<number> {
      return db.outboxFor(chwId).count();
    },
  };
}

export type Repo = ReturnType<typeof repoFor>;

export async function activeRepo(): Promise<Repo | undefined> {
  const chwId = await getMeta('activeChwId');
  return chwId ? repoFor(chwId) : undefined;
}
