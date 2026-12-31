import { describe, expect, it } from 'vitest';
import { matchesSearch, normalizeSearch } from './search';

describe('normalizeSearch', () => {
  it('lowercases, trims, collapses whitespace and strips diacritics', () => {
    expect(normalizeSearch('  GRACE \t  Wanjirú ')).toBe('grace wanjiru');
  });
});

describe('matchesSearch', () => {
  it('matches everything for an empty or whitespace-only term', () => {
    expect(matchesSearch('', 'Grace Wanjiru', 'Karatina')).toBe(true);
    expect(matchesSearch('   ', 'Grace Wanjiru', 'Karatina')).toBe(true);
  });

  it('is case-insensitive and trims the term', () => {
    expect(matchesSearch('  grace ', 'Grace Wanjiru', 'Karatina')).toBe(true);
    expect(matchesSearch('KARATINA', 'Grace Wanjiru', 'Karatina')).toBe(true);
  });

  it('matches the head name or the village', () => {
    expect(matchesSearch('wanj', 'Grace Wanjiru', 'Karatina')).toBe(true);
    expect(matchesSearch('karat', 'Grace Wanjiru', 'Karatina')).toBe(true);
    expect(matchesSearch('nyeri', 'Grace Wanjiru', 'Karatina')).toBe(false);
  });

  it('requires every word, across name and village', () => {
    expect(matchesSearch('grace karatina', 'Grace Wanjiru', 'Karatina')).toBe(true);
    expect(matchesSearch('grace nyeri', 'Grace Wanjiru', 'Karatina')).toBe(false);
  });

  it('ignores diacritics on either side', () => {
    expect(matchesSearch('wanjiru', 'Grace Wanjirú', 'Karatina')).toBe(true);
    expect(matchesSearch('wanjirú', 'Grace Wanjiru', 'Karatina')).toBe(true);
  });
});
