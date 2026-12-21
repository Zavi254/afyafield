import { z } from "zod";
import { opStatusSchema } from "./sync";

export const processedOpSchema = z.object({
  opId: z.string().uuid(),
  chwId: z.string().uuid(),
  status: opStatusSchema,
  serverSeq: z.number().int().nonnegative(),
  processedAt: z.string().datetime(),
});

export type ProcessedOp = z.infer<typeof processedOpSchema>;
