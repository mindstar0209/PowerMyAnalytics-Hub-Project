import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {RouterModule} from '@angular/router';
import {TranslocoModule} from '@ngneat/transloco';
import {SharedModule} from '@shared/shared.module';

import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatSortModule} from '@angular/material/sort';
import {MatTableModule} from '@angular/material/table';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatMenuModule} from '@angular/material/menu';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatListModule} from '@angular/material/list';

import {BillingInvoicesComponent} from './billing-invoices.component';

@NgModule({
  declarations: [
    BillingInvoicesComponent
  ],
  imports: [
    CommonModule,
    TranslocoModule,
    SharedModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatSortModule,
    MatTableModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatButtonModule,
    MatCardModule,
    MatListModule,
    
    RouterModule.forChild([{
      path: '',
      component: BillingInvoicesComponent
    }])
  ]
})
export class BillingInvoicesModule {
}
