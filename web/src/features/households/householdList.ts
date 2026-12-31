import type { Household } from '@afyafield/shared';
import { matchesSearch, normalizeSearch } from '../../lib/search';

export interface HouseholdRow {
  id: string;
  headName: string;
  village: string;
  clientCount: number;
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

export function buildHouseholdRows(
  households: readonly Household[],
  clientCounts: ReadonlyMap<string, number>,
): HouseholdRow[] {
  return households
    .filter((h) => !h.deleted)
    .map((h) => ({
      id: h.id,
      headName: h.headName,
      village: h.village,
      clientCount: clientCounts.get(h.id) ?? 0,
    }))
    .sort(
      (a, b) =>
        collator.compare(a.headName, b.headName) ||
        collator.compare(a.village, b.village) ||
        (a.id < b.id ? -1 : 1),
    );
}

export function filterHouseholdRows(rows: readonly HouseholdRow[], term: string): HouseholdRow[] {
  return rows.filter((row) => matchesSearch(term, row.headName, row.village));
}

// Distinct villages (ignoring case and accents), most recently used first, showing the latest spelling.
export function recentVillages(households: readonly Household[]): string[] {
  const newestFirst = households
    .filter((h) => !h.deleted && h.village.trim() !== '')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  const seen = new Set<string>();
  const villages: string[] = [];
  for (const { village } of newestFirst) {
    const key = normalizeSearch(village);
    if (seen.has(key)) continue;
    seen.add(key);
    villages.push(village);
  }
  return villages;
}
