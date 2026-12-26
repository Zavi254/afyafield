import type { Request, Response } from "express";
import { deviceRegisterRequestSchema } from "@afyafield/shared";
import { prisma } from "../db.js";

export async function registerDevice(req: Request, res: Response): Promise<void> {
  const parsed = deviceRegisterRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const chwId = req.chwId;
  if (!chwId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { installId, label } = parsed.data;

  const device = await prisma.device.upsert({
    where: { installId },
    create: { installId },
    update: {},
  });

  const session = await prisma.deviceSession.upsert({
    where: { deviceId_chwId: { deviceId: device.id, chwId } },
    create: { deviceId: device.id, chwId, label },
    update: { label, lastSeenAt: new Date() },
  });

  res.status(200).json({
    device: { id: device.id, installId: device.installId },
    session: {
      id: session.id,
      chwId: session.chwId,
      label: session.label,
      registeredAt: session.registeredAt,
      lastSeenAt: session.lastSeenAt,
    },
  });
}
