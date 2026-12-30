import { IconCloudOff } from '@tabler/icons-react';
import { Banner } from '../../components/Banner';
import type { LoginFailureState } from './useLogin';

interface LoginNoticeProps {
  online: boolean;
  signalFound: boolean;
  failure: LoginFailureState | null;
  loggedOut: boolean;
}

function FailureNotice({ failure }: { failure: LoginFailureState }) {
  switch (failure.kind) {
    case 'invalid-credentials':
    case 'invalid-request':
      return (
        <Banner tone="error" solid>
          Email or password is wrong - Check them and try again.
        </Banner>
      );
    case 'network':
      return (
        <Banner tone="error" solid icon={<IconCloudOff size={24} aria-hidden />}>
          Couldn&apos;t reach the server - Your signal may be weak. Try again in a moment.
        </Banner>
      );
    case 'rate-limited':
      return (
        <Banner tone="error" solid>
          Too many tries - Wait a minute, then try again.
        </Banner>
      );
    case 'storage':
      return (
        <Banner tone="error" solid>
          Couldn&apos;t save your sign-in on this phone - Free up space and try again.
        </Banner>
      );
    case 'server':
    case 'bad-response':
      return (
        <Banner tone="error" solid>
          Something went wrong on our side - Please try again in a few minutes. Your saved records
          are safe.
        </Banner>
      );
  }
}

export function LoginNotice({ online, signalFound, failure, loggedOut }: LoginNoticeProps) {
  if (!online) {
    return (
      <Banner tone="offline" title="Connect once to sign in">
        You need mobile data or Wi-Fi to sign in. Move to where you have signal, then tap Sign in.
        Your saved records are safe on this phone.
      </Banner>
    );
  }
  if (failure) return <FailureNotice key={failure.attempt} failure={failure} />;
  if (signalFound) return <Banner tone="success">Signal found. You can sign in.</Banner>;
  if (loggedOut) {
    return (
      <Banner tone="info" title="You're logged out">
        Your records stay on this phone. Another health worker can sign in now. Each person only
        sees their own records.
      </Banner>
    );
  }
  return null;
}
