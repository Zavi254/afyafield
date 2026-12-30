import { Badge } from '@mantine/core';
import type { AriaRole } from 'react';
import classes from './Badges.module.css';

interface StatusBadgeProps {
  online: boolean;
  role?: AriaRole;
}

export function StatusBadge({ online, role }: StatusBadgeProps) {
  return (
    <Badge className={`${classes.pill} ${online ? classes.online : classes.offline}`} role={role}>
      {online ? 'Online' : 'Offline'}
    </Badge>
  );
}
