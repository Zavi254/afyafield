export function initialsFromEmail(email: string | undefined): string {
  const local = email?.split('@')[0] ?? '';
  const parts = local.split(/[^a-zA-Z]+/).filter(Boolean);
  const first = parts[0];
  if (!first) return '?';
  const second = parts[1];
  const letters = second ? first.charAt(0) + second.charAt(0) : first.slice(0, 2);
  return letters.toUpperCase();
}

export function pendingLabel(count: number): string {
  return `${count} pending`;
}

export function recordsLabel(count: number): string {
  return `${count} ${count === 1 ? 'record' : 'records'}`;
}

export function householdsLabel(count: number): string {
  return `${count} ${count === 1 ? 'household' : 'households'}`;
}

export function peopleLabel(count: number): string {
  return `${count} ${count === 1 ? 'person' : 'people'}`;
}

export function statusClusterLabel(online: boolean, pending: number): string {
  const noun = pending === 1 ? 'record' : 'records';
  return `Sync status: ${online ? 'Online' : 'Offline'}, ${pending} pending ${noun}`;
}

export function formatStorageUsed(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return 'less than 1 MB used';
  return `about ${Math.round(mb)} MB used`;
}

export function formatLastSync(iso: string | undefined): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
