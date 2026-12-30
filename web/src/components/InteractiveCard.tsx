import { UnstyledButton } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import classes from './InteractiveCard.module.css';

interface InteractiveCardProps {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  to?: string;
  onClick?: () => void;
  'aria-label'?: string;
}

export function InteractiveCard({
  title,
  subtitle,
  trailing,
  to,
  onClick,
  'aria-label': ariaLabel,
}: InteractiveCardProps) {
  const content = (
    <>
      <span className={classes.text}>
        <span className={classes.title}>{title}</span>
        {subtitle ? <span className={classes.subtitle}>{subtitle}</span> : null}
      </span>
      <span className={classes.trailing}>
        {trailing}
        <IconChevronRight size={20} aria-hidden />
      </span>
    </>
  );

  if (to) {
    return (
      <UnstyledButton component={Link} to={to} className={classes.card} aria-label={ariaLabel}>
        {content}
      </UnstyledButton>
    );
  }
  return (
    <UnstyledButton onClick={onClick} className={classes.card} aria-label={ariaLabel}>
      {content}
    </UnstyledButton>
  );
}
