import type { HeaderVariant } from './AppHeader';

export type BackVia = 'client' | 'visit';

export interface RouteHandle {
  header: HeaderVariant;
  title: string;
  step: string;
  backTo?: string;
  backLabel?: string;
  backVia?: BackVia;
  contextHeader?: boolean;
}

export interface BackTarget {
  to: string | undefined;
  label: string | undefined;
}

const FALLBACK: BackTarget = { to: '/', label: 'Back to households' };

// Routes with `backVia` need the record's household id; until it resolves (or if the record is
// missing) the safe target is the households list.
export function backTargetFor(
  handle: Pick<RouteHandle, 'backTo' | 'backLabel' | 'backVia'> | undefined,
  params: Readonly<Record<string, string | undefined>>,
  householdId: string | undefined,
): BackTarget {
  if (!handle?.backTo) return { to: undefined, label: handle?.backLabel };
  if (handle.backVia && !householdId) return FALLBACK;
  const to = handle.backTo.replace(/:([A-Za-z]+)/g, (token, name: string) => {
    const value = name === 'householdId' ? householdId : params[name];
    return value ? encodeURIComponent(value) : token;
  });
  return { to, label: handle.backLabel };
}

export function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null && 'header' in value && 'title' in value;
}
