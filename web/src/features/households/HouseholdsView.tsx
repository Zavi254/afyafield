import { Skeleton } from '@mantine/core';
import { IconHomePlus, IconSearchOff } from '@tabler/icons-react';
import { Link } from 'react-router';
import { Banner } from '../../components/Banner';
import { BottomActionBar } from '../../components/BottomActionBar';
import { EmptyState } from '../../components/EmptyState';
import { InteractiveCard } from '../../components/InteractiveCard';
import { NeutralBadge } from '../../components/NeutralBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SearchBar } from '../../components/SearchBar';
import { SecondaryButton } from '../../components/SecondaryButton';
import { householdsLabel, peopleLabel } from '../../lib/format';
import type { HouseholdRow } from './householdList';
import classes from './HouseholdsView.module.css';

interface HouseholdsViewProps {
  rows: readonly HouseholdRow[] | undefined;
  visibleRows: readonly HouseholdRow[];
  term: string;
  onTermChange: (term: string) => void;
  saved: boolean;
}

function ListSkeleton() {
  return (
    <div className={classes.list} aria-hidden="true">
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} height={72} radius="md" />
      ))}
    </div>
  );
}

export function HouseholdsView({ rows, visibleRows, term, onTermChange, saved }: HouseholdsViewProps) {
  const loading = rows === undefined;
  const trimmed = term.trim();
  const noResults = !loading && rows.length > 0 && visibleRows.length === 0;

  return (
    <>
      {saved ? <Banner tone="success">Household saved on this phone</Banner> : null}

      <section className={classes.heading}>
        <h1 className={classes.title}>Households</h1>
        {loading ? (
          <Skeleton height={14} width={96} radius="sm" aria-hidden="true" />
        ) : (
          <p className={classes.count}>{householdsLabel(rows.length)}</p>
        )}
      </section>

      <SearchBar value={term} onChange={onTermChange} emphasized={noResults} />

      {loading ? <ListSkeleton /> : null}

      {!loading && rows.length === 0 ? (
        <EmptyState icon={<IconHomePlus size={24} />} title="No households yet">
          Add the first household you visit. It saves on this phone, no signal needed.
        </EmptyState>
      ) : null}

      {noResults ? (
        <EmptyState
          icon={<IconSearchOff size={24} />}
          action={
            <SecondaryButton fullWidth={false} h={48} px={20} onClick={() => onTermChange('')}>
              Clear search
            </SecondaryButton>
          }
        >
          No household matches &quot;{trimmed}&quot;.
        </EmptyState>
      ) : null}

      {visibleRows.length > 0 ? (
        <section className={classes.list} aria-label="Household list">
          {visibleRows.map((row) => (
            <InteractiveCard
              key={row.id}
              to={`/households/${row.id}`}
              title={row.headName}
              subtitle={row.village}
              trailing={
                row.clientCount > 0 ? (
                  <span>{peopleLabel(row.clientCount)}</span>
                ) : (
                  <NeutralBadge>No clients yet</NeutralBadge>
                )
              }
            />
          ))}
        </section>
      ) : null}

      <BottomActionBar>
        <PrimaryButton component={Link} to="/households/new" h={56}>
          Add household
        </PrimaryButton>
      </BottomActionBar>
    </>
  );
}
