import { Button, type ButtonProps, type PolymorphicComponentProps } from '@mantine/core';

type PrimaryButtonProps = PolymorphicComponentProps<'button', ButtonProps>;

export function PrimaryButton(props: PrimaryButtonProps) {
  return <Button fullWidth fw={600} {...props} />;
}
