export type GateArea = 'app' | 'login';
export type GateDecision = 'wait' | 'allow' | 'to-login' | 'to-app';

export function gateDecision(activeChwId: string | null | undefined, area: GateArea): GateDecision {
  if (activeChwId === undefined) return 'wait';
  if (activeChwId) return area === 'app' ? 'allow' : 'to-app';
  return area === 'app' ? 'to-login' : 'allow';
}

export function safeReturnPath(from: unknown): string {
  if (typeof from !== 'string') return '/';
  if (!from.startsWith('/') || from.startsWith('//') || from.includes('\\')) return '/';
  if (from === '/login' || from.startsWith('/login?') || from.startsWith('/login#')) return '/';
  return from;
}
