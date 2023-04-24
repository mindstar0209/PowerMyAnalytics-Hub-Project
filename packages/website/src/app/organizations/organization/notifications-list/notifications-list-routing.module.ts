import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {NotificationsListComponent} from './notifications-list.component';

const routes: Routes = [
  {
    path: '',
    component: NotificationsListComponent,
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class NotificationsListRoutingModule {}
