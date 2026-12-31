import { useLiveQuery } from 'dexie-react-hooks';
import { repoFor } from '../../db/repo';
import { recentVillages } from './householdList';

export function useRecentVillages(chwId: string): string[] {
  return useLiveQuery(async () => recentVillages(await repoFor(chwId).listHouseholds()), [chwId], []);
}
