import { useCallback, useRef, useState } from 'react';
import { login, type LoginError } from '../../api/auth';
import { signIn } from '../../session/session';

export type LoginFailure = LoginError | 'storage';

export interface LoginFailureState {
  kind: LoginFailure;
  attempt: number;
}

export type LoginOutcome = 'signed-in' | 'busy' | LoginFailure;

export function useLogin() {
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<LoginFailureState | null>(null);
  const inFlight = useRef(false);
  const attempts = useRef(0);

  const submit = useCallback(async (email: string, password: string): Promise<LoginOutcome> => {
    if (inFlight.current) return 'busy';
    inFlight.current = true;
    attempts.current += 1;
    setSubmitting(true);
    setFailure(null);

    try {
      const result = await login(email, password);
      if (!result.ok) {
        setFailure({ kind: result.error, attempt: attempts.current });
        return result.error;
      }
      try {
        await signIn(result.value);
      } catch {
        setFailure({ kind: 'storage', attempt: attempts.current });
        return 'storage';
      }
      return 'signed-in';
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }, []);

  const reset = useCallback(() => setFailure(null), []);

  return { submitting, failure, submit, reset };
}
