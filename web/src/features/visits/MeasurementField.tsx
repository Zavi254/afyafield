import { TextInput } from '@mantine/core';
import { IconAlertCircle, IconAlertTriangle } from '@tabler/icons-react';
import type { ChangeEvent, FocusEvent, Ref } from 'react';
import classes from './MeasurementField.module.css';

interface MeasurementFieldProps {
  label: string;
  unit: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  error?: string | undefined;
  warning?: string | undefined;
  description?: string;
  optional?: boolean;
  large?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

export function MeasurementField({
  label,
  unit,
  value,
  onChange,
  onBlur,
  error,
  warning,
  description,
  optional,
  large,
  placeholder,
  autoFocus,
  disabled,
  inputRef,
}: MeasurementFieldProps) {
  const labelNode = optional ? (
    <span className={classes.labelRow}>
      <span>{label}</span>
      <span className={classes.tag}>Optional</span>
    </span>
  ) : (
    label
  );

  return (
    <div className={classes.wrap}>
      <TextInput
        ref={inputRef}
        label={labelNode}
        description={description}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        inputMode="decimal"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder}
        readOnly={disabled}
        rightSection={<span className={classes.unit}>{unit}</span>}
        rightSectionWidth={52}
        error={
          error ? (
            <span className={classes.error}>
              <IconAlertCircle size={18} aria-hidden />
              <span>{error}</span>
            </span>
          ) : undefined
        }
        classNames={{
          root: `${classes.root} ${large ? classes.large : ''}`,
          label: classes.label,
          description: classes.description,
          input: classes.input,
        }}
      />
      <p className={classes.warning} aria-live="polite">
        {warning && !error ? (
          <>
            <IconAlertTriangle size={18} aria-hidden />
            <span>{warning}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
