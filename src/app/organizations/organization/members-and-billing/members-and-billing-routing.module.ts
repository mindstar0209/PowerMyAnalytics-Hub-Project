import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {MembersAndBillingComponent} from './members-and-billing.component';


const routes: Routes = [
  {
    path: '',
    component: MembersAndBillingComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MembersAndBillingRoutingModule {
}
