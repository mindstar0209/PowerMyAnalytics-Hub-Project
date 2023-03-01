import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {TranslocoModule} from '@ngneat/transloco';
import {SharedModule} from '@shared/shared.module';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatCardModule} from '@angular/material/card';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatButtonModule} from '@angular/material/button';
import {MatListModule} from '@angular/material/list';
import {MatSelectModule} from '@angular/material/select';
import {MatTableModule} from '@angular/material/table';
import {MatMenuModule} from '@angular/material/menu';
import {MatButtonToggleModule} from '@angular/material/button-toggle';

import {BillingRoutingModule} from './billing-routing.module';
import {BillingComponent} from './billing.component';
import {BillingDetailsComponent} from './billing-details/billing-details.component';
import {BillingExplainComponent} from './billing-explain/billing-explain.component';
import {BillingInvoicesComponent} from './billing-invoices/billing-invoices.component';
import {TransactionDialogComponent} from './billing-invoices/components/transaction-dialog/transaction-dialog.component';
import {BillingActivitiesComponent} from './billing-activities/billing-activities.component';
import {InvoiceAddressComponent} from './billing-invoices/components/invoice-address/invoice-address.component';

@NgModule({
  declarations: [
    BillingComponent,
    BillingDetailsComponent,
    BillingExplainComponent,
    BillingInvoicesComponent,
    TransactionDialogComponent,
    BillingActivitiesComponent,
    InvoiceAddressComponent,
  ],
  imports: [
    CommonModule,
    TranslocoModule,
    SharedModule,
    ReactiveFormsModule,
    FormsModule,
    BillingRoutingModule,
    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatButtonModule,
    MatListModule,
    MatSelectModule,
    MatTableModule,
    MatMenuModule,
    MatButtonToggleModule,
  ],
})
export class BillingModule {}
