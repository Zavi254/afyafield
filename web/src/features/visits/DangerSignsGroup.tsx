import type { DangerSign } from '@afyafield/shared';
import { Checkbox } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import type { Ref } from 'react';
import {
  DANGER_SIGN_LABELS,
  DANGER_SIGN_ORDER,
  selectedSummary,
  toggleDangerSign,
} from './dangerSigns';
import classes from './DangerSignsGroup.module.css';

interface DangerSignsGroupProps {
  value: readonly DangerSign[];
  onChange: (next: DangerSign[]) => void;
  error?: string | undefined;
  disabled?: boolean;
  firstRef?: Ref<HTMLInputElement>;
}

export function DangerSignsGroup({ value, onChange, error, disabled, firstRef }: DangerSignsGroupProps) {
  const errorId = 'danger-signs-error';
  const summary = selectedSummary(value);

  return (
    <fieldset
      className={classes.fieldset}
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className={classes.legend}>Danger signs</legend>
      <p className={classes.hint}>Tick everything you see. Tick &apos;None&apos; if there are none.</p>

      <div className={classes.rows}>
        {DANGER_SIGN_ORDER.map((sign, index) => {
          const checked = value.includes(sign);
          const rowClass = [
            classes.row,
            checked ? (sign === 'none' ? classes.none : classes.ticked) : '',
            error && !checked ? classes.invalid : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <Checkbox
              key={sign}
              ref={index === 0 ? firstRef : undefined}
              size="lg"
              label={DANGER_SIGN_LABELS[sign]}
              checked={checked}
              disabled={disabled}
              onChange={(event) => onChange(toggleDangerSign(value, sign, event.currentTarget.checked))}
              classNames={{ root: rowClass, body: classes.body, labelWrapper: classes.labelWrapper, label: classes.label }}
            />
          );
        })}
      </div>

      {error ? (
        <p id={errorId} role="alert" className={classes.error}>
          <IconAlertCircle size={18} aria-hidden />
          <span>{error}</span>
        </p>
      ) : null}

      {summary ? (
        <p className={classes.summary} aria-live="polite">
          {summary}
        </p>
      ) : null}
    </fieldset>
  );
}
