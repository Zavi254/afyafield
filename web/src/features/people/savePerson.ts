import type { Client } from '@afyafield/shared';
import { OwnershipError, ValidationError, type Repo } from '../../db/repo';
import { isStorageFull } from '../households/saveHousehold';
import {
  buildPersonPatch,
  issuesToFieldErrors,
  toPersonInput,
  validatePerson,
  type PersonFieldErrors,
  type PersonFormValues,
} from './personForm';

export type SavePersonOutcome =
  | { status: 'created'; client: Client }
  | { status: 'updated'; client: Client }
  | { status: 'unchanged' }
  | { status: 'invalid'; errors: PersonFieldErrors }
  | { status: 'not-found' }
  | { status: 'storage-full' }
  | { status: 'failed' };

export type PersonTarget = { householdId: string } | { existing: Client };

export async function savePerson(
  repo: Repo,
  values: PersonFormValues,
  target: PersonTarget,
  today?: string,
): Promise<SavePersonOutcome> {
  const errors = validatePerson(values, today);
  if (Object.keys(errors).length > 0) return { status: 'invalid', errors };

  const input = toPersonInput(values);
  try {
    if ('householdId' in target) {
      const client = await repo.createClient({ ...input, householdId: target.householdId });
      return { status: 'created', client };
    }
    const patch = buildPersonPatch(target.existing, input);
    if (Object.keys(patch).length === 0) return { status: 'unchanged' };
    return { status: 'updated', client: await repo.updateClient(target.existing.id, patch) };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: 'invalid', errors: issuesToFieldErrors(error.issues) };
    }
    if (error instanceof OwnershipError) return { status: 'not-found' };
    if (isStorageFull(error)) return { status: 'storage-full' };
    return { status: 'failed' };
  }
}
