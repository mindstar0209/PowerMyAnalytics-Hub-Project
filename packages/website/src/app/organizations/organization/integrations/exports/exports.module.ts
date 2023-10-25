import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {TranslocoModule} from '@ngneat/transloco';
import {SharedModule} from '@shared/shared.module';
import {NgxsModule} from '@ngxs/store';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatCardModule} from '@angular/material/card';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatButtonModule} from '@angular/material/button';
import {MatListModule} from '@angular/material/list';
import {MatSelectModule} from '@angular/material/select';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatMenuModule} from '@angular/material/menu';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatStepperModule} from '@angular/material/stepper';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';

import {ReportsState} from '@store/reports/reports.state';
import {ExportsState} from '@store/exports/exports.state';
import {ExportRoutingModule} from './exports-routing.module';
import {ExportsComponent} from './exports.component';
import {ExportConfigurationsComponent} from './export-configurations/export-configurations.component';
import {ExportDialogComponent} from './components/export-dialog/export-dialog.component';
import {ProvidersModule} from '../../providers/providers.module';
import {MatPseudoCheckboxModule} from '@angular/material/core';

@NgModule({
  declarations: [ExportsComponent, ExportConfigurationsComponent, ExportDialogComponent],
  imports: [
    NgxsModule.forFeature([ReportsState, ExportsState]),
    ExportRoutingModule,
    SharedModule,
    CommonModule,
    TranslocoModule,
    ReactiveFormsModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatButtonModule,
    MatListModule,
    MatSelectModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatMenuModule,
    MatButtonToggleModule,
    MatStepperModule,
    MatProgressSpinnerModule,
    ProvidersModule,
    MatPseudoCheckboxModule,
  ],
})
export class ExportsModule {}
