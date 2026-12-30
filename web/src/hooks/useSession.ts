import { useLiveQuery } from 'dexie-react-hooks';
import { getMeta } from '../db/meta';
import type { Session } from '../db/types';
import { getActiveChwId } from '../session/session';

export function useActiveChwId(): string | null | undefined {
  return useLiveQuery(getActiveChwId, []);
}

export function useActiveSession(): Session | null | undefined {
  return useLiveQuery(async () => {
    const [chwId, session] = await Promise.all([getMeta('activeChwId'), getMeta('session')]);
    return chwId && session?.chwId === chwId ? session : null;
  }, []);
}

export function useLastSyncAt(): string | undefined {
  return useLiveQuery(() => getMeta('lastSyncAt'), []);
}
