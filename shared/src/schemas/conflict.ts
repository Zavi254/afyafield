import { z } from "zod";
import { entityPayloadSchema } from "./sync";

export const conflictResolutionSchema = z.enum(["keep_server", "keep_mine", "merged"]);

export const conflictSchema = z.object({
  id: z.string().uuid(),
  chwId: z.string().uuid(),
  opId: z.string().uuid(),
  clientEntity: entityPayloadSchema,
  serverEntity: entityPayloadSchema,
  createdAt: z.string().datetime(),
  resolvedAt: z.string().datetime().optional(),
  resolution: conflictResolutionSchema.optional(),
});

export const resolveConflictRequestSchema = z.object({
  resolution: conflictResolutionSchema,
  mergedEntity: entityPayloadSchema.optional(),
});

export type ConflictResolution = z.infer<typeof conflictResolutionSchema>;
export type Conflict = z.infer<typeof conflictSchema>;
export type ResolveConflictRequest = z.infer<typeof resolveConflictRequestSchema>;
