import { loginRequestSchema } from '@afyafield/shared';

export interface LoginValues {
  email: string;
  password: string;
}

export type LoginFieldErrors = Partial<Record<keyof LoginValues, string>>;

export function normalizeLogin(values: LoginValues): LoginValues {
  return { email: values.email.trim().toLowerCase(), password: values.password };
}

export function validateLogin(values: LoginValues): LoginFieldErrors {
  const normalized = normalizeLogin(values);
  const errors: LoginFieldErrors = {};

  if (!normalized.email) {
    errors.email = 'Enter your email address';
  } else if (!loginRequestSchema.shape.email.safeParse(normalized.email).success) {
    errors.email = 'Enter a valid email address';
  }

  if (!loginRequestSchema.shape.password.safeParse(normalized.password).success) {
    errors.password = 'Enter your password';
  }

  return errors;
}
