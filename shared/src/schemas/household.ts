import { z } from "zod";
import { syncableFields } from "./syncable";

export const householdSchema = z.object({
  ...syncableFields,
  chwId: z.string().uuid(),
  headName: z.string().min(1).max(200),
  village: z.string().min(1).max(200),
  notes: z.string().max(2000).optional(),
});

export type Household = z.infer<typeof householdSchema>;
