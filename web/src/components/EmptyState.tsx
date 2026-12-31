import type { ReactNode } from 'react';
import classes from './EmptyState.module.css';

interface EmptyStateProps {
  icon: ReactNode;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon, title, children, action }: EmptyStateProps) {
  return (
    <section className={classes.root}>
      <div className={`${classes.inner} ${action ? classes.withAction : ''}`}>
        <div className={classes.group}>
          <div className={classes.circle} aria-hidden="true">
            {icon}
          </div>
          {title ? <h2 className={classes.title}>{title}</h2> : null}
          <p className={title ? classes.body : classes.bodyStrong}>{children}</p>
        </div>
        {action}
      </div>
    </section>
  );
}
