import { useEffect, useState } from 'react';

export function useStorageUsage(enabled: boolean): number | null {
  const [usage, setUsage] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled || !navigator.storage?.estimate) return;
    let cancelled = false;
    navigator.storage
      .estimate()
      .then(({ usage: used }) => {
        if (!cancelled) setUsage(typeof used === 'number' ? used : null);
      })
      .catch(() => {
        if (!cancelled) setUsage(null);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return usage;
}
