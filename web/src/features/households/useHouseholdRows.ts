import { useLiveQuery } from 'dexie-react-hooks';
import { repoFor } from '../../db/repo';
import { buildHouseholdRows, type HouseholdRow } from './householdList';

export function useHouseholdRows(chwId: string | null | undefined): HouseholdRow[] | undefined {
  return useLiveQuery(
    async () => {
      if (!chwId) return undefined;
      const repo = repoFor(chwId);
      const [households, counts] = await Promise.all([
        repo.listHouseholds(),
        repo.clientCountsByHousehold(),
      ]);
      return buildHouseholdRows(households, counts);
    },
    [chwId],
  );
}
