import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';

const routes: Routes = [
  {
    path: 'plans',
    redirectTo: 'plans/all'
  },
  {
    path: 'emails',
    loadChildren: () => import('./emails/emails.module').then(mod => mod.EmailsModule)
  },
  {
    path: 'schema/:id',
    loadChildren: () => import('./schema/schema.module').then(mod => mod.SchemaModule)
  },
  {
    path: 'schema',
    loadChildren: () => import('./schema/schema.module').then(mod => mod.SchemaModule)
  },
  {
    path: 'templates',
    loadChildren: () => import('./templates/templates.module').then(mod => mod.TemplatesModule)
  },
  {
    path: 'status',
    loadChildren: () => import('./downtime-status/downtime-status.module').then(mod => mod.DowntimeStatusModule)
  },
  {
    path: 'plans/:id',
    loadChildren: () => import('./plans/plans.module').then(mod => mod.PlansModule)
  },
  {
    path: 'navigation/:id',
    loadChildren: () => import('./navigation/navigation.module').then(mod => mod.NavigationModule)
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ResourcesRoutingModule {
}


