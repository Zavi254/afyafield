import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { repoFor } from '../../db/repo';
import { flashState } from '../../hooks/useFlashNotice';
import { useActiveChwId } from '../../hooks/useSession';
import { HouseholdForm } from './HouseholdForm';
import { emptyHouseholdValues } from './householdForm';
import { saveHousehold } from './saveHousehold';
import { useRecentVillages } from './useRecentVillages';

function NewHouseholdForm({ chwId }: { chwId: string }) {
  const navigate = useNavigate();
  const repo = useMemo(() => repoFor(chwId), [chwId]);
  const villages = useRecentVillages(chwId);

  return (
    <HouseholdForm
      initialValues={emptyHouseholdValues}
      villages={villages}
      cancelTo="/"
      onSubmit={(values) => saveHousehold(repo, values)}
      onSaved={() => void navigate('/', { replace: true, state: flashState('household-saved') })}
      onNotFound={() => void navigate('/', { replace: true })}
    />
  );
}

export function Component() {
  const chwId = useActiveChwId();
  return chwId ? <NewHouseholdForm chwId={chwId} /> : null;
}
