// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db';
import { repoFor } from '../db/repo';
import { usePendingCount } from './usePendingCount';

const CHW_A = '8d4b7a52-1c3e-4f61-a0b2-3c9d5e7f1a02';
const CHW_B = '5a1e9c34-7b2d-4e80-b6f1-0d3c8a9e2b13';

describe('usePendingCount', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    db.close();
  });

  it('is 0 when no CHW is active', () => {
    const { result } = renderHook(() => usePendingCount(null));
    expect(result.current).toBe(0);
  });

  it('counts only the given CHW and ignores other CHWs ops', async () => {
    await repoFor(CHW_A).createHousehold({ headName: 'Grace Wanjiru', village: 'Karatina' });
    await repoFor(CHW_A).createHousehold({ headName: 'Wanjiru Kamau', village: 'Kiambu' });
    await repoFor(CHW_B).createHousehold({ headName: 'Beatrice Muthoni', village: 'Othaya' });

    const a = renderHook(() => usePendingCount(CHW_A));
    const b = renderHook(() => usePendingCount(CHW_B));

    await waitFor(() => expect(a.result.current).toBe(2));
    await waitFor(() => expect(b.result.current).toBe(1));
  });

  it('updates live after a repo write', async () => {
    const { result } = renderHook(() => usePendingCount(CHW_A));
    await waitFor(() => expect(result.current).toBe(0));

    await repoFor(CHW_A).createHousehold({ headName: 'Grace Wanjiru', village: 'Karatina' });

    await waitFor(() => expect(result.current).toBe(1));
  });
});
