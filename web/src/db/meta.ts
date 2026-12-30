import { db } from './index';
import type { MetaKey, MetaRow, MetaValues } from './types';

export async function getMeta<K extends MetaKey>(key: K): Promise<MetaValues[K] | undefined> {
  const row = await db.meta.get(key);
  return row?.value as MetaValues[K] | undefined; // setMeta guarantees the key->value pairing
}

export async function setMeta<K extends MetaKey>(key: K, value: MetaValues[K]): Promise<void> {
  await db.meta.put({ key, value } as MetaRow); // a union row can't be built from a generic K
}

export async function deleteMeta(key: MetaKey): Promise<void> {
  await db.meta.delete(key);
}
