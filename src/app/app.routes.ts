import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'portal',
    loadComponent: () =>
      import('./layout/portal-shell.component').then((m) => m.PortalShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'requests' },
      {
        path: 'requests',
        loadComponent: () =>
          import('./features/portal/portal-requests-page.component').then(
            (m) => m.PortalRequestsPageComponent,
          ),
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./features/portal/portal-new-request-page.component').then(
            (m) => m.PortalNewRequestPageComponent,
          ),
      },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./layout/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-page.component').then(
            (m) => m.DashboardPageComponent,
          ),
      },
      {
        path: 'requests',
        loadChildren: () =>
          import('./features/requests/requests.routes').then((m) => m.REQUESTS_ROUTES),
      },
      {
        path: 'assets',
        loadChildren: () => import('./features/assets/assets.routes').then((m) => m.ASSETS_ROUTES),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/shared/feature-placeholder.component').then(
            (m) => m.FeaturePlaceholderComponent,
          ),
        data: {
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
