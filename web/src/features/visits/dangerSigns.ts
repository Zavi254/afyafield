import { dangerSignSchema, type DangerSign } from '@afyafield/shared';

export const DANGER_SIGN_ORDER: readonly DangerSign[] = dangerSignSchema.options;

export const DANGER_SIGN_LABELS: Record<DangerSign, string> = {
  none: 'None observed',
  severe_wasting: 'Severe wasting',
  bilateral_edema: 'Swelling of both feet',
  unable_to_feed: 'Unable to feed',
  convulsions: 'Convulsions',
  fever: 'Fever',
};

// Dedupes, puts signs in display order, and keeps `none` only when it is the sole selection.
export function normaliseDangerSigns(signs: readonly DangerSign[]): DangerSign[] {
  const present = new Set(signs);
  const others = DANGER_SIGN_ORDER.filter((sign) => sign !== 'none' && present.has(sign));
  if (others.length > 0) return others;
  return present.has('none') ? ['none'] : [];
}

export function toggleDangerSign(
  current: readonly DangerSign[],
  sign: DangerSign,
  checked: boolean,
): DangerSign[] {
  if (sign === 'none') return checked ? ['none'] : [];
  const without = current.filter((s) => s !== sign && s !== 'none');
  return normaliseDangerSigns(checked ? [...without, sign] : without);
}

export function sameDangerSigns(a: readonly DangerSign[], b: readonly DangerSign[]): boolean {
  const left = normaliseDangerSigns(a);
  const right = normaliseDangerSigns(b);
  return left.length === right.length && left.every((sign, index) => sign === right[index]);
}

export function dangerSignNames(signs: readonly DangerSign[]): string {
  return normaliseDangerSigns(signs)
    .map((sign) => DANGER_SIGN_LABELS[sign])
    .join(', ');
}

export function selectedSummary(signs: readonly DangerSign[]): string {
  return signs.length === 0 ? '' : `Selected: ${dangerSignNames(signs)}`;
}
