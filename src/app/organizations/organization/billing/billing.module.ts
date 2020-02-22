import {NgModule} from '@angular/core';

import {BillingRoutingModule} from './billing-routing.module';
import {BillingComponent} from './billing.component';
import {BillingManagementComponent} from './billing-management/billing-management.component';
import {SharedModule} from '@shared/shared.module';
import {MatCardModule} from '@angular/material/card';
import {MatTooltipModule} from '@angular/material/tooltip';
import {CommonModule} from '@angular/common';
import {ManageBillingComponent} from './manage-billing/manage-billing.component';
import {TranslocoModule} from '@ngneat/transloco';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatButtonModule} from '@angular/material/button';
import { InvoiceHistoryComponent } from './invoice-history/invoice-history.component';
import {MatListModule} from '@angular/material/list';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatSelectModule} from '@angular/material/select';


@NgModule({
  declarations: [
    BillingComponent,
    BillingManagementComponent,
    ManageBillingComponent,
    InvoiceHistoryComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    BillingRoutingModule,
    MatCardModule,
    MatTooltipModule,
    TranslocoModule,
    MatProgressBarModule,
    MatButtonModule,
    MatListModule,
    MatFormFieldModule,
    MatSelectModule
  ]
})
export class BillingModule {
}
