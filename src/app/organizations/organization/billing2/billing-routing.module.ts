import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {BillingComponent} from './billing.component';
import {BillingDetailsComponent} from './billing-details/billing-details.component';
import {BillingExplainComponent} from './billing-explain/billing-explain.component';
import {BillingInvoicesComponent} from './billing-invoices/billing-invoices.component';

const routes: Routes = [
  {
    path: '',
    component: BillingComponent,
    children: [
      {
        path: '',
        redirectTo: 'billing-details'
      },
      {
        path: 'billing-details',
        component: BillingDetailsComponent
      },
      {
        path: 'billing-plans',
        loadChildren: () => import('../../../plans/plans.module').then(mod => mod.PlansModule),
      },
      {
        path: 'billing-explain',
        component: BillingExplainComponent
      },
      {
        path: 'billing-invoices/:transactionId/:transactionType',
        component: BillingInvoicesComponent
      }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BillingRoutingModule {
}
