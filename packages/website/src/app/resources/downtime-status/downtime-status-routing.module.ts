import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {DowntimeStatusComponent} from './downtime-status.component';

const routes: Routes = [
  {
    path: '',
    component: DowntimeStatusComponent,
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DowntimeStatusRoutingModule {}
