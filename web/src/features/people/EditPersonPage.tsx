import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { RecordNotFound } from '../../components/RecordNotFound';
import type { LocalClient } from '../../db';
import { repoFor } from '../../db/repo';
import { flashState } from '../../hooks/useFlashNotice';
import { useActiveChwId } from '../../hooks/useSession';
import { personToValues } from './personForm';
import { PersonForm } from './PersonForm';
import { savePerson } from './savePerson';

function EditPersonForm({ chwId, client }: { chwId: string; client: LocalClient }) {
  const navigate = useNavigate();
  const repo = useMemo(() => repoFor(chwId), [chwId]);
  const detailPath = `/households/${client.householdId}`;

  return (
    <PersonForm
      initialValues={personToValues(client)}
      cancelTo={detailPath}
      onSubmit={(values) => savePerson(repo, values, { existing: client })}
      onSaved={(outcome) =>
        void navigate(detailPath, {
          replace: true,
          state: outcome.status === 'updated' ? flashState('person-saved') : null,
        })
      }
      onNotFound={() => void navigate('/', { replace: true })}
    />
  );
}

function EditPerson({ chwId, id }: { chwId: string; id: string }) {
  const found = useLiveQuery(async () => ({ client: await repoFor(chwId).getClient(id) }), [chwId, id]);

  if (!found) return null;
  if (!found.client) return <RecordNotFound title="This person isn't on this phone" />;
  return <EditPersonForm key={found.client.id} chwId={chwId} client={found.client} />;
}

export function Component() {
  const chwId = useActiveChwId();
  const { id } = useParams();
  return chwId && id ? <EditPerson chwId={chwId} id={id} /> : null;
}
