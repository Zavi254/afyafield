import { z } from "zod";

export const deviceRegisterRequestSchema = z.object({
  installId: z.string().min(1),
  label: z.string().min(1).optional(),
});
export type DeviceRegisterRequest = z.infer<typeof deviceRegisterRequestSchema>;
