import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {DataStudioComponent} from './data-studio.component';
import {DataStudioConnectorComponent} from './data-studio-connector/data-studio-connector.component';
import {DowntimeStatusComponent} from './downtime-status/downtime-status.component';


const routes: Routes = [
  {
    path: '',
    component: DataStudioComponent
  },
  {
    path: 'status',
    component: DowntimeStatusComponent
  },
  {
    path: ':type',
    component: DataStudioConnectorComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DataStudioProductRoutingModule {
}
