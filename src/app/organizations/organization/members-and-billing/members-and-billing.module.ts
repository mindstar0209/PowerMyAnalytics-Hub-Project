import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { TranslocoModule } from '@ngneat/transloco';
import { SharedModule } from '@shared/shared.module';
import { OrganizationBillingComponent } from './components/organization-billing/organization-billing.component';
import { OrganizationMembersComponent } from './components/organization-members/organization-members.component';
import { MembersAndBillingRoutingModule } from './members-and-billing-routing.module';
import { MembersAndBillingComponent } from './members-and-billing.component';


@NgModule({
  declarations: [
    MembersAndBillingComponent,
    OrganizationMembersComponent,
    OrganizationBillingComponent,
  ],
  imports: [
    CommonModule,
    MembersAndBillingRoutingModule,
    MatTableModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    TranslocoModule,
    MatButtonModule,
    SharedModule
  ]
})
export class MembersAndBillingModule {
}
