import { describe, expect, it } from 'vitest';
import { normalizeLogin, validateLogin } from './loginValidation';

describe('normalizeLogin', () => {
  it('trims and lowercases the email but leaves the password untouched', () => {
    expect(normalizeLogin({ email: '  Demo.CHW@AfyaField.test ', password: ' Pa ss ' })).toEqual({
      email: 'demo.chw@afyafield.test',
      password: ' Pa ss ',
    });
  });
});

describe('validateLogin', () => {
  it('accepts a normal login, including messy email casing and spaces', () => {
    expect(validateLogin({ email: ' Demo.Chw@afyafield.test ', password: 'x' })).toEqual({});
  });

  it('asks for each missing field with the spec copy', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Enter your email address',
      password: 'Enter your password',
    });
    expect(validateLogin({ email: '   ', password: 'x' })).toEqual({
      email: 'Enter your email address',
    });
  });

  it('flags a malformed email separately from a missing one', () => {
    expect(validateLogin({ email: 'amina', password: 'x' })).toEqual({
      email: 'Enter a valid email address',
    });
  });

  it('does not trim the password', () => {
    expect(validateLogin({ email: 'a@b.test', password: '   ' })).toEqual({});
  });
});
