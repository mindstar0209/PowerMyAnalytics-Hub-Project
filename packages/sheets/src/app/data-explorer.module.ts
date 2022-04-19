import {isDevMode, NgModule} from '@angular/core';
import {environment} from '../environments/environment';

import {TrackingService} from './services/tracking.service';
import {DatesService} from './services/dates.service';
import {PMAService} from './services/pma.service.interface';
import {PMAServiceMock} from './services/pma.service.mock';
import {PMAServiceMicrsoftExcel} from './services/pma.service.excel';
import {PMAServiceGoogleSheets} from './services/pma.service.sheets';
import {PMAServiceHub} from './services/pma.service.hub';
import {ReportsService} from './services/reports.service.interface';
import {ReportsServiceMicrosoftExcel} from './services/reports.service.excel';
import {ReportsServiceGoogleSheets} from './services/reports.service.sheets';
import {ReportsServiceHub} from './services/reports.service.hub';

import {AppComponent} from './app.component';
import {ConnectorsComponent} from './components/connectors/connectors.component';
import {AccountComponent} from './components/account/account.component';
import {DynamicComponent} from './components/dynamic/dynamic.component';
import {DatesComponent} from './components/dates/dates.component';
import {ConfigComponent} from './components/config/config.component';
import {FieldsComponent} from './components/fields/fields.component';
import {OptionsComponent} from './components/options/options.component';
import {ScheduleComponent} from './components/schedule/schedule.component';
import {PreviewComponent} from './components/preview/preview.component';
import {FiltersComponent} from './components/filters/filters.component';
import {ProgressComponent} from './components/progress/progress.component';

import {ArraySortPipe} from './services/pipe.sortby';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatInputModule} from '@angular/material/input';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatExpansionModule} from '@angular/material/expansion';
import {MatButtonModule} from '@angular/material/button';
import {MatDatepickerModule} from '@angular/material/datepicker';
import {MatNativeDateModule, MatOptionModule} from '@angular/material/core';
import {MatSelectModule} from '@angular/material/select';
import {MatChipsModule} from '@angular/material/chips';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatRadioModule} from '@angular/material/radio';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatTooltipModule} from '@angular/material/tooltip';
import {DragDropModule} from '@angular/cdk/drag-drop';
import {MatIconModule} from '@angular/material/icon';
import {MatListModule} from '@angular/material/list';
import {MatMenuModule} from '@angular/material/menu';
import {MatDialogModule} from '@angular/material/dialog';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {CommonModule} from '@angular/common';

@NgModule({
  declarations: [
    AppComponent,
    DynamicComponent,
    ConnectorsComponent,
    AccountComponent,
    DatesComponent,
    ConfigComponent,
    FieldsComponent,
    OptionsComponent,
    ScheduleComponent,
    PreviewComponent,
    FiltersComponent,
    ProgressComponent,
    ArraySortPipe
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatExpansionModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatOptionModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatSlideToggleModule,
    MatSnackBarModule,
    MatListModule,
    MatRadioModule,
    MatCheckboxModule,
    MatTooltipModule,
    MatMenuModule,
    DragDropModule,
    MatDialogModule
  ],
  entryComponents: [
    ConnectorsComponent,
    DatesComponent,
    ConfigComponent,
    FieldsComponent,
    OptionsComponent
  ],
  providers: [
    DatesService,
    TrackingService,
    {
      provide: PMAService,
      useFactory: () => {
        const urlParams = new URLSearchParams(window.location.search);
        const paramPlatform = urlParams.get('platform');
        const apiKey = urlParams.get('apiKey') || 'noApiKey';
        // console.log('PMAService factory URL params:', window.location.search, paramPlatform, apiKey);

        if (paramPlatform) {
          environment.platform = paramPlatform;
        }

        // console.log('PMAService factory:', environment.platform, apiKey);

        if (false && isDevMode()) {
          return new PMAServiceMock();
        } else {
          switch (environment.platform) {
            case 'none':
              return new PMAServiceMock();
            case 'sheets':
              return new PMAServiceGoogleSheets();
            case 'excel':
              return new PMAServiceMicrsoftExcel();
            case 'hub':
              const service = new PMAServiceHub();
              service.apiKey = apiKey;
              return service;
          }
        }
      }
    },
    {
      provide: ReportsService,
      useFactory: (pmaService) => {
        const urlParams = new URLSearchParams(window.location.search);
        const paramPlatform = urlParams.get('platform');

        if (paramPlatform) {
          environment.platform = paramPlatform;
        }

        // console.log('ReportsService factory:', environment.platform);

        switch (environment.platform) {
          case 'none':
            return new ReportsServiceGoogleSheets(pmaService);
          case 'sheets':
            return new ReportsServiceGoogleSheets(pmaService);
          case 'excel':
            return new ReportsServiceMicrosoftExcel(pmaService);
          case 'hub':
            return new ReportsServiceHub(pmaService);
        }
      },
      deps: [PMAService]
    },
  ],
  exports: [
    AppComponent,
    DynamicComponent,
    ConnectorsComponent,
    AccountComponent,
    DatesComponent,
    ConfigComponent,
    FieldsComponent,
    FiltersComponent,
    OptionsComponent
  ]
})
export class DataExplorerModule {
}
