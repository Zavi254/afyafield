import jwt from "jsonwebtoken";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

export interface ChwTokenPayload {
  sub: string;
}

export function signChwToken(chwId: string): string {
  return jwt.sign({ sub: chwId } satisfies ChwTokenPayload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "12h",
  });
}
