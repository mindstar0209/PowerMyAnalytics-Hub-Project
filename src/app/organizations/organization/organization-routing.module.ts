import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {OrganizationComponent} from './organization.component';


const routes: Routes = [
  {
    path: '',
    component: OrganizationComponent,
    children: [
      {
        path: '',
        redirectTo: 'providers'
      },
      {
        path: 'providers',
        loadChildren: () => import('./providers/providers.module').then(mod => mod.ProvidersModule),
      },
      {
        path: 'data-connections',
        loadChildren: () => import('./data-connections/data-connections.module').then(mod => mod.DataConnectionsModule),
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
      }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OrganizationRoutingModule {
}
