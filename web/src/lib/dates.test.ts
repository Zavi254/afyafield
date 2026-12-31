import { describe, expect, it } from 'vitest';
import { formatDayMonth, formatVisitDateTime, visitTimeLabel } from './dates';

const local = new Date(2026, 11, 12, 14, 5).toISOString();

describe('dates', () => {
  it('formats in local time with padded parts', () => {
    expect(formatVisitDateTime(local)).toBe('12 Dec 2026, 14:05');
    expect(formatDayMonth(new Date(2026, 0, 5, 9).toISOString())).toBe('05 Jan');
  });

  it('labels same-day visits as Today', () => {
    expect(visitTimeLabel(local, new Date(2026, 11, 12, 20))).toBe('Today, 14:05');
    expect(visitTimeLabel(local, new Date(2026, 11, 13, 8))).toBe('12 Dec 2026, 14:05');
  });

  it('returns empty text for an invalid date', () => {
    expect(formatVisitDateTime('nope')).toBe('');
  });
});
