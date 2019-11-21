import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { TranslocoModule } from '@ngneat/transloco';
import { SharedModule } from '@shared/shared.module';
import { ConnectorsComponent } from './connectors/connectors.component';
import { IntegrationsComponent } from './integrations/integrations.component';
import { OrganizationNameDialogComponent } from './components/organization-name-dialog/organization-name-dialog.component';
import { OrganizationTitleComponent } from './components/organization-title/organization-title.component';
import { OrganizationRoutingModule } from './organization-routing.module';
import { OrganizationComponent } from './organization.component';


@NgModule({
  declarations: [
    OrganizationComponent,
    OrganizationTitleComponent, // TODO Change to OrganizationNameComponent
    OrganizationNameDialogComponent,
    ConnectorsComponent,
    IntegrationsComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    OrganizationRoutingModule,
    TranslocoModule,
    MatButtonModule,
    MatDialogModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatTabsModule
  ],
})
export class OrganizationModule {
}
