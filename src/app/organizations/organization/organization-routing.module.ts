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
        redirectTo: 'connectors'
      },
      {
        path: 'connectors',
        loadChildren: () => import('./connectors/connectors.module').then(mod => mod.ConnectorsModule),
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
