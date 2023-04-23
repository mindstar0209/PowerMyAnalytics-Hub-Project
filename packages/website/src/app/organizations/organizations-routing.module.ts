import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {OrganizationsComponent} from './organizations.component';

const routes: Routes = [
  {
    path: '',
    component: OrganizationsComponent,
    pathMatch: 'full',
  },
  {
    path: ':id',
    loadChildren: () => import('./organization/organization.module').then(mod => mod.OrganizationModule),
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrganizationsRoutingModule {}
