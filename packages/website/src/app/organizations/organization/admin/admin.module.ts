import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {SharedModule} from '@shared/shared.module';
import {AdminRoutingModule} from './admin-routing.module';
import {TranslocoModule} from '@ngneat/transloco';
import {AdminComponent} from './admin.component';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatButtonModule} from '@angular/material/button';
import {MatSelectModule} from '@angular/material/select';
import {MatInputModule} from '@angular/material/input';
import {MatIconModule} from '@angular/material/icon';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {AdminManageAffiliatesComponent} from './admin-manage-affiliates/admin-manage-affiliates.component';
import {AdminOrganizationLookupComponent} from './admin-organization-lookup/admin-organization-lookup.component';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatStepperModule} from '@angular/material/stepper';
import {AffiliateDialogComponent} from './affiliate-dialog/affiliate-dialog.component';

@NgModule({
  declarations: [
    AdminComponent,
    AdminManageAffiliatesComponent,
    AdminOrganizationLookupComponent,
    AffiliateDialogComponent,
  ],
  imports: [
    CommonModule,
    MatProgressBarModule,
    SharedModule,
    AdminRoutingModule,
    TranslocoModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatSelectModule,
    MatInputModule,
    MatIconModule,
    MatCheckboxModule,
    MatButtonToggleModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatStepperModule,
  ],
})
export class AdminModule {}
