import type { Household } from '@afyafield/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { repoFor } from '../../db/repo';
import { flashState } from '../../hooks/useFlashNotice';
import { useActiveChwId } from '../../hooks/useSession';
import { HouseholdForm } from './HouseholdForm';
import { householdToValues } from './householdForm';
import { HouseholdNotFound } from './HouseholdNotFound';
import { saveHousehold } from './saveHousehold';
import { useRecentVillages } from './useRecentVillages';

function EditHouseholdForm({ chwId, household }: { chwId: string; household: Household }) {
  const navigate = useNavigate();
  const repo = useMemo(() => repoFor(chwId), [chwId]);
  const villages = useRecentVillages(chwId);
  const detailPath = `/households/${household.id}`;

  return (
    <HouseholdForm
      initialValues={householdToValues(household)}
      villages={villages}
      cancelTo={detailPath}
      onSubmit={(values) => saveHousehold(repo, values, household)}
      onSaved={(outcome) =>
        void navigate(detailPath, {
          replace: true,
          state: outcome.status === 'updated' ? flashState('household-saved') : null,
        })
      }
      onNotFound={() => void navigate('/', { replace: true })}
    />
  );
}

function EditHousehold({ chwId, id }: { chwId: string; id: string }) {
  const found = useLiveQuery(async () => ({ household: await repoFor(chwId).getHousehold(id) }), [chwId, id]);

  if (!found) return null;
  if (!found.household) return <HouseholdNotFound />;
  return <EditHouseholdForm key={found.household.id} chwId={chwId} household={found.household} />;
}

export function Component() {
  const chwId = useActiveChwId();
  const { id } = useParams();
  return chwId && id ? <EditHousehold chwId={chwId} id={id} /> : null;
}
