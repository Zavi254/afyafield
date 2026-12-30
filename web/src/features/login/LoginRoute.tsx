import { Navigate, useLocation } from 'react-router';
import { useActiveChwId } from '../../hooks/useSession';
import { gateDecision, safeReturnPath } from '../../session/gate';
import { GateFrame } from '../session/GateFrame';
import { LoginPage } from './LoginPage';

function readState(state: unknown): { from?: unknown; loggedOut: boolean } {
  if (typeof state !== 'object' || state === null) return { loggedOut: false };
  return {
    from: 'from' in state ? state.from : undefined,
    loggedOut: 'loggedOut' in state && state.loggedOut === true,
  };
}

export function Component() {
  const activeChwId = useActiveChwId();
  const location = useLocation();
  const { from, loggedOut } = readState(location.state);

  const decision = gateDecision(activeChwId, 'login');
  if (decision === 'wait') return <GateFrame />;
  if (decision === 'to-app') return <Navigate to={safeReturnPath(from)} replace />;

  return <LoginPage loggedOut={loggedOut} />;
}
