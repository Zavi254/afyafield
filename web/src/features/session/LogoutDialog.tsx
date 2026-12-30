import { Modal } from '@mantine/core';
import { IconWifiOff } from '@tabler/icons-react';
import { Banner } from '../../components/Banner';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import { recordsLabel } from '../../lib/format';
import { color } from '../../theme/tokens';
import classes from './LogoutDialog.module.css';

interface LogoutDialogProps {
  opened: boolean;
  online: boolean;
  pendingCount: number;
  onStay: () => void;
  onConfirm: () => void;
}

export function LogoutDialog({ opened, online, pendingCount, onStay, onConfirm }: LogoutDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onStay}
      title="Log out?"
      centered
      withCloseButton={false}
      closeOnClickOutside={false}
      radius="lg"
      padding={0}
      overlayProps={{ color: color.onSurface, backgroundOpacity: 0.6 }}
      classNames={{
        content: classes.content,
        header: classes.header,
        title: classes.title,
        body: classes.body,
      }}
    >
      {online ? (
        <>
          <p className={classes.text}>
            Your records stay on this phone. You&apos;ll need signal to sign in again.
          </p>
          {pendingCount > 0 ? (
            <p className={classes.text}>
              {recordsLabel(pendingCount)} {pendingCount === 1 ? 'is' : 'are'} waiting to be sent.
              They stay on this phone and are kept under your name.
            </p>
          ) : null}
        </>
      ) : (
        <Banner tone="error" title="You have no signal" icon={<IconWifiOff size={22} aria-hidden />}>
          If you log out now you can&apos;t sign back in until you have signal. You won&apos;t be
          able to log visits until then.
        </Banner>
      )}

      <div className={classes.actions}>
        <PrimaryButton data-autofocus onClick={onStay}>
          Stay signed in
        </PrimaryButton>
        <SecondaryButton
          tone="destructive"
          className={online ? undefined : classes.destructiveGap}
          onClick={onConfirm}
        >
          {online ? 'Log out' : 'Log out anyway'}
        </SecondaryButton>
      </div>
    </Modal>
  );
}
