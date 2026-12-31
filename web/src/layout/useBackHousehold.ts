import { useLiveQuery } from 'dexie-react-hooks';
import { repoFor } from '../db/repo';
import type { BackVia } from './routeHandle';

export function useBackHousehold(
  via: BackVia | undefined,
  recordId: string | undefined,
  chwId: string | null | undefined,
): string | undefined {
  return useLiveQuery(async () => {
    if (!via || !recordId || !chwId) return undefined;
    const repo = repoFor(chwId);
    if (via === 'client') return (await repo.getClient(recordId))?.householdId;
    const visit = await repo.getVisit(recordId);
    return visit ? (await repo.getClient(visit.clientId))?.householdId : undefined;
  }, [via, recordId, chwId]);
}
