import { useOutletContext } from 'react-router';

export interface LayoutContext {
  headerSlot: HTMLElement | null;
}

export function useHeaderSlot(): HTMLElement | null {
  const context = useOutletContext<LayoutContext | undefined>();
  return context?.headerSlot ?? null;
}
