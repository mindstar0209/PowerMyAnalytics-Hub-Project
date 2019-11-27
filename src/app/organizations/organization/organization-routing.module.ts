import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OrganizationComponent } from './organization.component';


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
        path: 'integrations',
        loadChildren: () => import('./integrations/integrations.module').then(mod => mod.IntegrationsModule),
      },
      {
        path: 'members-and-billing',
        loadChildren: () => import('./members-and-billing/members-and-billing.module').then(mod => mod.MembersAndBillingModule),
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
