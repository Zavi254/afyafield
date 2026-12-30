import {
  clientSchema,
  householdSchema,
  visitSchema,
  type Client,
  type Household,
  type Visit,
} from '@afyafield/shared';

const stamped = { id: true, version: true, updatedAt: true, deleted: true } as const;

export const householdCreateSchema = householdSchema.omit({ ...stamped, chwId: true });
export const householdUpdateSchema = householdCreateSchema.partial();

export const clientCreateSchema = clientSchema.omit(stamped);
export const clientUpdateSchema = clientCreateSchema.omit({ householdId: true }).partial();

export const visitCreateSchema = visitSchema.omit({ ...stamped, photoId: true });
export const visitUpdateSchema = visitCreateSchema.omit({ clientId: true }).partial();

type Stamped = 'id' | 'version' | 'updatedAt' | 'deleted';

export type HouseholdCreate = Omit<Household, Stamped | 'chwId'>;
export type HouseholdUpdate = Partial<HouseholdCreate>;
export type ClientCreate = Omit<Client, Stamped>;
export type ClientUpdate = Partial<Omit<ClientCreate, 'householdId'>>;
export type VisitCreate = Omit<Visit, Stamped | 'photoId'>;
export type VisitUpdate = Partial<Omit<VisitCreate, 'clientId'>>;
