import type { Client, ClientType } from '@afyafield/shared';
import type { ValidationIssue } from '../../db/errors';
import { clientCreateSchema, type ClientUpdate } from '../../db/inputs';
import { parseIsoDate, todayIso } from '../../lib/age';

export interface PersonFormValues {
  type: ClientType;
  name: string;
  dateOfBirth: string;
  sex: Client['sex'];
}

export type PersonField = keyof PersonFormValues;
export type PersonFieldErrors = Partial<Record<PersonField, string>>;
export type PersonInput = PersonFormValues;

export const PERSON_FIELD_ORDER: readonly PersonField[] = ['name', 'dateOfBirth'];

const personFieldsSchema = clientCreateSchema.omit({ householdId: true });
const EARLIEST_DOB = '1900-01-01';

export function emptyPersonValues(hasMother: boolean): PersonFormValues {
  return {
    type: hasMother ? 'child' : 'mother',
    name: '',
    dateOfBirth: '',
    sex: 'female',
  };
}

export function personToValues(client: Client): PersonFormValues {
  return {
    type: client.type,
    name: client.name,
    dateOfBirth: client.dateOfBirth,
    sex: client.sex,
  };
}

export function toPersonInput(values: PersonFormValues): PersonInput {
  return {
    type: values.type,
    name: values.name.trim(),
    dateOfBirth: values.dateOfBirth.trim(),
    sex: values.sex,
  };
}

function isPersonField(value: unknown): value is PersonField {
  return value === 'type' || value === 'name' || value === 'dateOfBirth' || value === 'sex';
}

const MESSAGES: Record<PersonField, { tooSmall: string; tooBig: string; invalid: string }> = {
  type: { tooSmall: 'Choose Mother or Child', tooBig: 'Choose Mother or Child', invalid: 'Choose Mother or Child' },
  name: {
    tooSmall: 'Enter a name',
    tooBig: 'The name is too long (200 characters at most)',
    invalid: 'Enter a name',
  },
  dateOfBirth: {
    tooSmall: 'Pick a date of birth',
    tooBig: 'Pick a date of birth',
    invalid: 'Pick a date of birth',
  },
  sex: { tooSmall: 'Choose Female or Male', tooBig: 'Choose Female or Male', invalid: 'Choose Female or Male' },
};

export function issuesToFieldErrors(issues: readonly ValidationIssue[]): PersonFieldErrors {
  const errors: PersonFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (!isPersonField(field) || errors[field]) continue;
    const copy = MESSAGES[field];
    errors[field] =
      issue.code === 'too_big' ? copy.tooBig : issue.code === 'too_small' ? copy.tooSmall : copy.invalid;
  }
  return errors;
}

function dateOfBirthRangeError(dateOfBirth: string, today: string): string | undefined {
  if (!parseIsoDate(dateOfBirth)) return undefined;
  if (dateOfBirth > today) return "Date of birth can't be in the future";
  if (dateOfBirth < EARLIEST_DOB) return 'Check the date of birth';
  return undefined;
}

export function validatePerson(
  values: PersonFormValues,
  today: string = todayIso(),
): PersonFieldErrors {
  const input = toPersonInput(values);
  const result = personFieldsSchema.safeParse(input);
  const errors = result.success ? {} : issuesToFieldErrors(result.error.issues);
  if (!errors.dateOfBirth) {
    const rangeError = dateOfBirthRangeError(input.dateOfBirth, today);
    if (rangeError) errors.dateOfBirth = rangeError;
  }
  return errors;
}

export function buildPersonPatch(existing: Client, input: PersonInput): ClientUpdate {
  const patch: ClientUpdate = {};
  if (input.type !== existing.type) patch.type = input.type;
  if (input.name !== existing.name) patch.name = input.name;
  if (input.dateOfBirth !== existing.dateOfBirth) patch.dateOfBirth = input.dateOfBirth;
  if (input.sex !== existing.sex) patch.sex = input.sex;
  return patch;
}
