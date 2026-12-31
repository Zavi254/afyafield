import { Input, SegmentedControl } from '@mantine/core';
import classes from './SegmentedField.module.css';

interface Option<T extends string> {
  label: string;
  value: T;
}

interface SegmentedFieldProps<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
}

export function SegmentedField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: SegmentedFieldProps<T>) {
  return (
    <Input.Wrapper label={label} labelElement="div" classNames={{ label: classes.label }}>
      <SegmentedControl
        fullWidth
        size="lg"
        aria-label={label}
        value={value}
        data={[...options]}
        onChange={(next) => {
          const match = options.find((option) => option.value === next);
          if (match) onChange(match.value);
        }}
        disabled={disabled}
        classNames={{ root: classes.root, label: classes.segment, indicator: classes.indicator }}
      />
    </Input.Wrapper>
  );
}
