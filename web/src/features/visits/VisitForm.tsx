import type { ClientType } from '@afyafield/shared';
import { Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';
import { BottomActionBar } from '../../components/BottomActionBar';
import { DiscardChangesDialog } from '../../components/DiscardChangesDialog';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SaveFailureBanner, type SaveFailure } from '../../components/SaveFailureBanner';
import { DangerSignsGroup } from './DangerSignsGroup';
import { MeasurementField } from './MeasurementField';
import type { SaveVisitOutcome } from './saveVisit';
import {
  muacWarning,
  validateVisit,
  VISIT_FIELD_ORDER,
  weightWarning,
  type VisitField,
  type VisitFormValues,
} from './visitForm';
import classes from './VisitForm.module.css';

interface VisitFormProps {
  initialValues: VisitFormValues;
  clientType: ClientType;
  isEdit: boolean;
  onSubmit: (values: VisitFormValues) => Promise<SaveVisitOutcome>;
  onSaved: (outcome: SaveVisitOutcome) => void;
  onNotFound: () => void;
}

function reveal(element: HTMLElement | null) {
  if (!element) return;
  element.focus();
  element.scrollIntoView?.({ block: 'center' });
}

export function VisitForm({
  initialValues,
  clientType,
  isEdit,
  onSubmit,
  onSaved,
  onNotFound,
}: VisitFormProps) {
  const form = useForm({ initialValues, validate: validateVisit });
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const submittingRef = useRef(false);
  const leavingRef = useRef(false);
  const failureRef = useRef<HTMLDivElement>(null);
  const weightRef = useRef<HTMLInputElement>(null);
  const muacRef = useRef<HTMLInputElement>(null);
  const signsRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const blocker = useBlocker(() => form.isDirty() && !leavingRef.current);
  const blocked = blocker.state === 'blocked' ? blocker : null;

  useEffect(() => {
    if (failure) failureRef.current?.focus();
  }, [failure]);

  const focusFirstInvalid = (errors: Partial<Record<VisitField, unknown>>) => {
    const refs = { weight: weightRef, muac: muacRef, dangerSigns: signsRef, notes: notesRef };
    const first = VISIT_FIELD_ORDER.find((field) => errors[field]);
    if (first) reveal(refs[first].current);
  };

  const handleValid = async (values: VisitFormValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setFailure(null);

    const outcome = await onSubmit(values);

    switch (outcome.status) {
      case 'invalid':
        form.setErrors(outcome.errors);
        focusFirstInvalid(outcome.errors);
        break;
      case 'storage-full':
      case 'failed':
        setFailure(outcome.status);
        break;
      case 'not-found':
        leavingRef.current = true;
        onNotFound();
        return;
      default:
        leavingRef.current = true;
        onSaved(outcome);
        return;
    }

    submittingRef.current = false;
    setSubmitting(false);
  };

  const validateOnBlur = (field: VisitField) => {
    if (submitted) form.validateField(field);
  };

  const weightProps = form.getInputProps('weight');
  const muacProps = form.getInputProps('muac');
  const notesProps = form.getInputProps('notes');
  const weightError = typeof form.errors.weight === 'string' ? form.errors.weight : undefined;
  const muacError = typeof form.errors.muac === 'string' ? form.errors.muac : undefined;

  return (
    <>
      <form
        className={classes.form}
        noValidate
        onSubmit={(event) =>
          form.onSubmit(handleValid, (errors) => {
            setSubmitted(true);
            focusFirstInvalid(errors);
          })(event)
        }
      >
        {failure ? <SaveFailureBanner ref={failureRef} failure={failure} what="visit" /> : null}

        <MeasurementField
          value={form.values.weight}
          onChange={weightProps.onChange}
          error={weightError}
          onBlur={() => validateOnBlur('weight')}
          inputRef={weightRef}
          label="Weight (kg)"
          unit="kg"
          large
          autoFocus={!isEdit}
          placeholder="e.g. 12.5"
          warning={weightWarning(form.values.weight, clientType)}
          disabled={submitting}
        />

        <MeasurementField
          value={form.values.muac}
          onChange={muacProps.onChange}
          error={muacError}
          onBlur={() => validateOnBlur('muac')}
          inputRef={muacRef}
          label="MUAC (cm)"
          unit="cm"
          optional
          description="Mid-upper arm circumference. Skip if not measured."
          placeholder="e.g. 13.2"
          warning={muacWarning(form.values.muac)}
          disabled={submitting}
        />

        <DangerSignsGroup
          value={form.values.dangerSigns}
          onChange={(next) => form.setFieldValue('dangerSigns', next)}
          error={typeof form.errors.dangerSigns === 'string' ? form.errors.dangerSigns : undefined}
          disabled={submitting}
          firstRef={signsRef}
        />

        <Textarea
          {...notesProps}
          onBlur={() => validateOnBlur('notes')}
          ref={notesRef}
          label="Notes"
          placeholder="Add any observations or follow-up notes..."
          autosize
          minRows={3}
          maxRows={8}
          maxLength={2000}
          readOnly={submitting}
          classNames={{ root: classes.notes }}
        />

        <BottomActionBar>
          <PrimaryButton type="submit" h={56} loading={submitting}>
            {isEdit ? 'Save changes' : 'Save visit'}
          </PrimaryButton>
          <span className={classes.helper}>Saves on this phone</span>
        </BottomActionBar>
      </form>

      <DiscardChangesDialog
        opened={blocked !== null}
        onKeepEditing={() => blocked?.reset()}
        onDiscard={() => blocked?.proceed()}
      />
    </>
  );
}
