import "dotenv/config";
import argon2 from "argon2";
import { prisma } from "../src/db.js";

// Synthetic demo CHW for local dev/testing only — never real PII.
// Demo credentials (plaintext password shown here since this is fake data):
//   email:    demo.chw@afyafield.test
//   password: AfyaDemo!2026
const DEMO_EMAIL = "demo.chw@afyafield.test";
const DEMO_PASSWORD = "AfyaDemo!2026";

async function main() {
  const passwordHash = await argon2.hash(DEMO_PASSWORD);

  const chw = await prisma.chw.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      email: DEMO_EMAIL,
      passwordHash,
    },
  });

  console.log(`Seeded demo CHW: ${chw.email} (id: ${chw.id})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
