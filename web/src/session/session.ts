import type { LoginSuccess } from '../api/auth';
import { db } from '../db';
import { deleteMeta, getMeta, setMeta } from '../db/meta';
import { UNASSIGNED_CHW } from '../db/types';
import { decodeTokenExp } from './token';

export async function getActiveChwId(): Promise<string | null> {
  const id = await getMeta('activeChwId');
  return id && id !== UNASSIGNED_CHW ? id : null;
}

export async function signIn({ token, chw }: LoginSuccess): Promise<void> {
  if (!chw.id || chw.id === UNASSIGNED_CHW) throw new Error('Cannot sign in without a CHW id');

  await db.transaction('rw', db.meta, async () => {
    await setMeta('session', {
      chwId: chw.id,
      email: chw.email,
      token,
      tokenExp: decodeTokenExp(token),
    });
    await setMeta('activeChwId', chw.id);
  });
}

export async function signOut(): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    await deleteMeta('activeChwId');
    await deleteMeta('session');
  });
}
