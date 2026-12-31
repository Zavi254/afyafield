import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { RecordNotFound } from '../../components/RecordNotFound';
import { repoFor } from '../../db/repo';
import { flashState } from '../../hooks/useFlashNotice';
import { useActiveChwId } from '../../hooks/useSession';
import { emptyPersonValues } from './personForm';
import { PersonForm } from './PersonForm';
import { savePerson } from './savePerson';

function AddPersonForm({
  chwId,
  householdId,
  hasMother,
}: {
  chwId: string;
  householdId: string;
  hasMother: boolean;
}) {
  const navigate = useNavigate();
  const repo = useMemo(() => repoFor(chwId), [chwId]);
  const detailPath = `/households/${householdId}`;

  return (
    <PersonForm
      initialValues={emptyPersonValues(hasMother)}
      cancelTo={detailPath}
      onSubmit={(values) => savePerson(repo, values, { householdId })}
      onSaved={() => void navigate(detailPath, { replace: true, state: flashState('person-saved') })}
      onNotFound={() => void navigate('/', { replace: true })}
    />
  );
}

function AddPerson({ chwId, id }: { chwId: string; id: string }) {
  const found = useLiveQuery(async () => {
    const repo = repoFor(chwId);
    const household = await repo.getHousehold(id);
    if (!household) return { household: undefined, hasMother: false };
    const clients = await repo.listClients(id);
    return { household, hasMother: clients.some((c) => c.type === 'mother') };
  }, [chwId, id]);

  if (!found) return null;
  if (!found.household) return <RecordNotFound title="This household isn't on this phone" />;
  return <AddPersonForm key={found.household.id} chwId={chwId} householdId={id} hasMother={found.hasMother} />;
}

export function Component() {
  const chwId = useActiveChwId();
  const { id } = useParams();
  return chwId && id ? <AddPerson chwId={chwId} id={id} /> : null;
}
