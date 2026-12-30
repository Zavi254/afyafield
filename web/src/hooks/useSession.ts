import { useLiveQuery } from 'dexie-react-hooks';
import { getMeta } from '../db/meta';
import type { Session } from '../db/types';

// undefined = still reading, null = nobody signed in.
export function useActiveChwId(): string | null | undefined {
  return useLiveQuery(async () => (await getMeta('activeChwId')) ?? null, []);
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
