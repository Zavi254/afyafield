import type { ClientType, DangerSign, Visit } from '@afyafield/shared';
import type { ValidationIssue } from '../../db/errors';
import { visitCreateSchema, type VisitUpdate } from '../../db/inputs';
import { normaliseDangerSigns, sameDangerSigns } from './dangerSigns';

export interface VisitFormValues {
  weight: string;
  muac: string;
  dangerSigns: DangerSign[];
  notes: string;
}

export type VisitField = 'weight' | 'muac' | 'dangerSigns' | 'notes';
export type VisitFieldErrors = Partial<Record<VisitField, string>>;

export interface VisitMeasurements {
  weightKg: number;
  muacCm?: number | undefined;
  dangerSigns: DangerSign[];
  notes?: string | undefined;
}

export const VISIT_FIELD_ORDER: readonly VisitField[] = ['weight', 'muac', 'dangerSigns', 'notes'];

export const emptyVisitValues: VisitFormValues = { weight: '', muac: '', dangerSigns: [], notes: '' };

export const DANGER_SIGNS_REQUIRED = "Choose at least one. Tick 'None observed' if there are none.";

const DECIMAL = /^(\d+(\.\d*)?|\.\d+)$/;
const PLACEHOLDER_ID = '00000000-0000-4000-8000-000000000000';
const PLACEHOLDER_TIME = '2000-01-01T00:00:00.000Z';

// Accepts "12.5", "12,5", ".5" and "12."; anything else (letters, signs, exponents, two separators) is null.
export function parseDecimal(text: string): number | null {
  const normalised = text.trim().replace(',', '.');
  if (!DECIMAL.test(normalised)) return null;
  const value = Number(normalised);
  return Number.isFinite(value) ? value : null;
}

export function visitToValues(visit: Visit): VisitFormValues {
  return {
    weight: String(visit.weightKg),
    muac: visit.muacCm === undefined ? '' : String(visit.muacCm),
    dangerSigns: normaliseDangerSigns(visit.dangerSigns),
    notes: visit.notes ?? '',
  };
}

type Parsed = { ok: true; value: number | undefined } | { ok: false };

function parseOptional(text: string): Parsed {
  if (text.trim() === '') return { ok: true, value: undefined };
  const value = parseDecimal(text);
  return value === null ? { ok: false } : { ok: true, value };
}

export function toVisitMeasurements(values: VisitFormValues): VisitMeasurements | undefined {
  const weight = parseDecimal(values.weight);
  const muac = parseOptional(values.muac);
  if (weight === null || !muac.ok) return undefined;
  const notes = values.notes.trim();
  return {
    weightKg: weight,
    ...(muac.value !== undefined ? { muacCm: muac.value } : {}),
    dangerSigns: normaliseDangerSigns(values.dangerSigns),
    ...(notes ? { notes } : {}),
  };
}

const WEIGHT_COPY = {
  empty: 'Enter the weight in kg',
  garbage: 'Enter the weight as a number, like 12.5',
  tooSmall: 'Weight must be more than 0',
  tooBig: "Weight can't be over 300 kg",
};

const MUAC_COPY = {
  garbage: 'Enter MUAC as a number, like 13.2',
  tooSmall: 'MUAC must be more than 0',
  tooBig: "MUAC can't be over 50 cm",
};

const NOTES_TOO_LONG = 'The notes are too long (2000 characters at most)';

export function issuesToFieldErrors(issues: readonly ValidationIssue[]): VisitFieldErrors {
  const errors: VisitFieldErrors = {};
  for (const issue of issues) {
    const key = issue.path[0];
    const big = issue.code === 'too_big';
    if (key === 'weightKg' && !errors.weight) {
      errors.weight = big ? WEIGHT_COPY.tooBig : WEIGHT_COPY.tooSmall;
    } else if (key === 'muacCm' && !errors.muac) {
      errors.muac = big ? MUAC_COPY.tooBig : MUAC_COPY.tooSmall;
    } else if (key === 'dangerSigns' && !errors.dangerSigns) {
      errors.dangerSigns = DANGER_SIGNS_REQUIRED;
    } else if (key === 'notes' && !errors.notes) {
      errors.notes = NOTES_TOO_LONG;
    }
  }
  return errors;
}

export function validateVisit(values: VisitFormValues): VisitFieldErrors {
  const errors: VisitFieldErrors = {};

  if (values.weight.trim() === '') errors.weight = WEIGHT_COPY.empty;
  else if (parseDecimal(values.weight) === null) errors.weight = WEIGHT_COPY.garbage;

  if (!parseOptional(values.muac).ok) errors.muac = MUAC_COPY.garbage;

  const weight = parseDecimal(values.weight);
  const muac = parseOptional(values.muac);
  const notes = values.notes.trim();
  const result = visitCreateSchema.safeParse({
    clientId: PLACEHOLDER_ID,
    visitedAt: PLACEHOLDER_TIME,
    weightKg: weight ?? 1,
    ...(muac.ok && muac.value !== undefined ? { muacCm: muac.value } : {}),
    dangerSigns: normaliseDangerSigns(values.dangerSigns),
    ...(notes ? { notes } : {}),
  });
  if (!result.success) {
    const schemaErrors = issuesToFieldErrors(result.error.issues);
    for (const field of VISIT_FIELD_ORDER) {
      const message = schemaErrors[field];
      if (message && !errors[field] && (field !== 'weight' || weight !== null)) errors[field] = message;
    }
  }
  return errors;
}

export const WEIGHT_RANGE_KG: Record<ClientType, { min: number; max: number }> = {
  child: { min: 1, max: 40 },
  mother: { min: 30, max: 150 },
};

export const MUAC_RANGE_CM = { min: 5, max: 40 } as const;

export function weightWarning(text: string, type: ClientType): string | undefined {
  const kg = parseDecimal(text);
  if (kg === null || kg <= 0 || kg > 300) return undefined;
  const range = WEIGHT_RANGE_KG[type];
  if (kg > range.max) {
    return type === 'child'
      ? "Check this number. That's heavy for a child. Is it right?"
      : "Check this number. That's very heavy. Is it right?";
  }
  if (kg < range.min) {
    return type === 'child'
      ? "Check this number. That's very light. Is it right?"
      : "Check this number. That's very light for an adult. Is it right?";
  }
  return undefined;
}

export function muacWarning(text: string): string | undefined {
  const cm = parseDecimal(text);
  if (cm === null || cm <= 0 || cm > 50) return undefined;
  if (cm < MUAC_RANGE_CM.min || cm > MUAC_RANGE_CM.max) {
    return 'Check this number. MUAC looks unusual. Is it right?';
  }
  return undefined;
}

// A cleared MUAC or note is `undefined` with the key present, which the repo treats as "remove it".
export function buildVisitPatch(existing: Visit, next: VisitMeasurements): VisitUpdate {
  const patch: VisitUpdate = {};
  if (next.weightKg !== existing.weightKg) patch.weightKg = next.weightKg;
  if (next.muacCm !== existing.muacCm) patch.muacCm = next.muacCm;
  if (!sameDangerSigns(next.dangerSigns, existing.dangerSigns)) patch.dangerSigns = next.dangerSigns;
  if (next.notes !== existing.notes) patch.notes = next.notes;
  return patch;
}
