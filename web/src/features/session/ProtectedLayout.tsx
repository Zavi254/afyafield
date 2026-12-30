import { Navigate, useLocation, useNavigate } from 'react-router';
import { useActiveChwId } from '../../hooks/useSession';
import { AppLayout } from '../../layout/AppLayout';
import { gateDecision } from '../../session/gate';
import { signOut } from '../../session/session';
import { GateFrame } from './GateFrame';

export function ProtectedLayout() {
  const activeChwId = useActiveChwId();
  const location = useLocation();
  const navigate = useNavigate();

  const decision = gateDecision(activeChwId, 'app');
  if (decision === 'wait') return <GateFrame />;
  if (decision === 'to-login') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }

  const handleLogout = async () => {
    await signOut();
    await navigate('/login', { replace: true, state: { loggedOut: true } });
  };

  return <AppLayout onLogout={handleLogout} />;
}
