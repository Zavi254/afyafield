import { repoFor } from '../db/repo';
import { signIn } from '../session/session';

// Synthetic identities for manual verification only. Never real people.
export const DEMO_CHWS = {
  a: { chwId: '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02', email: 'amina.wanjiku@example.test' },
  b: { chwId: '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13', email: 'beatrice.muthoni@example.test' },
} as const;

export type DemoChw = keyof typeof DEMO_CHWS;

const DEMO_HOUSEHOLDS = [
  { headName: 'Grace Wanjiru', village: 'Karatina' },
  { headName: 'Wanjiru Kamau', village: 'Kiambu' },
] as const;

export async function activateDemoChw(which: DemoChw): Promise<void> {
  const { chwId, email } = DEMO_CHWS[which];
  await signIn({ token: 'dev-only-not-a-real-token', chw: { id: chwId, email } });
}

export async function seedDemoHouseholds(which: DemoChw): Promise<void> {
  const repo = repoFor(DEMO_CHWS[which].chwId);
  for (const household of DEMO_HOUSEHOLDS) await repo.createHousehold(household);
}

export async function addDemoHousehold(which: DemoChw): Promise<void> {
  const repo = repoFor(DEMO_CHWS[which].chwId);
  const n = (await repo.listHouseholds()).length + 1;
  await repo.createHousehold({ headName: `Demo Household ${n}`, village: 'Karatina' });
}
