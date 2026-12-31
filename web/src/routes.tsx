import { createBrowserRouter, type RouteObject } from 'react-router';
import { Component as HouseholdsPage } from './features/households/HouseholdsPage';
import { Component as NewHouseholdPage } from './features/households/NewHouseholdPage';
import { Component as HouseholdDetailPage } from './features/households/HouseholdDetailPage';
import { Component as EditHouseholdPage } from './features/households/EditHouseholdPage';
import { Component as AddPersonPage } from './features/people/AddPersonPage';
import { Component as EditPersonPage } from './features/people/EditPersonPage';
import { Component as NewVisitPage } from './features/visits/NewVisitPage';
import { Component as EditVisitPage } from './features/visits/EditVisitPage';
import { Component as LoginRoute } from './features/login/LoginRoute';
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
        Component: HouseholdsPage,
        handle: { header: 'home', title: 'Households', step: '8' } satisfies RouteHandle,
      },
      {
        path: 'households/new',
        Component: NewHouseholdPage,
        handle: {
          header: 'form',
          title: 'New household',
          step: '8',
          ...backToList,
        } satisfies RouteHandle,
      },
      {
        path: 'households/:id',
        Component: HouseholdDetailPage,
        handle: {
          header: 'detail',
          title: 'Household',
          step: '9',
          ...backToList,
        } satisfies RouteHandle,
      },
      {
        path: 'households/:id/edit',
        Component: EditHouseholdPage,
        handle: {
          header: 'form',
          title: 'Edit household',
          step: '8',
          ...backToHousehold,
        } satisfies RouteHandle,
      },
      {
        path: 'households/:id/people/new',
        Component: AddPersonPage,
        handle: {
          header: 'form',
          title: 'Add person',
          step: '9',
          ...backToHousehold,
        } satisfies RouteHandle,
      },
      {
        path: 'clients/:id/edit',
        Component: EditPersonPage,
        handle: {
          header: 'form',
          title: 'Edit person',
          step: '9',
          ...backToClientHousehold,
        } satisfies RouteHandle,
      },
      {
        path: 'clients/:id/visits/new',
        Component: NewVisitPage,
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
        Component: EditVisitPage,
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
  { path: 'login', Component: LoginRoute },
  ...devRoutes,
]);
