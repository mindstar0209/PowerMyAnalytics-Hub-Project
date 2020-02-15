import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatDialogModule} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatMenuModule} from '@angular/material/menu';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatSelectModule} from '@angular/material/select';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import {MatTabsModule} from '@angular/material/tabs';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslocoModule} from '@ngneat/transloco';
import {SharedModule} from '@shared/shared.module';
import {OrganizationNameDialogComponent} from './components/organization-name-dialog/organization-name-dialog.component';
import {OrganizationTitleComponent} from './components/organization-title/organization-title.component';
import {OrganizationRoutingModule} from './organization-routing.module';
import {OrganizationComponent} from './organization.component';
import {MatChipsModule} from '@angular/material/chips';


@NgModule({
  declarations: [
    OrganizationComponent,
    OrganizationTitleComponent, // TODO Change to OrganizationNameComponent
    OrganizationNameDialogComponent
  ],
    imports: [
        CommonModule,
        SharedModule,
        OrganizationRoutingModule,
        TranslocoModule,
        MatButtonModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        MatTabsModule,
        MatSnackBarModule,
        MatSelectModule,
        MatTooltipModule,
        FormsModule,
        ReactiveFormsModule,
        MatChipsModule,
    ],
})
export class OrganizationModule {
}
