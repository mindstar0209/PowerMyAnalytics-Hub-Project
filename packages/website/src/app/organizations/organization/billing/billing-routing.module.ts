import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {BillingComponent} from './billing.component';
import {BillingDetailsComponent} from './billing-details/billing-details.component';
import {BillingExplainComponent} from './billing-explain/billing-explain.component';
import {BillingInvoicesComponent} from './billing-invoices/billing-invoices.component';
import {BillingActivitiesComponent} from './billing-activities/billing-activities.component';

const routes: Routes = [
  {
    path: '',
    component: BillingComponent,
    children: [
      {
        path: '',
        redirectTo: 'details',
        pathMatch: 'full',
      },
      {
        path: 'details',
        component: BillingDetailsComponent,
      },
      {
        path: 'plans/:id',
        loadChildren: () => import('../../../resources/plans/plans.module').then(mod => mod.PlansModule),
      },
      {
        path: 'explain',
        component: BillingExplainComponent,
      },
      {
        path: 'invoices',
        component: BillingInvoicesComponent,
      },
      {
        path: 'activities',
        component: BillingActivitiesComponent,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BillingRoutingModule {}
