import { Badge } from '@mantine/core';
import classes from './Badges.module.css';

export function DangerBadge() {
  return <Badge className={`${classes.pill} ${classes.pending}`}>Danger sign</Badge>;
}
