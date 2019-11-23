import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { IntegrationsComponent } from './integrations.component';
import {OrganizationComponent} from '../organization.component';


const routes: Routes = [
  {
    path: '',
    component: IntegrationsComponent,
    children: [
      {
        path: '',
        redirectTo: 'google-data-studio'
      },
      {
        path: 'google-data-studio',
        loadChildren: () => import('../connectors/connectors.module').then(mod => mod.ConnectorsModule),
      },
      {
        path: 'google-analytics',
        loadChildren: () => import('../connectors/connectors.module').then(mod => mod.ConnectorsModule),
      },
      {
        path: 'google-sheets',
        loadChildren: () => import('../connectors/connectors.module').then(mod => mod.ConnectorsModule),
      }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class IntegrationsRoutingModule { }
