import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ConnectorsComponent } from './connectors/connectors.component';
import { IntegrationsComponent } from './integrations/integrations.component';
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
        component: ConnectorsComponent,
      },
      {
        path: 'integrations',
        component: IntegrationsComponent,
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
