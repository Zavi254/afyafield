import type { HeaderVariant } from './AppHeader';

export interface RouteHandle {
  header: HeaderVariant;
  title: string;
  step: string;
  backTo?: string;
  backLabel?: string;
}

export function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null && 'header' in value && 'title' in value;
}
