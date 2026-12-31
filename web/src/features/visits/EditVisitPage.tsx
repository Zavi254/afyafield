import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { RecordNotFound } from '../../components/RecordNotFound';
import type { LocalClient, LocalVisit } from '../../db';
import { repoFor } from '../../db/repo';
import { flashState } from '../../hooks/useFlashNotice';
import { useActiveChwId } from '../../hooks/useSession';
import { visitTimeLabel } from '../../lib/dates';
import { saveVisit } from './saveVisit';
import { visitToValues } from './visitForm';
import { VisitContext } from './VisitContext';
import { VisitForm } from './VisitForm';

function EditVisitForm({
  chwId,
  visit,
  client,
}: {
  chwId: string;
  visit: LocalVisit;
  client: LocalClient;
}) {
  const navigate = useNavigate();
  const repo = useMemo(() => repoFor(chwId), [chwId]);
  const detailPath = `/households/${client.householdId}`;

  return (
    <>
      <VisitContext
        heading="Edit visit for"
        name={client.name}
        type={client.type}
        timeLabel={visitTimeLabel(visit.visitedAt)}
      />
      <VisitForm
        initialValues={visitToValues(visit)}
        clientType={client.type}
        isEdit
        onSubmit={(values) => saveVisit(repo, values, { existing: visit })}
        onSaved={(outcome) =>
          void navigate(detailPath, {
            replace: true,
            state: outcome.status === 'updated' ? flashState('visit-saved') : null,
          })
        }
        onNotFound={() => void navigate('/', { replace: true })}
      />
    </>
  );
}

function EditVisit({ chwId, id }: { chwId: string; id: string }) {
  const found = useLiveQuery(async () => {
    const repo = repoFor(chwId);
    const visit = await repo.getVisit(id);
    const client = visit ? await repo.getClient(visit.clientId) : undefined;
    return { visit, client };
  }, [chwId, id]);

  if (!found) return null;
  if (!found.visit || !found.client) return <RecordNotFound title="This visit isn't on this phone" />;
  return <EditVisitForm key={found.visit.id} chwId={chwId} visit={found.visit} client={found.client} />;
}

export function Component() {
  const chwId = useActiveChwId();
  const { id } = useParams();
  return chwId && id ? <EditVisit chwId={chwId} id={id} /> : null;
}
