import type { Request, Response } from "express";
import argon2 from "argon2";
import { loginRequestSchema } from "@afyafield/shared";
import { prisma } from "../db.js";
import { signChwToken } from "../lib/jwt.js";

// Verified against when no Chw matches, so a nonexistent email takes the same
// argon2 cost as a wrong password and doesn't leak via response timing.
const DUMMY_HASH = await argon2.hash("not-a-real-password");

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { email, password } = parsed.data;

  const chw = await prisma.chw.findUnique({ where: { email } });

  const passwordValid = await argon2.verify(chw?.passwordHash ?? DUMMY_HASH, password);
  if (!chw || !passwordValid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = signChwToken(chw.id);

  res.json({
    token,
    chw: { id: chw.id, email: chw.email },
  });
}
