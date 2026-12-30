import { Paper, Stack } from '@mantine/core';
import type { ReactNode } from 'react';

interface ActionCardProps {
  'aria-label'?: string;
  children: ReactNode;
}

export function ActionCard({ 'aria-label': ariaLabel, children }: ActionCardProps) {
  return (
    <Paper
      component="article"
      withBorder
      p="lg"
      radius="md"
      aria-label={ariaLabel}
      style={{ borderColor: 'var(--af-outline-variant)' }}
    >
      <Stack gap="md">{children}</Stack>
    </Paper>
  );
}
