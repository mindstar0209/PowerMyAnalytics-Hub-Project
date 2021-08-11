import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {SourcesComponent} from './sources.component';
import {AccountDetailComponent} from './components/account-detail/account-detail.component';

const routes: Routes = [
  {
    path: '',
    component: SourcesComponent,
    /*
    children: [
      {
        path: ':id',
        component: AccountDetailComponent
      }
    ]
    */
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SourcesRoutingModule {
}
