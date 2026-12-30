import { describe, expect, it } from 'vitest';
import {
  formatLastSync,
  formatStorageUsed,
  initialsFromEmail,
  recordsLabel,
  statusClusterLabel,
} from './format';

describe('initialsFromEmail', () => {
  it('uses the first letter of the first two name parts', () => {
    expect(initialsFromEmail('amina.wanjiku@afyafield.org')).toBe('AW');
    expect(initialsFromEmail('amina_wanjiku+demo@x.test')).toBe('AW');
  });

  it('uses two letters of a single-part name', () => {
    expect(initialsFromEmail('amina@x.test')).toBe('AM');
  });

  it('falls back to ? when nothing usable is there', () => {
    expect(initialsFromEmail(undefined)).toBe('?');
    expect(initialsFromEmail('123@x.test')).toBe('?');
  });
});

describe('labels', () => {
  it('pluralises records', () => {
    expect(recordsLabel(0)).toBe('0 records');
    expect(recordsLabel(1)).toBe('1 record');
    expect(recordsLabel(3)).toBe('3 records');
  });

  it('builds the header cluster aria-label', () => {
    expect(statusClusterLabel(false, 3)).toBe('Sync status: Offline, 3 pending records');
    expect(statusClusterLabel(true, 1)).toBe('Sync status: Online, 1 pending record');
  });
});

describe('storage and last sync', () => {
  it('rounds storage to whole MB and handles tiny usage', () => {
    expect(formatStorageUsed(48.4 * 1024 * 1024)).toBe('about 48 MB used');
    expect(formatStorageUsed(200 * 1024)).toBe('less than 1 MB used');
  });

  it('shows Never for a missing or invalid last sync', () => {
    expect(formatLastSync(undefined)).toBe('Never');
    expect(formatLastSync('not a date')).toBe('Never');
    expect(formatLastSync('2026-12-30T10:15:00.000Z')).not.toBe('Never');
  });
});
