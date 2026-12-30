import { describe, expect, it } from 'vitest';
import { gateDecision, safeReturnPath } from './gate';

describe('gateDecision', () => {
  it('waits while the session is still being read, on both areas', () => {
    expect(gateDecision(undefined, 'app')).toBe('wait');
    expect(gateDecision(undefined, 'login')).toBe('wait');
  });

  it('lets a signed-in CHW into the app and bounces them off /login', () => {
    expect(gateDecision('chw-1', 'app')).toBe('allow');
    expect(gateDecision('chw-1', 'login')).toBe('to-app');
  });

  it('sends a signed-out visitor to /login and lets them see it', () => {
    expect(gateDecision(null, 'app')).toBe('to-login');
    expect(gateDecision(null, 'login')).toBe('allow');
  });
});

describe('safeReturnPath', () => {
  it('keeps internal deep links', () => {
    expect(safeReturnPath('/households/abc')).toBe('/households/abc');
    expect(safeReturnPath('/households/abc?x=1#top')).toBe('/households/abc?x=1#top');
  });

  it('falls back to / for anything unsafe or pointless', () => {
    expect(safeReturnPath(undefined)).toBe('/');
    expect(safeReturnPath(42)).toBe('/');
    expect(safeReturnPath('https://evil.test')).toBe('/');
    expect(safeReturnPath('//evil.test')).toBe('/');
    expect(safeReturnPath('/\\evil.test')).toBe('/');
    expect(safeReturnPath('/login')).toBe('/');
    expect(safeReturnPath('/login?x=1')).toBe('/');
  });
});
