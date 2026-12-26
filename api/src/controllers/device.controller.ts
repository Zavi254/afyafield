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

  const { deviceId, label } = parsed.data;

  const existing = await prisma.device.findUnique({ where: { deviceId } });
  if (existing && existing.chwId !== chwId) {
    // deviceId is globally unique, not per-CHW, so a plain upsert could let
    // one CHW silently take over another CHW's device row. Treat it as a
    // conflict instead of leaking or mutating another CHW's data.
    res.status(409).json({ error: "Device is already registered to a different account" });
    return;
  }

  const device = await prisma.device.upsert({
    where: { deviceId },
    create: { deviceId, label, chwId },
    update: { label, lastSeenAt: new Date() },
  });

  res.status(200).json({
    id: device.id,
    deviceId: device.deviceId,
    label: device.label,
    registeredAt: device.registeredAt,
  });
}
