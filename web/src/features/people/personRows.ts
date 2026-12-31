import type { Client, ClientType, DangerSign, Visit } from '@afyafield/shared';
import { formatDayMonth } from '../../lib/dates';

export interface VisitRow {
  id: string;
  visitedAt: string;
  weightKg: number;
  muacCm: number | undefined;
  dangerSigns: DangerSign[];
}

export interface PersonRow {
  id: string;
  name: string;
  type: ClientType;
  sex: Client['sex'];
  dateOfBirth: string;
  visits: VisitRow[];
  lastVisit: VisitRow | undefined;
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

export function measurementsLabel(visit: Pick<VisitRow, 'weightKg' | 'muacCm'>): string {
  const weight = `${visit.weightKg.toFixed(1)} kg`;
  return visit.muacCm === undefined ? weight : `${weight}, MUAC ${visit.muacCm.toFixed(1)} cm`;
}

export function lastVisitLabel(person: Pick<PersonRow, 'lastVisit'>): string {
  const last = person.lastVisit;
  if (!last) return 'No visits yet';
  return `Last visit: ${formatDayMonth(last.visitedAt)}, ${last.weightKg.toFixed(1)} kg`;
}

export function actualDangerSigns(signs: readonly DangerSign[]): DangerSign[] {
  return signs.filter((sign) => sign !== 'none');
}

function newestFirst(a: VisitRow, b: VisitRow): number {
  return Date.parse(b.visitedAt) - Date.parse(a.visitedAt) || (a.id < b.id ? -1 : 1);
}

function byTypeThenAge(a: Client, b: Client): number {
  if (a.type !== b.type) return a.type === 'mother' ? -1 : 1;
  if (a.type === 'child' && a.dateOfBirth !== b.dateOfBirth) {
    return a.dateOfBirth < b.dateOfBirth ? -1 : 1;
  }
  return collator.compare(a.name, b.name) || (a.id < b.id ? -1 : 1);
}

export function buildPersonRows(
  clients: readonly Client[],
  visits: readonly Visit[],
): PersonRow[] {
  const byClient = new Map<string, VisitRow[]>();
  for (const visit of visits) {
    if (visit.deleted) continue;
    const row: VisitRow = {
      id: visit.id,
      visitedAt: visit.visitedAt,
      weightKg: visit.weightKg,
      muacCm: visit.muacCm,
      dangerSigns: actualDangerSigns(visit.dangerSigns),
    };
    const list = byClient.get(visit.clientId);
    if (list) list.push(row);
    else byClient.set(visit.clientId, [row]);
  }

  return clients
    .filter((client) => !client.deleted)
    .sort(byTypeThenAge)
    .map((client) => {
      const rows = (byClient.get(client.id) ?? []).sort(newestFirst);
      return {
        id: client.id,
        name: client.name,
        type: client.type,
        sex: client.sex,
        dateOfBirth: client.dateOfBirth,
        visits: rows,
        lastVisit: rows[0],
      };
    });
}
