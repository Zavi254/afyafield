import { z } from "zod";

export const syncableFields = {
  id: z.string().uuid(),
  version: z.number().int().nonnegative(),
  updatedAt: z.string().datetime(),
  deleted: z.boolean(),
};

export const syncableSchema = z.object(syncableFields);
export type Syncable = z.infer<typeof syncableSchema>;
