import { IconChevronRight } from '@tabler/icons-react';
import { Link } from 'react-router';
import { DangerBadge } from '../../components/DangerBadge';
import { formatVisitDateTime } from '../../lib/dates';
import { dangerSignNames } from '../visits/dangerSigns';
import classes from './VisitHistory.module.css';
import { measurementsLabel, type VisitRow } from './personRows';

interface VisitHistoryProps {
  id: string;
  personName: string;
  visits: readonly VisitRow[];
}

export function VisitHistory({ id, personName, visits }: VisitHistoryProps) {
  return (
    <ul id={id} className={classes.list} aria-label={`Visits for ${personName}`}>
      {visits.map((visit) => (
        <li key={visit.id}>
          <Link to={`/visits/${visit.id}`} className={classes.row}>
            <span className={classes.text}>
              <span className={classes.when}>{formatVisitDateTime(visit.visitedAt)}</span>
              {visit.dangerSigns.length > 0 ? (
                <span className={classes.danger}>
                  <DangerBadge />
                  <span className={classes.detail}>{dangerSignNames(visit.dangerSigns)}</span>
                </span>
              ) : (
                <span className={classes.detail}>{measurementsLabel(visit)}</span>
              )}
            </span>
            <IconChevronRight size={20} className={classes.chevron} aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
