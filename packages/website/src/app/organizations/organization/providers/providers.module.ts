import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatDialogModule} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatSelectModule} from '@angular/material/select';
import {MatSortModule} from '@angular/material/sort';
import {MatTableModule} from '@angular/material/table';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslocoModule} from '@ngneat/transloco';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {ProviderAccountsComponent} from './components/provider-accounts/provider-accounts.component';
import {ProviderDialogComponent} from './components/provider-dialog/provider-dialog.component';
import {ProviderAccountAddedComponent} from './components/provider-account-added/provider-account-added.component';
import {ProvidersRoutingModule} from './providers-routing.module';
import {ProvidersComponent} from './providers.component';
import {MatMenuModule} from '@angular/material/menu';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatIconModule} from '@angular/material/icon';
import {MatCardModule} from '@angular/material/card';
import {RemoveAccountButtonComponent} from './components/remove-account-button/remove-account-button.component';

@NgModule({
  declarations: [
    ProvidersComponent,
    ProviderDialogComponent,
    ProviderAccountsComponent,
    ProviderAccountAddedComponent,
    RemoveAccountButtonComponent,
  ],
  imports: [
    CommonModule,
    ProvidersRoutingModule,
    NgxsModule.forFeature([ConnectorsState]),
    MatButtonModule,
    MatProgressBarModule,
    SharedModule,
    TranslocoModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    FormsModule,
    MatSelectModule,
    MatDialogModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatCardModule,
  ],
  exports: [RemoveAccountButtonComponent],
})
export class ProvidersModule {}
