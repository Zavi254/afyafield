import { ActionIcon } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { AvatarMenu } from './AvatarMenu';
import { StatusCluster } from './StatusCluster';
import classes from './Header.module.css';

export type HeaderVariant = 'home' | 'detail' | 'form';

interface AppHeaderProps {
  variant: HeaderVariant;
  online: boolean;
  pendingCount: number;
  email: string | undefined;
  onOpenSync: () => void;
  onLogout: () => void;
  backTo?: string;
  backLabel?: string;
  title?: string;
  contextSlot?: (element: HTMLDivElement | null) => void;
  children?: ReactNode;
}

function BackButton({ to, label }: { to: string; label: string }) {
  return (
    <ActionIcon
      component={Link}
      to={to}
      aria-label={label}
      size={48}
      radius="xl"
      color="dark"
      className={classes.back}
    >
      <IconArrowLeft size={24} aria-hidden />
    </ActionIcon>
  );
}

export function AppHeader({
  variant,
  online,
  pendingCount,
  email,
  onOpenSync,
  onLogout,
  backTo = '/',
  backLabel = 'Back to households',
  title,
  contextSlot,
  children,
}: AppHeaderProps) {
  if (variant === 'home') {
    return (
      <header className={classes.header}>
        <Link to="/" className={classes.wordmark}>
          AfyaField
        </Link>
        <div className={classes.right}>
          <StatusCluster online={online} pendingCount={pendingCount} onClick={onOpenSync} />
          <AvatarMenu email={email} onLogout={onLogout} />
        </div>
      </header>
    );
  }

  if (variant === 'detail') {
    return (
      <header className={classes.header}>
        <BackButton to={backTo} label={backLabel} />
        <StatusCluster online={online} pendingCount={pendingCount} onClick={onOpenSync} />
      </header>
    );
  }

  if (contextSlot) {
    return (
      <header className={`${classes.header} ${classes.formStart} ${classes.contextHeader}`}>
        <BackButton to={backTo} label={backLabel} />
        <div ref={contextSlot} className={classes.contextSlot} />
      </header>
    );
  }

  return (
    <header className={`${classes.header} ${classes.formStart}`}>
      <BackButton to={backTo} label={backLabel} />
      {children ?? <h1 className={classes.formTitle}>{title}</h1>}
    </header>
  );
}
