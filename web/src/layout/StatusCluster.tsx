import { UnstyledButton } from '@mantine/core';
import { NumericBadge } from '../components/NumericBadge';
import { StatusBadge } from '../components/StatusBadge';
import { statusClusterLabel } from '../lib/format';
import classes from './Header.module.css';

interface StatusClusterProps {
  online: boolean;
  pendingCount: number;
  onClick: () => void;
}

export function StatusCluster({ online, pendingCount, onClick }: StatusClusterProps) {
  return (
    <UnstyledButton
      className={classes.cluster}
      aria-label={statusClusterLabel(online, pendingCount)}
      onClick={onClick}
    >
      <StatusBadge online={online} />
      <NumericBadge count={pendingCount} />
    </UnstyledButton>
  );
}
