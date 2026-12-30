import { Button, type ButtonProps, type PolymorphicComponentProps } from '@mantine/core';
import classes from './Buttons.module.css';

type SecondaryButtonProps = PolymorphicComponentProps<'button', ButtonProps> & {
  tone?: 'neutral' | 'subtle' | 'destructive';
};

export function SecondaryButton({ tone = 'neutral', className, ...props }: SecondaryButtonProps) {
  const toneClass =
    tone === 'destructive' ? classes.destructive : tone === 'subtle' ? classes.subtle : '';
  return (
    <Button
      variant="default"
      fullWidth
      fw={600}
      className={`${classes.secondary} ${toneClass} ${className ?? ''}`}
      {...props}
    />
  );
}
