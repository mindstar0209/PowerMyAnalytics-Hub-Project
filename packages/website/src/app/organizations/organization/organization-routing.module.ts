import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AdminGuard} from '@core/guards/admin.guard';
import {OrganizationComponent} from './organization.component';

const routes: Routes = [
  {
    path: '',
    component: OrganizationComponent,
    children: [
      {
        path: '',
        redirectTo: 'sources'
      },
      {
        path: 'overview',
        loadChildren: () => import('./overview/overview.module').then(mod => mod.OverviewModule),
      },
      {
        path: 'sources',
        loadChildren: () => import('./sources/sources.module').then(mod => mod.SourcesModule),
      },
      {
        path: 'providers',
        loadChildren: () => import('./providers/providers.module').then(mod => mod.ProvidersModule),
      },
      {
        path: 'usage',
        loadChildren: () => import('./usage/usage.module').then(mod => mod.UsageModule),
      },
      {
        path: 'integrations',
        loadChildren: () => import('./integrations/integrations.module').then(mod => mod.IntegrationsModule),
      },
      {
        path: 'members',
        loadChildren: () => import('./members/members.module').then(mod => mod.MembersModule),
      },
      {
        path: 'billing',
        loadChildren: () => import('./billing/billing.module').then(mod => mod.BillingModule),
      },
      {
        path: 'settings',
        loadChildren: () => import('./settings/settings.module').then(mod => mod.SettingsModule),
      },
      {
        path: 'notifications',
        loadChildren: () => import('./notifications-list/notifications-list.module').then(mod => mod.NotificationsListModule),
      },
      {
        path: 'admin',
        loadChildren: () => import('./admin/admin.module').then(mod => mod.AdminModule),
        canActivate: [AdminGuard]
      }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
  providers: [AdminGuard]
})
export class OrganizationRoutingModule {
}
