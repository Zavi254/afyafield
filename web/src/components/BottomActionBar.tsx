import type { ReactNode } from 'react';
import classes from './BottomActionBar.module.css';

export function BottomActionBar({ children }: { children: ReactNode }) {
  return (
    <div className={classes.bar}>
      <div className={classes.inner}>{children}</div>
    </div>
  );
}
