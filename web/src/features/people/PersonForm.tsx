import { TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useEffect, useRef, useState } from 'react';
import { Link, useBlocker } from 'react-router';
import { BottomActionBar } from '../../components/BottomActionBar';
import { DiscardChangesDialog } from '../../components/DiscardChangesDialog';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SaveFailureBanner, type SaveFailure } from '../../components/SaveFailureBanner';
import { SecondaryButton } from '../../components/SecondaryButton';
import { SegmentedField } from '../../components/SegmentedField';
import { todayIso } from '../../lib/age';
import {
  PERSON_FIELD_ORDER,
  validatePerson,
  type PersonField,
  type PersonFormValues,
} from './personForm';
import classes from './PersonForm.module.css';
import type { SavePersonOutcome } from './savePerson';

interface PersonFormProps {
  initialValues: PersonFormValues;
  cancelTo: string;
  onSubmit: (values: PersonFormValues) => Promise<SavePersonOutcome>;
  onSaved: (outcome: SavePersonOutcome) => void;
  onNotFound: () => void;
}

const TYPE_OPTIONS = [
  { label: 'Mother', value: 'mother' },
  { label: 'Child', value: 'child' },
] as const;

const SEX_OPTIONS = [
  { label: 'Female', value: 'female' },
  { label: 'Male', value: 'male' },
] as const;

export function PersonForm({
  initialValues,
  cancelTo,
  onSubmit,
  onSaved,
  onNotFound,
}: PersonFormProps) {
  const form = useForm({ initialValues, validate: (values) => validatePerson(values) });
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const submittingRef = useRef(false);
  const leavingRef = useRef(false);
  const failureRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const dobRef = useRef<HTMLInputElement>(null);

  const blocker = useBlocker(() => form.isDirty() && !leavingRef.current);
  const blocked = blocker.state === 'blocked' ? blocker : null;

  useEffect(() => {
    if (failure) failureRef.current?.focus();
  }, [failure]);

  const focusFirstInvalid = (errors: Partial<Record<PersonField, unknown>>) => {
    const refs = { name: nameRef, dateOfBirth: dobRef };
    const first = PERSON_FIELD_ORDER.find((field) => errors[field]);
    if (first === 'name' || first === 'dateOfBirth') refs[first].current?.focus();
  };

  const handleValid = async (values: PersonFormValues) => {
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

  const validateOnBlur = (field: PersonField) => {
    if (submitted) form.validateField(field);
  };

  const changeType = (type: PersonFormValues['type']) => {
    form.setFieldValue('type', type);
    if (type === 'mother') form.setFieldValue('sex', 'female');
  };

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
        {failure ? <SaveFailureBanner ref={failureRef} failure={failure} what="person" /> : null}

        <SegmentedField
          label="Who is this?"
          value={form.values.type}
          options={TYPE_OPTIONS}
          onChange={changeType}
          disabled={submitting}
        />

        <TextInput
          {...form.getInputProps('name')}
          onBlur={() => validateOnBlur('name')}
          ref={nameRef}
          label="Full name"
          placeholder="e.g. Baraka Kamau"
          autoCapitalize="words"
          autoComplete="off"
          readOnly={submitting}
          classNames={{ root: classes.field }}
        />

        <TextInput
          {...form.getInputProps('dateOfBirth')}
          onBlur={() => validateOnBlur('dateOfBirth')}
          ref={dobRef}
          type="date"
          max={todayIso()}
          label="Date of birth"
          description="Pick the date. An estimate is fine."
          readOnly={submitting}
          classNames={{ root: classes.field, input: classes.date }}
        />

        <SegmentedField
          label="Sex"
          value={form.values.sex}
          options={SEX_OPTIONS}
          onChange={(sex) => form.setFieldValue('sex', sex)}
          disabled={submitting}
        />

        <BottomActionBar>
          <SecondaryButton tone="ghost" component={Link} to={cancelTo} h={48}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" h={56} loading={submitting}>
            Save person
          </PrimaryButton>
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
