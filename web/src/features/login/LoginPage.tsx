import { PasswordInput, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import classes from './LoginPage.module.css';
import { LoginNotice } from './LoginNotice';
import { normalizeLogin, validateLogin, type LoginValues } from './loginValidation';
import { useLogin } from './useLogin';

interface LoginPageProps {
  loggedOut?: boolean;
}

function useSignalFound(online: boolean): boolean {
  const [previous, setPrevious] = useState(online);
  const [found, setFound] = useState(false);

  if (online !== previous) {
    setPrevious(online);
    setFound(online);
  }

  return found;
}

const initialValues: LoginValues = { email: '', password: '' };

export function LoginPage({ loggedOut = false }: LoginPageProps) {
  const online = useOnlineStatus();
  const signalFound = useSignalFound(online);
  const { submitting, failure, submit, reset } = useLogin();
  const [passwordVisible, { toggle: togglePassword }] = useDisclosure(false);
  const [submitted, setSubmitted] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const form = useForm({
    initialValues,
    validate: validateLogin,
    transformValues: normalizeLogin,
  });

  useEffect(() => {
    if (!online) reset();
  }, [online, reset]);

  const wrongCredentials =
    online && (failure?.kind === 'invalid-credentials' || failure?.kind === 'invalid-request');

  const handleSubmit = async (values: LoginValues) => {
    if (!online) return;
    const outcome = await submit(values.email, values.password);
    if (outcome === 'invalid-credentials' || outcome === 'invalid-request') {
      form.setFieldValue('password', '');
      passwordRef.current?.focus();
    }
  };

  const handleInvalid = (errors: Record<string, unknown>) => {
    setSubmitted(true);
    if (errors.email) emailRef.current?.focus();
    else passwordRef.current?.focus();
  };

  const emailProps = form.getInputProps('email');
  const passwordProps = form.getInputProps('password');
  const validateOnBlur = (field: keyof LoginValues) => {
    if (submitted) form.validateField(field);
  };

  return (
    <div className={classes.frame}>
      <main className={classes.main}>
        <header className={classes.brand}>
          <h1 className={classes.wordmark}>AfyaField</h1>
          <p className={classes.subtitle}>Sign in to log your visits.</p>
        </header>

        <LoginNotice
          online={online}
          signalFound={signalFound}
          failure={failure}
          loggedOut={loggedOut}
        />

        <form
          className={classes.form}
          noValidate
          onSubmit={(event) => form.onSubmit(handleSubmit, handleInvalid)(event)}
        >
          <TextInput
            {...emailProps}
            onBlur={() => validateOnBlur('email')}
            ref={emailRef}
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            readOnly={submitting}
            error={wrongCredentials ? true : emailProps.error}
            classNames={{ root: classes.field }}
          />
          <PasswordInput
            {...passwordProps}
            onBlur={() => validateOnBlur('password')}
            ref={passwordRef}
            label="Password"
            autoComplete="current-password"
            readOnly={submitting}
            error={wrongCredentials ? true : passwordProps.error}
            visible={passwordVisible}
            onVisibilityChange={togglePassword}
            visibilityToggleIcon={({ reveal }) =>
              reveal ? <IconEyeOff size={22} aria-hidden /> : <IconEye size={22} aria-hidden />
            }
            visibilityToggleButtonProps={{
              'aria-label': passwordVisible ? 'Hide password' : 'Show password',
            }}
            classNames={{ root: classes.field }}
          />
          <PrimaryButton
            type="submit"
            h={56}
            className={classes.submit}
            loading={submitting}
            disabled={!online}
          >
            {online ? 'Sign in' : 'Waiting for signal...'}
          </PrimaryButton>
        </form>
      </main>

      <p className={classes.footer}>
        Signing in needs signal, once. After that AfyaField works with no signal.
      </p>
    </div>
  );
}
