import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ReactiveFormsModule} from '@angular/forms';
import {FormsModule} from '@angular/forms';
import {TranslocoModule} from '@ngneat/transloco';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {BackfillMenuModule} from '../../../components/backfill-menu/backfill-menu.module';
import {SourcesRoutingModule} from './sources-routing.module';
import {SourcesComponent} from './sources.component';
import {AccountsComponent} from './components/accounts/accounts.component';
import {AccountDetailComponent} from './components/account-detail/account-detail.component';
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
import {MatCardModule} from '@angular/material/card';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatRadioModule} from '@angular/material/radio';

@NgModule({
  declarations: [
    SourcesComponent,
    AccountsComponent,
    AccountDetailComponent
  ],
  imports: [
    CommonModule,
    SourcesRoutingModule,
    NgxsModule.forFeature([ConnectorsProvidersState, ConnectorsState]),
    SharedModule,
    BackfillMenuModule,
    TranslocoModule,
    ReactiveFormsModule,
    FormsModule,
    MatButtonModule,
    MatProgressBarModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatMenuModule,
    MatCardModule,
    MatCheckboxModule,
    MatRadioModule
  ]
})
export class SourcesModule {
}

