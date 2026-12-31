import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useActiveChwId } from '../../hooks/useSession';
import { useFlashNotice } from '../../hooks/useFlashNotice';
import { filterHouseholdRows } from './householdList';
import { HouseholdsView } from './HouseholdsView';
import { useHouseholdRows } from './useHouseholdRows';

export function Component() {
  const chwId = useActiveChwId();
  const rows = useHouseholdRows(chwId);
  const notice = useFlashNotice();
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(() => params.get('q') ?? '');

  const visibleRows = useMemo(() => filterHouseholdRows(rows ?? [], term), [rows, term]);

  const handleTermChange = (next: string) => {
    setTerm(next);
    setParams(next.trim() ? { q: next } : {}, { replace: true });
  };

  return (
    <HouseholdsView
      rows={rows}
      visibleRows={visibleRows}
      term={term}
      onTermChange={handleTermChange}
      saved={notice === 'household-saved'}
    />
  );
}
