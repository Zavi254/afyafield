import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

export type FlashNotice = 'household-saved';

export interface FlashState {
  notice: FlashNotice;
}

const DISMISS_AFTER_MS = 4000;

export function flashState(notice: FlashNotice): FlashState {
  return { notice };
}

function readNotice(state: unknown): FlashNotice | undefined {
  if (typeof state !== 'object' || state === null || !('notice' in state)) return undefined;
  return state.notice === 'household-saved' ? state.notice : undefined;
}

export function useFlashNotice(): FlashNotice | undefined {
  const location = useLocation();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(() => readNotice(location.state));

  useEffect(() => {
    if (!readNotice(location.state)) return;
    void navigate(
      { pathname: location.pathname, search: location.search },
      { replace: true, state: null },
    );
  }, [location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return notice;
}
