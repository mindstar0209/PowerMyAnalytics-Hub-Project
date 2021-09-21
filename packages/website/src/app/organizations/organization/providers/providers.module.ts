import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ReactiveFormsModule} from '@angular/forms';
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
import {ConnectorsProvidersState} from '@store/providers/providers.state';
import {ProviderAccountsComponent} from './components/provider-accounts/provider-accounts.component';
import {ProviderCredentialsDialogComponent} from './components/provider-credentials-dialog/provider-credentials-dialog.component';
import {ProviderDialogComponent} from './components/provider-dialog/provider-dialog.component';
import {ProviderAccountAddedComponent} from './components/provider-account-added/provider-account-added.component';
import {ProvidersRoutingModule} from './providers-routing.module';
import {ProvidersComponent} from './providers.component';
import {MatMenuModule} from '@angular/material/menu';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatIconModule} from '@angular/material/icon';

@NgModule({
  declarations: [
    ProvidersComponent,
    ProviderDialogComponent,
    ProviderAccountsComponent,
    ProviderCredentialsDialogComponent,
    ProviderAccountAddedComponent
  ],
  imports: [
    CommonModule,
    ProvidersRoutingModule,
    NgxsModule.forFeature([ConnectorsProvidersState, ConnectorsState]),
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
    MatIconModule
  ]
})
export class ProvidersModule {
}
