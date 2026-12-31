import type { Visit } from '@afyafield/shared';
import { OwnershipError, ValidationError, type Repo } from '../../db/repo';
import { isStorageFull } from '../households/saveHousehold';
import {
  buildVisitPatch,
  issuesToFieldErrors,
  toVisitMeasurements,
  validateVisit,
  type VisitFieldErrors,
  type VisitFormValues,
} from './visitForm';

export type SaveVisitOutcome =
  | { status: 'created'; visit: Visit }
  | { status: 'updated'; visit: Visit }
  | { status: 'unchanged' }
  | { status: 'invalid'; errors: VisitFieldErrors }
  | { status: 'not-found' }
  | { status: 'storage-full' }
  | { status: 'failed' };

export type VisitTarget = { clientId: string; visitedAt: string } | { existing: Visit };

export async function saveVisit(
  repo: Repo,
  values: VisitFormValues,
  target: VisitTarget,
): Promise<SaveVisitOutcome> {
  const errors = validateVisit(values);
  const measurements = toVisitMeasurements(values);
  if (Object.keys(errors).length > 0 || !measurements) return { status: 'invalid', errors };

  try {
    if ('clientId' in target) {
      const visit = await repo.createVisit({
        clientId: target.clientId,
        visitedAt: target.visitedAt,
        ...measurements,
      });
      return { status: 'created', visit };
    }
    const patch = buildVisitPatch(target.existing, measurements);
    if (Object.keys(patch).length === 0) return { status: 'unchanged' };
    return { status: 'updated', visit: await repo.updateVisit(target.existing.id, patch) };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: 'invalid', errors: issuesToFieldErrors(error.issues) };
    }
    if (error instanceof OwnershipError) return { status: 'not-found' };
    if (isStorageFull(error)) return { status: 'storage-full' };
    return { status: 'failed' };
  }
}
