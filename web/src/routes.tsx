import { createBrowserRouter, type RouteObject } from 'react-router';
import { ProtectedLayout } from './features/session/ProtectedLayout';
import type { RouteHandle } from './layout/routeHandle';

const backToList = { backTo: '/', backLabel: 'Back to households' } as const;
const backToHousehold = { backTo: '/households/:id', backLabel: 'Back to household' } as const;
const backToClientHousehold = {
  backTo: '/households/:householdId',
  backLabel: 'Back to household',
  backVia: 'client',
} as const;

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
      {
        path: 'households/:id',
        lazy: () => import('./features/households/HouseholdDetailPage'),
        handle: {
          header: 'detail',
          title: 'Household',
          step: '9',
          ...backToList,
        } satisfies RouteHandle,
      },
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
      {
        path: 'households/:id/people/new',
        lazy: () => import('./features/people/AddPersonPage'),
        handle: {
          header: 'form',
          title: 'Add person',
          step: '9',
          ...backToHousehold,
        } satisfies RouteHandle,
      },
      {
        path: 'clients/:id/edit',
        lazy: () => import('./features/people/EditPersonPage'),
        handle: {
          header: 'form',
          title: 'Edit person',
          step: '9',
          ...backToClientHousehold,
        } satisfies RouteHandle,
      },
      {
        path: 'clients/:id/visits/new',
        lazy: () => import('./features/visits/NewVisitPage'),
        handle: {
          header: 'form',
          title: 'New visit',
          step: '10',
          contextHeader: true,
          ...backToClientHousehold,
        } satisfies RouteHandle,
      },
      {
        path: 'visits/:id',
        lazy: () => import('./features/visits/EditVisitPage'),
        handle: {
          header: 'form',
          title: 'Edit visit',
          step: '10',
          contextHeader: true,
          backTo: '/households/:householdId',
          backLabel: 'Back to household',
          backVia: 'visit',
        } satisfies RouteHandle,
      },
    ],
  },
  { path: 'login', lazy: () => import('./features/login/LoginRoute') },
  ...devRoutes,
]);
