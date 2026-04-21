import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const APP_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },

  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent)
  },

  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard-layout/dashboard-layout.component').then(
        (m) => m.DashboardLayoutComponent
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        loadComponent: () =>
          import('./features/dashboard/dashboard-home/dashboard-home.component').then(
            (m) => m.DashboardHomeComponent
          )
      },
      {
        path: 'design/test-cases',
        loadComponent: () =>
          import('./features/dashboard/test-cases/test-cases.component').then(
            (m) => m.TestCasesComponent
          )
      },
      {
        path: 'design/test-set',
        loadComponent: () =>
          import('./features/dashboard/test-set/test-set.component').then(
            (m) => m.TestSetComponent
          )
      },
      {
        path: 'design/custom',
        loadComponent: () =>
          import('./features/dashboard/custom/custom.component').then(
            (m) => m.CustomComponent
          )
      },
      {
        path: 'design/repository',
        loadComponent: () =>
          import('./features/dashboard/repository/repository.component').then(
            (m) => m.RepositoryComponent
          )
      }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
