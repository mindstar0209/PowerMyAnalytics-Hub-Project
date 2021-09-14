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
  /*
  {
    path: 'screenshots',
    loadChildren: () => import('./screenshots/screenshots.module').then(mod => mod.ScreenshotsModule)
  },
  */
  {
    path: 'status',
    loadChildren: () => import('./downtime-status/downtime-status.module').then(mod => mod.DowntimeStatusModule)
  },
  {
    path: 'plans/:id',
    loadChildren: () => import('./plans/plans.module').then(mod => mod.PlansModule)
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ResourcesRoutingModule {
}


