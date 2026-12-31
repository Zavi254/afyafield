import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { RecordNotFound } from '../../components/RecordNotFound';
import type { LocalClient } from '../../db';
import { repoFor } from '../../db/repo';
import { flashState } from '../../hooks/useFlashNotice';
import { useActiveChwId } from '../../hooks/useSession';
import { visitTimeLabel } from '../../lib/dates';
import { saveVisit } from './saveVisit';
import { emptyVisitValues } from './visitForm';
import { VisitContext } from './VisitContext';
import { VisitForm } from './VisitForm';

function NewVisitForm({ chwId, client }: { chwId: string; client: LocalClient }) {
  const navigate = useNavigate();
  const repo = useMemo(() => repoFor(chwId), [chwId]);
  const [openedAt] = useState(() => new Date().toISOString());
  const detailPath = `/households/${client.householdId}`;

  return (
    <>
      <VisitContext
        heading="New visit for"
        name={client.name}
        type={client.type}
        timeLabel={visitTimeLabel(openedAt)}
      />
      <VisitForm
        initialValues={emptyVisitValues}
        clientType={client.type}
        isEdit={false}
        onSubmit={(values) => saveVisit(repo, values, { clientId: client.id, visitedAt: openedAt })}
        onSaved={() => void navigate(detailPath, { replace: true, state: flashState('visit-saved') })}
        onNotFound={() => void navigate('/', { replace: true })}
      />
    </>
  );
}

function NewVisit({ chwId, id }: { chwId: string; id: string }) {
  const found = useLiveQuery(async () => ({ client: await repoFor(chwId).getClient(id) }), [chwId, id]);

  if (!found) return null;
  if (!found.client) return <RecordNotFound title="This person isn't on this phone" />;
  return <NewVisitForm key={found.client.id} chwId={chwId} client={found.client} />;
}

export function Component() {
  const chwId = useActiveChwId();
  const { id } = useParams();
  return chwId && id ? <NewVisit chwId={chwId} id={id} /> : null;
}
