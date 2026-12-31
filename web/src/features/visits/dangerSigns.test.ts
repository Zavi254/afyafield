import { describe, expect, it } from 'vitest';
import {
  DANGER_SIGN_LABELS,
  DANGER_SIGN_ORDER,
  dangerSignNames,
  normaliseDangerSigns,
  sameDangerSigns,
  selectedSummary,
  toggleDangerSign,
} from './dangerSigns';

describe('toggleDangerSign', () => {
  it('ticking none clears everything else', () => {
    expect(toggleDangerSign(['fever', 'convulsions'], 'none', true)).toEqual(['none']);
  });

  it('ticking another sign clears none', () => {
    expect(toggleDangerSign(['none'], 'fever', true)).toEqual(['fever']);
  });

  it('keeps several real signs in display order', () => {
    expect(toggleDangerSign(['fever'], 'severe_wasting', true)).toEqual(['severe_wasting', 'fever']);
  });

  it('unticking removes only that sign and can leave nothing selected', () => {
    expect(toggleDangerSign(['severe_wasting', 'fever'], 'fever', false)).toEqual(['severe_wasting']);
    expect(toggleDangerSign(['fever'], 'fever', false)).toEqual([]);
    expect(toggleDangerSign(['none'], 'none', false)).toEqual([]);
  });

  it('does not duplicate a sign that is ticked twice', () => {
    expect(toggleDangerSign(['fever'], 'fever', true)).toEqual(['fever']);
  });
});

describe('normaliseDangerSigns', () => {
  it('drops none when real signs are present, dedupes and orders', () => {
    expect(normaliseDangerSigns(['none', 'fever', 'fever', 'convulsions'])).toEqual([
      'convulsions',
      'fever',
    ]);
  });

  it('keeps a lone none and returns empty for nothing', () => {
    expect(normaliseDangerSigns(['none', 'none'])).toEqual(['none']);
    expect(normaliseDangerSigns([])).toEqual([]);
  });
});

describe('labels and summaries', () => {
  it('has a label for every shared enum value', () => {
    for (const sign of DANGER_SIGN_ORDER) expect(DANGER_SIGN_LABELS[sign]).toBeTruthy();
  });

  it('formats the selected summary and names', () => {
    expect(selectedSummary(['fever'])).toBe('Selected: Fever');
    expect(selectedSummary(['convulsions', 'fever'])).toBe('Selected: Convulsions, Fever');
    expect(selectedSummary([])).toBe('');
    expect(dangerSignNames(['bilateral_edema'])).toBe('Swelling of both feet');
  });

  it('compares sets ignoring order', () => {
    expect(sameDangerSigns(['fever', 'convulsions'], ['convulsions', 'fever'])).toBe(true);
    expect(sameDangerSigns(['fever'], ['none'])).toBe(false);
  });
});
