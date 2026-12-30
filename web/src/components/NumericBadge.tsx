import { Badge } from '@mantine/core';
import type { AriaRole } from 'react';
import { pendingLabel } from '../lib/format';
import classes from './Badges.module.css';

interface NumericBadgeProps {
  count: number;
  role?: AriaRole;
}

export function NumericBadge({ count, role }: NumericBadgeProps) {
  return (
    <Badge
      className={`${classes.pill} ${count > 0 ? classes.pending : classes.pendingZero}`}
      role={role}
    >
      {pendingLabel(count)}
    </Badge>
  );
}
