import { VisuallyHidden } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useState } from 'react';
import { Outlet, useMatches } from 'react-router';
import { LogoutDialog } from '../features/session/LogoutDialog';
import { SyncStatusSheet } from '../features/sync/SyncStatusSheet';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePendingCount } from '../hooks/usePendingCount';
import { useActiveChwId, useActiveSession, useLastSyncAt } from '../hooks/useSession';
import { useStorageUsage } from '../hooks/useStorageUsage';
import { recordsLabel } from '../lib/format';
import { AppHeader } from './AppHeader';
import classes from './AppLayout.module.css';
import { backTargetFor, isRouteHandle } from './routeHandle';
import type { LayoutContext } from './headerSlot';
import { useBackHousehold } from './useBackHousehold';

interface AppLayoutProps {
  onLogout?: () => void | Promise<void>;
}

export function AppLayout({ onLogout }: AppLayoutProps) {
  const online = useOnlineStatus();
  const chwId = useActiveChwId();
  const session = useActiveSession();
  const pendingCount = usePendingCount(chwId);
  const lastSyncAt = useLastSyncAt();
  const [syncOpen, sync] = useDisclosure(false);
  const [logoutOpen, logout] = useDisclosure(false);
  const storageUsedBytes = useStorageUsage(syncOpen);

  const matches = useMatches();
  const current = matches.at(-1);
  const handle = isRouteHandle(current?.handle) ? current.handle : undefined;
  const params = current?.params ?? {};
  const householdId = useBackHousehold(handle?.backVia, params.id, chwId);
  const back = backTargetFor(handle, params, householdId);
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);
  const outletContext: LayoutContext = { headerSlot };

  return (
    <div className={classes.frame}>
      <AppHeader
        variant={handle?.header ?? 'home'}
        title={handle?.title}
        backTo={back.to}
        backLabel={back.label}
        contextSlot={handle?.contextHeader ? setHeaderSlot : undefined}
        online={online}
        pendingCount={pendingCount}
        email={session?.email}
        onOpenSync={sync.open}
        onLogout={logout.open}
      />
      <VisuallyHidden aria-live="polite">{recordsLabel(pendingCount)} pending</VisuallyHidden>
      <main className={classes.main}>
        <Outlet context={outletContext} />
      </main>
      <SyncStatusSheet
        opened={syncOpen}
        onClose={sync.close}
        online={online}
        pendingCount={pendingCount}
        lastSyncAt={lastSyncAt}
        storageUsedBytes={storageUsedBytes}
      />
      <LogoutDialog
        opened={logoutOpen}
        online={online}
        pendingCount={pendingCount}
        onStay={logout.close}
        onConfirm={() => {
          logout.close();
          void onLogout?.();
        }}
      />
    </div>
  );
}
