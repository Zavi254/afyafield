export interface Ymd {
  year: number;
  month: number;
  day: number;
}

export interface Age {
  years: number;
  months: number;
  days: number;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ADULT_FROM_YEARS = 5;

export function parseIsoDate(value: string): Ymd | undefined {
  const match = ISO_DATE.exec(value);
  if (!match) return undefined;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function localDateParts(now: Date): Ymd {
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

function dayNumber({ year, month, day }: Ymd): number {
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

export function todayIso(now: Date = new Date()): string {
  const { year, month, day } = localDateParts(now);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Whole calendar years and months elapsed. A 29 Feb birthday completes its year on 1 Mar.
export function ageFrom(dateOfBirth: string, now: Date): Age | undefined {
  const dob = parseIsoDate(dateOfBirth);
  if (!dob) return undefined;
  const today = localDateParts(now);
  const days = dayNumber(today) - dayNumber(dob);
  if (days < 0) return { years: 0, months: 0, days: 0 };

  let years = today.year - dob.year;
  let months = today.month - dob.month;
  if (today.day < dob.day) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

export function ageLabel(dateOfBirth: string, now: Date = new Date()): string {
  const age = ageFrom(dateOfBirth, now);
  if (!age) return '';
  if (age.years >= ADULT_FROM_YEARS) return `${age.years} y`;
  if (age.years === 0 && age.months === 0) return `${age.days} d`;
  if (age.years === 0) return `${age.months} m`;
  return `${age.years} y ${age.months} m`;
}

export function ageWords(dateOfBirth: string, now: Date = new Date()): string {
  const age = ageFrom(dateOfBirth, now);
  if (!age) return '';
  if (age.years >= 1) return `${age.years} ${age.years === 1 ? 'year' : 'years'}`;
  if (age.months >= 1) return `${age.months} ${age.months === 1 ? 'month' : 'months'}`;
  return `${age.days} ${age.days === 1 ? 'day' : 'days'}`;
}
