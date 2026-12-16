import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

const PORTAL_ROLES = ['portal-user'] as const;
const WORKSPACE_ROLES = ['administrator', 'engineer', 'manager'] as const;

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'portal',
    canActivate: [authGuard],
    data: { roles: [...PORTAL_ROLES] },
    loadComponent: () =>
      import('./layout/portal-shell.component').then((m) => m.PortalShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'requests' },
      {
        path: 'requests',
        canActivate: [authGuard],
        data: { roles: [...PORTAL_ROLES] },
        loadComponent: () =>
          import('./features/portal/portal-requests-page.component').then(
            (m) => m.PortalRequestsPageComponent,
          ),
      },
      {
        path: 'new',
        canActivate: [authGuard],
        data: { roles: [...PORTAL_ROLES] },
        loadComponent: () =>
          import('./features/portal/portal-new-request-page.component').then(
            (m) => m.PortalNewRequestPageComponent,
          ),
      },
      {
        path: 'requests/:id',
        canActivate: [authGuard],
        data: { roles: [...PORTAL_ROLES] },
        loadComponent: () =>
          import('./features/portal/portal-request-card-page.component').then(
            (m) => m.PortalRequestCardPageComponent,
          ),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      {
        path: 'dashboard',
        canActivate: [authGuard],
        data: { roles: [...WORKSPACE_ROLES] },
        loadComponent: () =>
          import('./features/dashboard/dashboard-page.component').then(
            (m) => m.DashboardPageComponent,
          ),
      },
      {
        path: 'requests',
        canActivate: [authGuard],
        data: { roles: [...WORKSPACE_ROLES] },
        loadChildren: () =>
          import('./features/requests/requests.routes').then((m) => m.REQUESTS_ROUTES),
      },
      {
        path: 'assets',
        canActivate: [authGuard],
        data: { roles: ['administrator', 'engineer'] },
        loadChildren: () => import('./features/assets/assets.routes').then((m) => m.ASSETS_ROUTES),
      },
      {
        path: 'reports',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/shared/feature-placeholder.component').then(
            (m) => m.FeaturePlaceholderComponent,
          ),
        data: {
          roles: ['administrator', 'manager'],
          eyebrow: 'Аналитика',
          title: 'Отчеты',
          description: 'Сводные отчеты по активам и заявкам.',
          icon: 'fact_check',
          metric: '0',
          metricLabel: 'Готовых отчетов',
        },
      },
      {
        path: 'administration',
        canActivate: [authGuard],
        data: { roles: ['administrator'] },
        loadChildren: () =>
          import('./features/administration/administration.routes').then(
            (m) => m.ADMINISTRATION_ROUTES,
          ),
      },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
