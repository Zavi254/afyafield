import { z } from "zod";
import { syncableFields } from "./syncable";

export const clientTypeSchema = z.enum(["mother", "child"]);

export const clientSchema = z.object({
  ...syncableFields,
  householdId: z.string().uuid(),
  type: clientTypeSchema,
  name: z.string().min(1).max(200),
  dateOfBirth: z.string().date(),
  sex: z.enum(["female", "male"]),
});

export type ClientType = z.infer<typeof clientTypeSchema>;
export type Client = z.infer<typeof clientSchema>;
