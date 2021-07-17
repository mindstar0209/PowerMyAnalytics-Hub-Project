import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {NgxsModule} from '@ngxs/store';
import {NgxsFormPluginModule} from '@ngxs/form-plugin';
import {TranslocoModule} from '@ngneat/transloco';
import {SqlComponent} from './sql.component';
import {AccountDialogComponent} from './components/account-dialog/account-dialog.component';
import {OrganizationsState} from '../../../../core/store/organizations/organizations.state';
import {SqlState} from '../../../../core/store/sql/sql.state';
import {RouterModule} from '@angular/router';
import {SharedModule} from '../../../../shared/shared.module';
import {MatTooltipModule} from '@angular/material/tooltip';
import {ReactiveFormsModule} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {MatMenuModule} from '@angular/material/menu';
import {MatSelectModule} from '@angular/material/select';
import {MatStepperModule} from '@angular/material/stepper';
import {MatSortModule} from '@angular/material/sort';
import {MatTableModule} from '@angular/material/table';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatCardModule} from '@angular/material/card';
import {STEPPER_GLOBAL_OPTIONS} from '@angular/cdk/stepper';

@NgModule({
  declarations: [
    SqlComponent,
    AccountDialogComponent
  ],
  imports: [
    CommonModule,
    TranslocoModule,
    RouterModule.forChild([{
      path: '',
      component: SqlComponent
    }]),
    NgxsModule.forFeature([OrganizationsState, SqlState]),
    NgxsFormPluginModule,
    SharedModule,
    MatTooltipModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatMenuModule,
    MatSelectModule,
    MatStepperModule,
    MatSortModule,
    MatTableModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatCardModule
  ]
})
export class SqlIntegrationModule {
}
