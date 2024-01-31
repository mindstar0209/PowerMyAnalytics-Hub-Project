import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AdminComponent} from './admin.component';
import {AdminOrganizationLookupComponent} from './admin-organization-lookup/admin-organization-lookup.component';
import {AdminManageAffiliatesComponent} from './admin-manage-affiliates/admin-manage-affiliates.component';

const routes: Routes = [
  {
    path: '',
    component: AdminComponent,
    children: [
      {
        path: '',
        redirectTo: 'lookup',
        pathMatch: 'full',
      },
      {
        path: 'lookup',
        component: AdminOrganizationLookupComponent,
      },
      {
        path: 'affiliates',
        component: AdminManageAffiliatesComponent,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}
