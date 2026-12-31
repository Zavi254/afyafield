import { createBrowserRouter, type RouteObject } from 'react-router';
import { ProtectedLayout } from './features/session/ProtectedLayout';
import type { RouteHandle } from './layout/routeHandle';

const comingSoon = () => import('./pages/ComingSoonPage');

function placeholder(path: string, handle: RouteHandle): RouteObject {
  return { path, lazy: comingSoon, handle };
}

const backToList = { backTo: '/', backLabel: 'Back to households' } as const;
const backToHousehold = { backTo: '/households/:id', backLabel: 'Back to household' } as const;

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [{ path: 'dev', lazy: () => import('./dev/DevPage') }]
  : [];

export const router = createBrowserRouter([
  {
    element: <ProtectedLayout />,
    children: [
      {
        path: '/',
        lazy: () => import('./features/households/HouseholdsPage'),
        handle: { header: 'home', title: 'Households', step: '8' } satisfies RouteHandle,
      },
      {
        path: 'households/new',
        lazy: () => import('./features/households/NewHouseholdPage'),
        handle: {
          header: 'form',
          title: 'New household',
          step: '8',
          ...backToList,
        } satisfies RouteHandle,
      },
      placeholder('households/:id', {
        header: 'detail',
        title: 'Household',
        step: '9',
        ...backToList,
      }),
      {
        path: 'households/:id/edit',
        lazy: () => import('./features/households/EditHouseholdPage'),
        handle: {
          header: 'form',
          title: 'Edit household',
          step: '8',
          ...backToHousehold,
        } satisfies RouteHandle,
      },
      placeholder('households/:id/people/new', {
        header: 'form',
        title: 'Add person',
        step: '9',
        ...backToHousehold,
      }),
      placeholder('clients/:id/edit', {
        header: 'form',
        title: 'Edit person',
        step: '9',
        ...backToList,
      }),
      placeholder('clients/:id/visits/new', {
        header: 'form',
        title: 'New visit',
        step: '10',
        ...backToList,
      }),
      placeholder('visits/:id', {
        header: 'form',
        title: 'Edit visit',
        step: '10',
        ...backToList,
      }),
    ],
  },
  { path: 'login', lazy: () => import('./features/login/LoginRoute') },
  ...devRoutes,
]);
