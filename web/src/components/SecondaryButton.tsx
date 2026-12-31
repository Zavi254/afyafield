import { Button, type ButtonProps, type PolymorphicComponentProps } from '@mantine/core';
import classes from './Buttons.module.css';

type Tone = 'neutral' | 'subtle' | 'ghost' | 'destructive';
type SecondaryProps = ButtonProps & { tone?: Tone };

const toneClasses: Record<Tone, string> = {
  neutral: '',
  subtle: classes.subtle ?? '',
  ghost: classes.ghost ?? '',
  destructive: classes.destructive ?? '',
};

export function SecondaryButton<C = 'button'>(props: PolymorphicComponentProps<C, SecondaryProps>) {
  const { tone = 'neutral', className, ...rest } = props as SecondaryProps;
  return (
    <Button
      variant="default"
      fullWidth
      fw={600}
      className={`${classes.secondary} ${toneClasses[tone]} ${className ?? ''}`}
      {...rest}
    />
  );
}
