import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatInputModule} from '@angular/material/input';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {TranslocoModule} from '@ngneat/transloco';
import {NgxsFormPluginModule} from '@ngxs/form-plugin';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {GoogleAnalyticsComponent} from './google-analytics.component';
import {GoogleAnalyticsRoutingModule} from './google-analytics-routing.module';
import {GoogleAnalyticsState} from '@store/google-analytics/google-analytics.state';
import {ImportDialogComponent} from './components/import-dialog/import-dialog.component';
import {MatSelectModule} from '@angular/material/select';
import {MatStepperModule} from '@angular/material/stepper';
import {GAImportPipe} from '@shared/pipes/ga-import/ga-import.pipe';
import {GoogleAnalyticsService} from '@core/services/google-analytics/google-analytics.service';
import {ImportsTableComponent} from './components/imports-table/imports-table.component';
import {MatSortModule} from '@angular/material/sort';
import {MatTableModule} from '@angular/material/table';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatMenuModule} from '@angular/material/menu';
import {BackfillMenuModule} from '../../../../components/backfill-menu/backfill-menu.module';
import {STEPPER_GLOBAL_OPTIONS} from '@angular/cdk/stepper';

import {FiltersComponent} from './components/import-filter/filters.component';
import {MatChipsModule} from '@angular/material/chips';
import {MatIconModule} from '@angular/material/icon';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import {MatListModule} from '@angular/material/list';
import {MatDatepickerModule} from '@angular/material/datepicker';
import {MatCheckboxModule} from '@angular/material/checkbox';

@NgModule({
  declarations: [
    GoogleAnalyticsComponent,
    ImportDialogComponent,
    GAImportPipe,
    ImportsTableComponent,
    FiltersComponent,
  ],
  imports: [
    CommonModule,
    GoogleAnalyticsRoutingModule,
    MatButtonModule,
    MatProgressBarModule,
    SharedModule,
    TranslocoModule,
    FormsModule,
    ReactiveFormsModule,
    MatInputModule,
    MatSelectModule,
    MatStepperModule,
    MatSortModule,
    MatTableModule,
    MatPaginatorModule,
    MatTooltipModule,
    NgxsModule.forFeature([GoogleAnalyticsState]),
    NgxsFormPluginModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    BackfillMenuModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatListModule,
    MatDatepickerModule,
    MatCheckboxModule,
  ],
  providers: [
    GoogleAnalyticsService,
    GAImportPipe,
    {
      provide: STEPPER_GLOBAL_OPTIONS,
      useValue: {
        displayDefaultIndicatorType: false,
        showError: true,
      },
    },
  ],
})
export class GoogleAnalyticsModule {}
