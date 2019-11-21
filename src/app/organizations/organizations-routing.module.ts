import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { OrganizationsComponent } from './organizations.component';


const routes: Routes = [
  {
    path: '',
    component: OrganizationsComponent
  },
  {
    path: ':id',
    loadChildren: () => import('./organization/organization.module').then(mod => mod.OrganizationModule)
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OrganizationsRoutingModule { }
