import { describe, expect, it } from 'vitest';
import { decodeTokenExp } from './token';

function jwtWith(claims: unknown): string {
  const encode = (value: unknown) =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.not-a-real-signature`;
}

describe('decodeTokenExp', () => {
  it('reads exp from the payload without verifying anything', () => {
    expect(decodeTokenExp(jwtWith({ sub: 'x', exp: 1_900_000_000 }))).toBe(1_900_000_000);
  });

  it('returns null when exp is absent or not a number', () => {
    expect(decodeTokenExp(jwtWith({ sub: 'x' }))).toBeNull();
    expect(decodeTokenExp(jwtWith({ exp: '1900000000' }))).toBeNull();
    expect(decodeTokenExp(jwtWith(null))).toBeNull();
  });

  it('returns null for undecodable tokens', () => {
    expect(decodeTokenExp('')).toBeNull();
    expect(decodeTokenExp('no-dots')).toBeNull();
    expect(decodeTokenExp('a.%%%.c')).toBeNull();
    expect(decodeTokenExp(`a.${btoa('not json')}.c`)).toBeNull();
  });
});
