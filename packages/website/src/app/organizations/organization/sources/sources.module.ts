import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ReactiveFormsModule} from '@angular/forms';
import {TranslocoModule} from '@ngneat/transloco';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {SourcesRoutingModule} from './sources-routing.module';
import {SourcesComponent} from './sources.component';
import {AccountsComponent} from './components/accounts/accounts.component';
import {ConnectorsProvidersState} from '@store/providers/providers.state';
import {ConnectorsState} from '@store/connectors/connectors.state';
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
import {MatMenuModule} from '@angular/material/menu';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';

/*
import {ProviderAccountsComponent} from './components/provider-accounts/provider-accounts.component';
import {ProviderCredentialsDialogComponent} from './components/provider-credentials-dialog/provider-credentials-dialog.component';
import {ProviderDialogComponent} from './components/provider-dialog/provider-dialog.component';
import {ProvidersRoutingModule} from './providers-routing.module';
import {ProvidersComponent} from './providers.component';
*/

@NgModule({
  declarations: [
    SourcesComponent,
    AccountsComponent
    /*
    ProvidersComponent,
    ProviderDialogComponent,
    ProviderAccountsComponent,
    ProviderCredentialsDialogComponent
    */
  ],
  imports: [
    CommonModule,
    SourcesRoutingModule,
    NgxsModule.forFeature([ConnectorsProvidersState, ConnectorsState]),
    SharedModule,
    TranslocoModule,
    MatButtonModule,
    MatProgressBarModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    MatSelectModule,
    MatDialogModule,
    MatMenuModule,
    MatProgressSpinnerModule
  ]
})
export class SourcesModule {
}

