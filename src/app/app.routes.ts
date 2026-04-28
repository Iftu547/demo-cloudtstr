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
        path: 'module/:id',
        loadComponent: () =>
          import('./features/dashboard/module-detail/module-detail.component').then(
            (m) => m.ModuleDetailComponent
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
          ),
        data: {
          title: 'Modules',
          description: 'Organise your test cases into logical modules mirroring your product architecture. Drill into coverage and health per feature area.',
          accent: 'violet',
          iconType: 'grid',
          features: [
            'Group test cases by product feature, team, or domain',
            'Visualise per-module pass rates and execution trends',
            'Assign module owners and set per-module coverage targets',
            'Roll up automation coverage and defect density per module',
          ]
        }
      },
      {
        path: 'design/repository',
        loadComponent: () =>
          import('./features/dashboard/custom/custom.component').then(
            (m) => m.CustomComponent
          ),
        data: {
          title: 'Environments',
          description: 'Define and manage target environments for your test runs — staging, QA, prod, or custom. Store credentials and variables securely per environment.',
          accent: 'teal',
          iconType: 'server',
          features: [
            'Create named environments with per-environment variable stores',
            'Securely vault credentials — never exposed in run logs',
            'Clone environments for parallel or branch-scoped test runs',
            'Tag test cases as environment-specific or universal',
          ]
        }
      },
      {
        path: 'executions',
        loadComponent: () =>
          import('./features/dashboard/custom/custom.component').then(
            (m) => m.CustomComponent
          ),
        data: {
          title: 'Executions',
          description: 'Monitor and manage all your test runs in one place. View real-time progress, drill into step-level results, and compare runs across branches and environments.',
          accent: 'teal',
          iconType: 'play',
          features: [
            'Real-time execution progress with step-by-step result streaming',
            'Filter runs by branch, environment, trigger type, and outcome',
            'Side-by-side run comparison to spot regressions instantly',
            'Export detailed run reports as PDF or CSV',
          ]
        }
      },
      {
        path: 'schedules',
        loadComponent: () =>
          import('./features/dashboard/custom/custom.component').then(
            (m) => m.CustomComponent
          ),
        data: {
          title: 'Schedules',
          description: 'Automate your test execution on a recurring cadence. Set cron-based or interval triggers linked to any test suite or environment.',
          accent: 'indigo',
          iconType: 'clock',
          features: [
            'Create cron-based or interval triggers for any test suite',
            'Link schedules to specific environments and branches',
            'Receive Slack or email notifications on schedule failures',
            'Pause, resume, or rerun past scheduled jobs instantly',
          ]
        }
      },
      {
        path: 'defects',
        loadComponent: () =>
          import('./features/dashboard/custom/custom.component').then(
            (m) => m.CustomComponent
          ),
        data: {
          title: 'Defects',
          description: 'Automatically surface and track defects detected during test runs. Link failing tests to bug reports and sync with your issue tracker in real time.',
          accent: 'danger',
          iconType: 'bug',
          features: [
            'Auto-create defects when test cases fail above a threshold',
            'Link defects to specific test steps and execution runs',
            'Sync with Jira, Linear, and GitHub Issues in real time',
            'Track defect lifecycle from open → triaged → resolved',
          ]
        }
      },
      {
        path: 'integrations',
        loadComponent: () =>
          import('./features/dashboard/custom/custom.component').then(
            (m) => m.CustomComponent
          ),
        data: {
          title: 'Integrations',
          description: 'Connect Omaha to your existing toolchain. Sync test results with CI pipelines, push defects to trackers, and receive alerts in your team chat.',
          accent: 'indigo',
          iconType: 'link',
          features: [
            'GitHub Actions & GitLab CI — trigger runs from pull requests',
            'Jira & Linear — auto-create issues from failing test cases',
            'Slack & Teams — real-time run notifications in your channels',
            'Webhooks API — push run events to any endpoint you control',
          ]
        }
      }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
