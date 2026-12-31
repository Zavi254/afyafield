import { Button, type ButtonProps, type PolymorphicComponentProps } from '@mantine/core';

export function PrimaryButton<C = 'button'>(props: PolymorphicComponentProps<C, ButtonProps>) {
  return <Button fullWidth fw={600} {...(props as ButtonProps)} />;
}
