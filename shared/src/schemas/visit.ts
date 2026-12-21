import { z } from "zod";
import { syncableFields } from "./syncable";

export const dangerSignSchema = z.enum([
  "none",
  "severe_wasting",
  "bilateral_edema",
  "unable_to_feed",
  "convulsions",
  "fever",
]);

export const gpsSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const visitSchema = z.object({
  ...syncableFields,
  clientId: z.string().uuid(),
  visitedAt: z.string().datetime(),
  weightKg: z.number().positive().max(300),
  muacCm: z.number().positive().max(50).optional(),
  dangerSigns: z.array(dangerSignSchema).min(1),
  photoId: z.string().uuid().optional(),
  gps: gpsSchema.optional(),
  notes: z.string().max(2000).optional(),
});

export type DangerSign = z.infer<typeof dangerSignSchema>;
export type Gps = z.infer<typeof gpsSchema>;
export type Visit = z.infer<typeof visitSchema>;
