import { Alert } from '@mantine/core';
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCircleCheckFilled,
  IconInfoCircle,
  IconMapPin,
  IconWifiOff,
} from '@tabler/icons-react';
import type { AriaRole, ReactNode } from 'react';
import classes from './Banner.module.css';

export type BannerTone = 'success' | 'error' | 'info' | 'offline' | 'location' | 'warning';

interface BannerProps {
  tone: BannerTone;
  solid?: boolean;
  title?: string;
  icon?: ReactNode;
  role?: AriaRole;
  children?: ReactNode;
}

const defaultIcon: Record<BannerTone, ReactNode> = {
  success: <IconCircleCheckFilled size={20} aria-hidden />,
  error: <IconAlertCircle size={22} aria-hidden />,
  info: <IconInfoCircle size={22} aria-hidden />,
  offline: <IconWifiOff size={24} aria-hidden />,
  location: <IconMapPin size={22} aria-hidden />,
  warning: <IconAlertTriangle size={22} aria-hidden />,
};

const defaultRole: Record<BannerTone, AriaRole> = {
  success: 'status',
  error: 'alert',
  info: 'note',
  offline: 'status',
  location: 'status',
  warning: 'status',
};

export function Banner({ tone, solid = false, title, icon, role, children }: BannerProps) {
  const toneClass = tone === 'error' && solid ? classes.errorSolid : classes[tone];
  const root = [toneClass, title ? '' : classes.untitled].filter(Boolean).join(' ');

  return (
    <Alert
      variant="transparent"
      role={role ?? defaultRole[tone]}
      icon={icon ?? defaultIcon[tone]}
      title={title}
      classNames={{
        root: `${classes.root} ${root}`,
        wrapper: classes.wrapper,
        icon: classes.icon,
        body: classes.body,
        title: classes.title,
        message: classes.message,
      }}
    >
      {children}
    </Alert>
  );
}
