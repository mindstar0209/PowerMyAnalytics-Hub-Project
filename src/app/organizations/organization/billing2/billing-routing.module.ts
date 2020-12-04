import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {BillingComponent} from './billing.component';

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
        loadChildren: () => import('./billing-details/billing-details.module').then(mod => mod.BillingDetailsModule),
      },
      {
        path: 'billing-plans',
        loadChildren: () => import('./billing-plans/billing-plans.module').then(mod => mod.BillingPlansModule),
      },
      {
        path: 'billing-explain',
        loadChildren: () => import('./billing-explain/billing-explain.module').then(mod => mod.BillingExplainModule),
      },
      {
        path: 'billing-invoices/:transactionId/:transactionType',
        loadChildren: () => import('./billing-invoices/billing-invoices.module').then(mod => mod.BillingInvoicesModule),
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
