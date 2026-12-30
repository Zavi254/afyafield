import { db } from './index';
import { getMeta, setMeta } from './meta';

// Read-then-write in one rw transaction: IndexedDB serialises it across tabs, so only one id is ever stored.
export function ensureInstallId(): Promise<string> {
  return db.transaction('rw', db.meta, async () => {
    const existing = await getMeta('installId');
    if (existing) return existing;
    const id = crypto.randomUUID();
    await setMeta('installId', id);
    return id;
  });
}
