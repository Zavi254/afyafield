import type { Household } from '@afyafield/shared';
import type { ValidationIssue } from '../../db/errors';
import {
  householdCreateSchema,
  type HouseholdCreate,
  type HouseholdUpdate,
} from '../../db/inputs';

export interface HouseholdFormValues {
  headName: string;
  village: string;
  notes: string;
}

export type HouseholdField = keyof HouseholdFormValues;
export type HouseholdFieldErrors = Partial<Record<HouseholdField, string>>;

export const emptyHouseholdValues: HouseholdFormValues = { headName: '', village: '', notes: '' };

export const HOUSEHOLD_FIELD_ORDER: readonly HouseholdField[] = ['headName', 'village', 'notes'];

const FIELD_LIMITS: Record<HouseholdField, { required: string; tooLong: string }> = {
  headName: {
    required: "Enter the head of household's name",
    tooLong: 'The name is too long (200 characters at most)',
  },
  village: {
    required: 'Enter the village',
    tooLong: 'The village name is too long (200 characters at most)',
  },
  notes: {
    required: 'Enter a note or leave this empty',
    tooLong: 'The notes are too long (2000 characters at most)',
  },
};

function isHouseholdField(value: unknown): value is HouseholdField {
  return value === 'headName' || value === 'village' || value === 'notes';
}

export function householdToValues(household: Household): HouseholdFormValues {
  return {
    headName: household.headName,
    village: household.village,
    notes: household.notes ?? '',
  };
}

export function toHouseholdInput(values: HouseholdFormValues): HouseholdCreate {
  const notes = values.notes.trim();
  return {
    headName: values.headName.trim(),
    village: values.village.trim(),
    ...(notes ? { notes } : {}),
  };
}

export function issuesToFieldErrors(issues: readonly ValidationIssue[]): HouseholdFieldErrors {
  const errors: HouseholdFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (!isHouseholdField(field) || errors[field]) continue;
    errors[field] =
      issue.code === 'too_big'
        ? FIELD_LIMITS[field].tooLong
        : issue.code === 'too_small'
          ? FIELD_LIMITS[field].required
          : issue.message;
  }
  return errors;
}

export function validateHousehold(values: HouseholdFormValues): HouseholdFieldErrors {
  const result = householdCreateSchema.safeParse(toHouseholdInput(values));
  return result.success ? {} : issuesToFieldErrors(result.error.issues);
}

// A cleared note is `notes: undefined` (key present), which the repo treats as "remove it".
export function buildHouseholdPatch(existing: Household, input: HouseholdCreate): HouseholdUpdate {
  const patch: HouseholdUpdate = {};
  if (input.headName !== existing.headName) patch.headName = input.headName;
  if (input.village !== existing.village) patch.village = input.village;
  if (input.notes !== existing.notes) patch.notes = input.notes;
  return patch;
}
