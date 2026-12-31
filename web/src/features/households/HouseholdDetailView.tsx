import { Skeleton } from '@mantine/core';
import { IconUserPlus } from '@tabler/icons-react';
import { Link } from 'react-router';
import { Banner } from '../../components/Banner';
import { BottomActionBar } from '../../components/BottomActionBar';
import { EmptyState } from '../../components/EmptyState';
import { PrimaryButton } from '../../components/PrimaryButton';
import { FLASH_COPY, type FlashNotice } from '../../hooks/useFlashNotice';
import { PersonCard } from '../people/PersonCard';
import type { PersonRow } from '../people/personRows';
import classes from './HouseholdDetailView.module.css';

interface HouseholdSummary {
  id: string;
  headName: string;
  village: string;
  notes?: string | undefined;
}

interface HouseholdDetailViewProps {
  household: HouseholdSummary;
  people: readonly PersonRow[];
  notice: FlashNotice | undefined;
  now?: Date;
}

export function HouseholdDetailSkeleton() {
  return (
    <div className={classes.skeleton} aria-hidden="true">
      <Skeleton height={30} width="60%" radius="sm" />
      <Skeleton height={20} width="30%" radius="sm" />
      <Skeleton height={140} radius="md" />
    </div>
  );
}

export function HouseholdDetailView({ household, people, notice, now }: HouseholdDetailViewProps) {
  return (
    <>
      {notice ? <Banner tone="success">{FLASH_COPY[notice]}</Banner> : null}

      <section className={classes.heading}>
        <div className={classes.headText}>
          <h1 className={classes.title}>{household.headName}</h1>
          <p className={classes.village}>{household.village}</p>
          {household.notes ? <p className={classes.notes}>{household.notes}</p> : null}
        </div>
        <Link to={`/households/${household.id}/edit`} className={classes.edit}>
          Edit household
        </Link>
      </section>

      <section aria-label="People in household" className={classes.people}>
        <h2 className={classes.peopleTitle}>People ({people.length})</h2>

        {people.length === 0 ? (
          <EmptyState icon={<IconUserPlus size={24} />} title="No one added yet">
            Add the mother or a child to start logging visits.
          </EmptyState>
        ) : (
          people.map((person) => <PersonCard key={person.id} person={person} now={now} />)
        )}
      </section>

      <BottomActionBar>
        <PrimaryButton component={Link} to={`/households/${household.id}/people/new`} h={56}>
          Add person
        </PrimaryButton>
      </BottomActionBar>
    </>
  );
}
