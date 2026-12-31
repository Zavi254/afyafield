import { Button, Collapse } from '@mantine/core';
import { IconChevronDown, IconChevronUp } from '@tabler/icons-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ActionCard } from '../../components/ActionCard';
import { NeutralBadge } from '../../components/NeutralBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ageLabel, ageWords } from '../../lib/age';
import classes from './PersonCard.module.css';
import { lastVisitLabel, type PersonRow } from './personRows';
import { VisitHistory } from './VisitHistory';

const ROLE_LABEL = { mother: 'Mother', child: 'Child' } as const;
const SEX_LABEL = { female: 'Female', male: 'Male' } as const;

interface PersonCardProps {
  person: PersonRow;
  now?: Date;
}

export function PersonCard({ person, now: nowProp }: PersonCardProps) {
  const [openedAt] = useState(() => new Date());
  const now = nowProp ?? openedAt;
  const [expanded, setExpanded] = useState(false);
  const historyId = `visits-${person.id}`;
  const count = person.visits.length;
  const role = ROLE_LABEL[person.type];

  return (
    <ActionCard aria-label={`${person.name}, ${role.toLowerCase()}, ${ageWords(person.dateOfBirth, now)}`}>
      <div className={classes.top}>
        <div className={classes.info}>
          <div className={classes.nameRow}>
            <h3 className={classes.name}>{person.name}</h3>
            <NeutralBadge>{role}</NeutralBadge>
          </div>
          <p className={classes.meta}>
            {SEX_LABEL[person.sex]}, {ageLabel(person.dateOfBirth, now)}
          </p>
          <p className={count > 0 ? classes.last : classes.meta}>{lastVisitLabel(person)}</p>
        </div>
        <Link
          to={`/clients/${person.id}/edit`}
          className={classes.edit}
          aria-label={`Edit ${person.name}`}
        >
          Edit
        </Link>
      </div>

      <div className={classes.footer}>
        <PrimaryButton
          component={Link}
          to={`/clients/${person.id}/visits/new`}
          fullWidth={false}
          h={52}
          className={classes.newVisit}
        >
          New visit
        </PrimaryButton>
        <Button
          variant="default"
          fullWidth={false}
          h={52}
          fw={600}
          disabled={count === 0}
          aria-expanded={count === 0 ? undefined : expanded}
          aria-controls={count === 0 ? undefined : historyId}
          className={`${classes.toggle} ${expanded ? classes.toggleOpen : ''}`}
          rightSection={
            count === 0 ? undefined : expanded ? (
              <IconChevronUp size={18} aria-hidden />
            ) : (
              <IconChevronDown size={18} aria-hidden />
            )
          }
          onClick={() => setExpanded((open) => !open)}
        >
          {count === 0 ? 'No visits yet' : `Visits (${count})`}
        </Button>
      </div>

      {count > 0 ? (
        <Collapse expanded={expanded}>
          <VisitHistory id={historyId} personName={person.name} visits={person.visits} />
        </Collapse>
      ) : null}
    </ActionCard>
  );
}
