const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const two = (n: number) => String(n).padStart(2, '0');

function parse(iso: string): Date | undefined {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function formatDayMonth(iso: string): string {
  const date = parse(iso);
  return date ? `${two(date.getDate())} ${MONTHS[date.getMonth()]}` : '';
}

export function formatTime(iso: string): string {
  const date = parse(iso);
  return date ? `${two(date.getHours())}:${two(date.getMinutes())}` : '';
}

export function formatVisitDateTime(iso: string): string {
  const date = parse(iso);
  if (!date) return '';
  return `${two(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${formatTime(iso)}`;
}

function isSameLocalDay(iso: string, now: Date): boolean {
  const date = parse(iso);
  return (
    date !== undefined &&
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function visitTimeLabel(iso: string, now: Date = new Date()): string {
  return isSameLocalDay(iso, now) ? `Today, ${formatTime(iso)}` : formatVisitDateTime(iso);
}
