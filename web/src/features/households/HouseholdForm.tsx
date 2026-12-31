import { Autocomplete, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconDeviceSdCard } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useBlocker } from 'react-router';
import { Banner } from '../../components/Banner';
import { BottomActionBar } from '../../components/BottomActionBar';
import { DiscardChangesDialog } from '../../components/DiscardChangesDialog';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import {
  HOUSEHOLD_FIELD_ORDER,
  validateHousehold,
  type HouseholdField,
  type HouseholdFormValues,
} from './householdForm';
import classes from './HouseholdForm.module.css';
import type { SaveHouseholdOutcome } from './saveHousehold';

interface HouseholdFormProps {
  initialValues: HouseholdFormValues;
  villages: readonly string[];
  cancelTo: string;
  onSubmit: (values: HouseholdFormValues) => Promise<SaveHouseholdOutcome>;
  onSaved: (outcome: SaveHouseholdOutcome) => void;
  onNotFound: () => void;
}

type Failure = 'storage-full' | 'failed';

const FAILURE_COPY: Record<Failure, string> = {
  'storage-full':
    'Phone storage is full - This household was NOT saved. Free up space and tap Save again. Your earlier records are safe.',
  failed: "Couldn't save on this phone - This household was NOT saved. Tap Save again.",
};

export function HouseholdForm({
  initialValues,
  villages,
  cancelTo,
  onSubmit,
  onSaved,
  onNotFound,
}: HouseholdFormProps) {
  const form = useForm({ initialValues, validate: validateHousehold });
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const submittingRef = useRef(false);
  const leavingRef = useRef(false);
  const failureRef = useRef<HTMLDivElement>(null);
  const headNameRef = useRef<HTMLInputElement>(null);
  const villageRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const blocker = useBlocker(() => form.isDirty() && !leavingRef.current);
  const blocked = blocker.state === 'blocked' ? blocker : null;

  useEffect(() => {
    if (failure) failureRef.current?.focus();
  }, [failure]);

  const focusFirstInvalid = (errors: Partial<Record<HouseholdField, unknown>>) => {
    const refs = { headName: headNameRef, village: villageRef, notes: notesRef };
    const first = HOUSEHOLD_FIELD_ORDER.find((field) => errors[field]);
    if (first) refs[first].current?.focus();
  };

  const handleValid = async (values: HouseholdFormValues) => {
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

  const validateOnBlur = (field: HouseholdField) => {
    if (submitted) form.validateField(field);
  };

  const headNameProps = form.getInputProps('headName');
  const villageProps = form.getInputProps('village');
  const notesProps = form.getInputProps('notes');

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
        {failure ? (
          <div ref={failureRef} tabIndex={-1} className={classes.failure}>
            <Banner tone="error" solid icon={<IconDeviceSdCard size={24} aria-hidden />}>
              {FAILURE_COPY[failure]}
            </Banner>
          </div>
        ) : null}

        <TextInput
          {...headNameProps}
          onBlur={() => validateOnBlur('headName')}
          ref={headNameRef}
          label="Head of household"
          placeholder="e.g. Wanjiru Kamau"
          autoCapitalize="words"
          autoComplete="off"
          readOnly={submitting}
          classNames={{ root: classes.field }}
        />

        <Autocomplete
          {...villageProps}
          onBlur={() => validateOnBlur('village')}
          ref={villageRef}
          label="Village"
          placeholder="Type or pick a village"
          data={[...villages]}
          limit={5}
          autoCapitalize="words"
          autoComplete="off"
          readOnly={submitting}
          renderOption={({ option }) => (
            <span className={classes.option}>
              <span>{option.value}</span>
              <span className={classes.recent}>Recent</span>
            </span>
          )}
          classNames={{ root: classes.field, option: classes.optionRoot, dropdown: classes.dropdown }}
        />

        <Textarea
          {...notesProps}
          onBlur={() => validateOnBlur('notes')}
          ref={notesRef}
          label="Notes (optional)"
          placeholder="Landmarks or directions to the home..."
          rows={3}
          readOnly={submitting}
          classNames={{ root: classes.field }}
        />

        <BottomActionBar>
          <SecondaryButton tone="ghost" component={Link} to={cancelTo} h={48}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" h={56} loading={submitting}>
            Save household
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
