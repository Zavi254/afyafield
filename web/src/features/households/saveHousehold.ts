import type { Household } from '@afyafield/shared';
import { OwnershipError, ValidationError, type Repo } from '../../db/repo';
import {
  buildHouseholdPatch,
  issuesToFieldErrors,
  toHouseholdInput,
  validateHousehold,
  type HouseholdFieldErrors,
  type HouseholdFormValues,
} from './householdForm';

export type SaveHouseholdOutcome =
  | { status: 'created'; household: Household }
  | { status: 'updated'; household: Household }
  | { status: 'unchanged' }
  | { status: 'invalid'; errors: HouseholdFieldErrors }
  | { status: 'not-found' }
  | { status: 'storage-full' }
  | { status: 'failed' };

export function isStorageFull(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current instanceof Error; depth += 1) {
    if (current.name === 'QuotaExceededError') return true;
    const inner: unknown = 'inner' in current ? current.inner : current.cause;
    current = inner;
  }
  return false;
}

export async function saveHousehold(
  repo: Repo,
  values: HouseholdFormValues,
  existing?: Household,
): Promise<SaveHouseholdOutcome> {
  const errors = validateHousehold(values);
  if (Object.keys(errors).length > 0) return { status: 'invalid', errors };

  const input = toHouseholdInput(values);
  try {
    if (!existing) {
      return { status: 'created', household: await repo.createHousehold(input) };
    }
    const patch = buildHouseholdPatch(existing, input);
    if (Object.keys(patch).length === 0) return { status: 'unchanged' };
    return { status: 'updated', household: await repo.updateHousehold(existing.id, patch) };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: 'invalid', errors: issuesToFieldErrors(error.issues) };
    }
    if (error instanceof OwnershipError) return { status: 'not-found' };
    if (isStorageFull(error)) return { status: 'storage-full' };
    return { status: 'failed' };
  }
}
