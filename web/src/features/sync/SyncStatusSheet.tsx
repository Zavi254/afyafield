import { Drawer } from '@mantine/core';
import { Banner } from '../../components/Banner';
import { SecondaryButton } from '../../components/SecondaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { formatLastSync, formatStorageUsed, recordsLabel } from '../../lib/format';
import { color } from '../../theme/tokens';
import classes from './SyncStatusSheet.module.css';

interface SyncStatusSheetProps {
  opened: boolean;
  onClose: () => void;
  online: boolean;
  pendingCount: number;
  lastSyncAt: string | undefined;
  storageUsedBytes: number | null;
}

export function SyncStatusSheet({
  opened,
  onClose,
  online,
  pendingCount,
  lastSyncAt,
  storageUsedBytes,
}: SyncStatusSheetProps) {
  return (
    <Drawer.Root opened={opened} onClose={onClose} position="bottom" size="auto" padding={0}>
      <Drawer.Overlay color={color.onSurface} backgroundOpacity={0.6} />
      <Drawer.Content className={classes.content}>
        <div className={classes.inner}>
          <div className={classes.handle} aria-hidden="true" />
          <Drawer.Title component="h1" className={classes.title}>
            Sync status
          </Drawer.Title>

          <div className={classes.rows}>
            <div className={classes.row}>
              <div className={classes.line}>
                <span className={classes.label}>Connection</span>
                <StatusBadge online={online} role="status" />
              </div>
              <p className={classes.hint}>
                {online ? 'You have signal.' : 'No signal. You can keep working.'}
              </p>
            </div>

            <div className={classes.row}>
              <div className={classes.line}>
                <span className={classes.label}>Waiting to sync</span>
                <span className={classes.valueStrong}>{recordsLabel(pendingCount)}</span>
              </div>
              <p className={classes.hint}>Only your records are counted.</p>
            </div>

            <div className={classes.row}>
              <div className={classes.line}>
                <span className={classes.label}>Last sync</span>
                <span className={classes.value}>{formatLastSync(lastSyncAt)}</span>
              </div>
            </div>
          </div>

          <Banner tone="info" title="Syncing isn't switched on yet">
            Your records are saved safely on this phone. In this version nothing is sent to the
            server, so this number only goes up.
          </Banner>

          {storageUsedBytes === null ? null : (
            <div className={classes.storage}>
              <span className={classes.label}>Phone storage</span>
              <span className={classes.value}>{formatStorageUsed(storageUsedBytes)}</span>
            </div>
          )}

          <SecondaryButton onClick={onClose}>Close</SecondaryButton>
        </div>
      </Drawer.Content>
    </Drawer.Root>
  );
}
