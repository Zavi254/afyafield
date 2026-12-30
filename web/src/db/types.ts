import type { Client, EntityPayload, EntityType, Visit } from '@afyafield/shared';

export type LocalClient = Client & { chwId: string };
export type LocalVisit = Visit & { chwId: string };

export const UNASSIGNED_CHW = '';

export interface OutboxOp {
  opId: string;
  chwId: string;
  entityType: EntityType;
  entity: EntityPayload;
  seq: number;
  baseVersion: number;
  createdAt: string;
  attempts: number;
  nextAttemptAt: string;
}

export interface PhotoRecord {
  id: string;
  visitId: string;
  blob: Blob;
  byteSize: number;
  createdAt: string;
}

export interface Session {
  chwId: string;
  email: string;
  token: string;
  tokenExp: number | null;
}

export interface MetaValues {
  installId: string;
  activeChwId: string;
  session: Session;
  lastSyncAt: string;
  outboxSeq: number;
}
export type MetaKey = keyof MetaValues;

export type MetaRow = { [K in MetaKey]: { key: K; value: MetaValues[K] } }[MetaKey];
