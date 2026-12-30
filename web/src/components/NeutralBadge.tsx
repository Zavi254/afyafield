import { Badge } from '@mantine/core';
import type { ReactNode } from 'react';
import classes from './Badges.module.css';

export function NeutralBadge({ children }: { children: ReactNode }) {
  return <Badge className={`${classes.pill} ${classes.neutral}`}>{children}</Badge>;
}
