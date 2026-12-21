import { z } from "zod";
import { householdSchema } from "./household";
import { clientSchema } from "./client";
import { visitSchema } from "./visit";

export const entityTypeSchema = z.enum(["household", "client", "visit"]);

export const entityPayloadSchema = z.discriminatedUnion("entityType", [
  z.object({ entityType: z.literal("household"), data: householdSchema }),
  z.object({ entityType: z.literal("client"), data: clientSchema }),
  z.object({ entityType: z.literal("visit"), data: visitSchema }),
]);

export const syncOpSchema = z.object({
  opId: z.string().uuid(),
  baseVersion: z.number().int().nonnegative(),
  entity: entityPayloadSchema,
});

export const syncPushRequestSchema = z.object({
  ops: z.array(syncOpSchema).min(1).max(500),
});

export const opStatusSchema = z.enum(["applied", "duplicate", "conflict"]);

export const syncOpResultSchema = z.object({
  opId: z.string().uuid(),
  status: opStatusSchema,
  version: z.number().int().nonnegative(),
  serverSeq: z.number().int().nonnegative(),
  serverEntity: entityPayloadSchema.optional(),
});

export const syncPushResponseSchema = z.object({
  results: z.array(syncOpResultSchema),
  serverCursor: z.number().int().nonnegative(),
});

export const syncPullQuerySchema = z.object({
  since: z.number().int().nonnegative().default(0),
  limit: z.number().int().positive().max(500).default(200),
});

export const syncPullResponseSchema = z.object({
  entities: z.array(entityPayloadSchema.and(z.object({ serverSeq: z.number().int().nonnegative() }))),
  nextCursor: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});

export type EntityType = z.infer<typeof entityTypeSchema>;
export type EntityPayload = z.infer<typeof entityPayloadSchema>;
export type SyncOp = z.infer<typeof syncOpSchema>;
export type SyncPushRequest = z.infer<typeof syncPushRequestSchema>;
export type OpStatus = z.infer<typeof opStatusSchema>;
export type SyncOpResult = z.infer<typeof syncOpResultSchema>;
export type SyncPushResponse = z.infer<typeof syncPushResponseSchema>;
export type SyncPullQuery = z.infer<typeof syncPullQuerySchema>;
export type SyncPullResponse = z.infer<typeof syncPullResponseSchema>;
