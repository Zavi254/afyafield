import { Menu, UnstyledButton } from '@mantine/core';
import { IconLogout } from '@tabler/icons-react';
import { initialsFromEmail } from '../lib/format';
import { color } from '../theme/tokens';
import classes from './Header.module.css';

interface AvatarMenuProps {
  email: string | undefined;
  onLogout: () => void;
}

export function AvatarMenu({ email, onLogout }: AvatarMenuProps) {
  const initials = initialsFromEmail(email);

  return (
    <Menu position="bottom-end" width={260} withinPortal>
      <Menu.Target>
        <UnstyledButton
          className={`${classes.avatar} ${classes.avatarButton}`}
          aria-label={`User profile ${initials}`}
        >
          {initials}
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        {email ? <Menu.Label>Signed in as {email}</Menu.Label> : null}
        <Menu.Item
          mih={48}
          color={color.error}
          leftSection={<IconLogout size={20} aria-hidden />}
          onClick={onLogout}
        >
          Log out
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
