import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatDialogModule} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatMenuModule} from '@angular/material/menu';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatSelectModule} from '@angular/material/select';
import {MatSortModule} from '@angular/material/sort';
import {MatTableModule} from '@angular/material/table';
import {TranslocoModule} from '@ngneat/transloco';
import {SharedModule} from '@shared/shared.module';
import {InviteMemberDialogComponent} from './components/invite-member-dialog/invite-member-dialog.component';
import {OrganizationBillingComponent} from './components/organization-billing/organization-billing.component';
import {OrganizationMembersComponent} from './components/organization-members/organization-members.component';
import {MembersAndBillingRoutingModule} from './members-and-billing-routing.module';
import {MembersAndBillingComponent} from './members-and-billing.component';
import {BillingComponent} from './components/billing/billing.component';
import {MemberSettingsComponent} from './components/member-settings/member-settings.component';
import {MatTooltipModule} from '@angular/material/tooltip';
import { ManageBillingComponent } from './components/manage-billing/manage-billing.component';


@NgModule({
  declarations: [
    MembersAndBillingComponent,
    OrganizationMembersComponent,
    OrganizationBillingComponent,
    InviteMemberDialogComponent,
    BillingComponent,
    MemberSettingsComponent,
    ManageBillingComponent,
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
    MatButtonModule,
    TranslocoModule,
    SharedModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    MatSelectModule,
    MatCardModule,
    MatDialogModule,
    MatMenuModule,
    MatTooltipModule
  ]
})
export class MembersAndBillingModule {
}
