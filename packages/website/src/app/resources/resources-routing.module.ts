import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'schema'
  },
  {
    path: 'schema',
    loadChildren: () => import('./schema/schema.module').then(mod => mod.SchemaModule)
  },
  {
    path: 'screenshots',
    loadChildren: () => import('./screenshots/screenshots.module').then(mod => mod.ScreenshotsModule)
  },
  {
    path: 'emails',
    loadChildren: () => import('./emails/emails.module').then(mod => mod.EmailsModule)
  },
  {
    path: 'status',
    loadChildren: () => import('./downtime-status/downtime-status.module').then(mod => mod.DowntimeStatusModule)
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ResourcesRoutingModule {
}


