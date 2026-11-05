import { Routes } from '@angular/router';
import { LoginPageComponent } from './pages/login-page/login-page.component';
import { InitialSetupPageComponent } from './pages/initial-setup-page/initial-setup-page.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { authGuard } from './guards/auth.guard';
import { setupGuard } from './guards/setup.guard';
import { loginGuard } from './guards/login.guard';

export const routes: Routes = [
  { path: 'login', component: LoginPageComponent, canActivate: [loginGuard] },
  { path: 'initial-setup', component: InitialSetupPageComponent, canActivate: [setupGuard] },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      {
        path: 'overview',
        loadComponent: () =>
          import('./pages/dashboard-overview/dashboard-overview.component').then(
            (m) => m.DashboardOverviewComponent,
          ),
      },
      {
        path: 'clauses',
        loadComponent: () =>
          import('./pages/clauses/clauses.component').then((m) => m.ClausesComponent),
      },
      {
        path: 'users',
        loadComponent: () => import('./pages/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'webhooks',
        loadComponent: () =>
          import('./pages/webhooks/webhooks.component').then((m) => m.WebhooksComponent),
      },
    ],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
];
