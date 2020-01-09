import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AuthGuard} from './guards/authenticated/authenticated.service';


const routes: Routes = [
  {
    path: 'organizations',
    loadChildren: () => import('./organizations/organizations.module').then(mod => mod.OrganizationsModule),
    canActivate: [AuthGuard]
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
  providers: [
    AuthGuard
  ]
})
export class AppRoutingModule {
}
