import { useLiveQuery } from 'dexie-react-hooks';
import { repoFor } from '../db/repo';

export function usePendingCount(chwId: string | null | undefined): number {
  return useLiveQuery(() => (chwId ? repoFor(chwId).pendingCount() : 0), [chwId], 0);
}
