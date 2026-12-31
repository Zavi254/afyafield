import { describe, expect, it } from 'vitest';
import { ageLabel, ageWords, todayIso } from './age';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12, 0, 0);

describe('ageLabel', () => {
  it('shows whole years for 5 and over', () => {
    expect(ageLabel('1997-03-10', at(2026, 12, 12))).toBe('29 y');
    expect(ageLabel('2021-12-12', at(2026, 12, 12))).toBe('5 y');
    expect(ageLabel('2021-12-13', at(2026, 12, 12))).toBe('4 y 11 m');
  });

  it('shows years and months under 5', () => {
    expect(ageLabel('2024-09-15', at(2026, 12, 20))).toBe('2 y 3 m');
    expect(ageLabel('2025-12-12', at(2026, 12, 12))).toBe('1 y 0 m');
  });

  it('shows months under a year and days under a month', () => {
    expect(ageLabel('2026-05-12', at(2026, 12, 12))).toBe('7 m');
    expect(ageLabel('2026-12-01', at(2026, 12, 12))).toBe('11 d');
    expect(ageLabel('2026-12-12', at(2026, 12, 12))).toBe('0 d');
  });

  it('does not complete a month until the day of month is reached', () => {
    expect(ageLabel('2026-10-13', at(2026, 12, 12))).toBe('1 m');
    expect(ageLabel('2026-10-12', at(2026, 12, 12))).toBe('2 m');
  });

  it('handles month-end birthdays', () => {
    expect(ageLabel('2024-01-31', at(2024, 2, 29))).toBe('29 d');
    expect(ageLabel('2024-01-31', at(2024, 3, 31))).toBe('2 m');
  });

  it('handles leap-day birthdays', () => {
    expect(ageLabel('2020-02-29', at(2021, 2, 28))).toBe('11 m');
    expect(ageLabel('2020-02-29', at(2021, 3, 1))).toBe('1 y 0 m');
    expect(ageLabel('2020-02-29', at(2024, 2, 29))).toBe('4 y 0 m');
    expect(ageLabel('2000-02-29', at(2026, 2, 28))).toBe('25 y');
  });

  it('never goes negative for a future date of birth, and ignores garbage', () => {
    expect(ageLabel('2027-01-01', at(2026, 12, 12))).toBe('0 d');
    expect(ageLabel('not a date', at(2026, 12, 12))).toBe('');
  });
});

describe('ageWords', () => {
  it('spells the age out for screen readers', () => {
    expect(ageWords('2024-09-15', at(2026, 12, 20))).toBe('2 years');
    expect(ageWords('2025-12-12', at(2026, 12, 12))).toBe('1 year');
    expect(ageWords('2026-05-12', at(2026, 12, 12))).toBe('7 months');
    expect(ageWords('2026-12-11', at(2026, 12, 12))).toBe('1 day');
  });
});

describe('todayIso', () => {
  it('formats the local date with padding', () => {
    expect(todayIso(at(2026, 1, 5))).toBe('2026-01-05');
  });
});
