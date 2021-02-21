import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {NgxsModule} from '@ngxs/store';
import {TranslocoModule} from '@ngneat/transloco';
import {SqlComponent} from './sql.component';
import {OrganizationsState} from '../../../../core/store/organizations/organizations.state';
import {RouterModule} from '@angular/router';
import {ApiComponent} from '../api/api.component';
import {SharedModule} from '../../../../shared/shared.module';
import {MatTooltipModule} from '@angular/material/tooltip';
import {ReactiveFormsModule} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';


@NgModule({
  declarations: [
    SqlComponent
  ],
  imports: [
    CommonModule,
    TranslocoModule,
    RouterModule.forChild([{
      path: '',
      component: SqlComponent
    }]),
    NgxsModule.forFeature([OrganizationsState]),
    SharedModule,
    MatTooltipModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule
  ]
})
export class SqlIntegrationModule {
}
