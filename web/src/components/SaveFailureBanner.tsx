import { IconDeviceSdCard } from '@tabler/icons-react';
import type { Ref } from 'react';
import { Banner } from './Banner';

export type SaveFailure = 'storage-full' | 'failed';

interface SaveFailureBannerProps {
  failure: SaveFailure;
  what: string;
  ref?: Ref<HTMLDivElement>;
}

function failureCopy(failure: SaveFailure, what: string): string {
  return failure === 'storage-full'
    ? `Phone storage is full - This ${what} was NOT saved. Free up space and tap Save again. Your earlier records are safe.`
    : `Couldn't save on this phone - This ${what} was NOT saved. Tap Save again.`;
}

export function SaveFailureBanner({ failure, what, ref }: SaveFailureBannerProps) {
  return (
    <div ref={ref} tabIndex={-1} style={{ outline: 'none' }}>
      <Banner tone="error" solid icon={<IconDeviceSdCard size={24} aria-hidden />}>
        {failureCopy(failure, what)}
      </Banner>
    </div>
  );
}
