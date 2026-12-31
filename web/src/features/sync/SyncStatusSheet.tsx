import { FocusTrap, Portal } from '@mantine/core';
import { useFocusReturn, useId } from '@mantine/hooks';
import { useEffect } from 'react';
import { Banner } from '../../components/Banner';
import { SecondaryButton } from '../../components/SecondaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { formatLastSync, formatStorageUsed, recordsLabel } from '../../lib/format';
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
  const titleId = useId();
  useFocusReturn({ opened, shouldReturnFocus: true });

  useEffect(() => {
    if (!opened) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [opened, onClose]);

  if (!opened) return null;

  return (
    <Portal>
      <div
        className={classes.overlay}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <FocusTrap active>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={classes.content}
          >
        <div className={classes.inner}>
          <div className={classes.handle} aria-hidden="true" />
          <h1 id={titleId} className={classes.title}>
            Sync status
          </h1>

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
          </section>
        </FocusTrap>
      </div>
    </Portal>
  );
}
