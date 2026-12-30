import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppLayout } from './layout/AppLayout';
import type { RouteHandle } from './layout/routeHandle';

const comingSoon = () => import('./pages/ComingSoonPage');

function placeholder(path: string, handle: RouteHandle): RouteObject {
  return { path, lazy: comingSoon, handle };
}

const backToList = { backTo: '/', backLabel: 'Back to households' } as const;
const backToHousehold = { backTo: '/households/:id', backLabel: 'Back to household' } as const;

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'dev',
        lazy: () => import('./dev/DevPage'),
        handle: { header: 'detail', title: 'Dev tools', step: '7a', ...backToList },
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      placeholder('/', { header: 'home', title: 'Households', step: '8' }),
      placeholder('households/new', {
        header: 'form',
        title: 'New household',
        step: '8',
        ...backToList,
      }),
      placeholder('households/:id', {
        header: 'detail',
        title: 'Household',
        step: '9',
        ...backToList,
      }),
      placeholder('households/:id/edit', {
        header: 'form',
        title: 'Edit household',
        step: '8',
        ...backToHousehold,
      }),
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
      ...devRoutes,
    ],
  },
  {
    path: 'login',
    lazy: comingSoon,
    handle: { header: 'form', title: 'Sign in', step: '7b' } satisfies RouteHandle,
  },
]);
