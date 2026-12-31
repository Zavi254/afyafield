import { useLiveQuery } from 'dexie-react-hooks';
import { useParams } from 'react-router';
import { repoFor } from '../../db/repo';
import { useFlashNotice } from '../../hooks/useFlashNotice';
import { useActiveChwId } from '../../hooks/useSession';
import { buildPersonRows } from '../people/personRows';
import { HouseholdDetailSkeleton, HouseholdDetailView } from './HouseholdDetailView';
import { HouseholdNotFound } from './HouseholdNotFound';

function HouseholdDetail({ chwId, id }: { chwId: string; id: string }) {
  const notice = useFlashNotice();
  const data = useLiveQuery(async () => {
    const repo = repoFor(chwId);
    const household = await repo.getHousehold(id);
    if (!household) return { household: undefined, people: [] };
    const clients = await repo.listClients(id);
    const visits = await repo.listVisitsForClients(clients.map((c) => c.id));
    return { household, people: buildPersonRows(clients, visits) };
  }, [chwId, id]);

  if (!data) return <HouseholdDetailSkeleton />;
  if (!data.household) return <HouseholdNotFound />;
  return <HouseholdDetailView household={data.household} people={data.people} notice={notice} />;
}

export function Component() {
  const chwId = useActiveChwId();
  const { id } = useParams();
  return chwId && id ? <HouseholdDetail chwId={chwId} id={id} /> : null;
}
