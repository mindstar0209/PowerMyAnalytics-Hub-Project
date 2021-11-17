import {BrowserModule} from '@angular/platform-browser';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';

import {isDevMode, NgModule} from '@angular/core';
import {environment} from '../environments/environment';

import {NgxsModule} from '@ngxs/store';
import {ngxsConfig} from './ngxs.config';
import {NgxsLoggerPluginModule} from '@ngxs/logger-plugin';
import {NgxsReduxDevtoolsPluginModule} from '@ngxs/devtools-plugin';

import {APIDataState} from './store/api-data/api-data.state';
import {ReportState, SubTitlesState} from './store/report/report.state';
import {TemplateState} from './store/template/template.state';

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
import {ArraySortPipe} from './services/pipe.sortby';

import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import {MatProgressSpinnerModule, MatSpinner} from '@angular/material/progress-spinner';
import {MatExpansionModule} from '@angular/material/expansion';
import {MatButtonModule} from '@angular/material/button';
import {MatDatepickerModule} from '@angular/material/datepicker';
import {MatNativeDateModule, MatOptionModule} from '@angular/material/core';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatChipsModule} from '@angular/material/chips';
import {MatIconModule} from '@angular/material/icon';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import {MatListModule} from '@angular/material/list';
import {MatRadioModule} from '@angular/material/radio';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatMenuModule} from '@angular/material/menu';
import {DragDropModule} from '@angular/cdk/drag-drop';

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
    ArraySortPipe
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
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
    NgxsModule.forRoot([APIDataState, ReportState, SubTitlesState, TemplateState], ngxsConfig),
    NgxsReduxDevtoolsPluginModule.forRoot(),
    NgxsLoggerPluginModule.forRoot({
      disabled: environment.production || true
    })
  ],
  entryComponents: [
    ConnectorsComponent,
    DatesComponent,
    ConfigComponent,
    FieldsComponent,
    OptionsComponent,
    MatSpinner
  ],
  providers: [
    DatesService,
    TrackingService,
    {
      provide: PMAService,
      useFactory: () => {
        const urlParams = new URLSearchParams(window.location.search);
        const paramPlatform = urlParams.get('platform');
        const apiKey = urlParams.get('apiKey') || 'noApiKey'
        //console.log('PMAService factory:', window.location.search, paramPlatform, apiKey);

        if (paramPlatform) {
          environment.platform = paramPlatform;
        }

        if (false && isDevMode()) {
          return new PMAServiceMock();
        } else {
          switch (environment.platform) {
            case 'none': return new PMAServiceMock();
            case 'sheets': return new PMAServiceGoogleSheets();
            case 'excel': return new PMAServiceMicrsoftExcel();
            case 'hub': const service = new PMAServiceHub(); service.apiKey = apiKey; return service;
          }
        }
      }
    },
    {
      provide: ReportsService,
      useFactory: (pmaService) => {
        const urlParams = new URLSearchParams(window.location.search);
        const paramPlatform = urlParams.get('platform');
        //console.log('ReportsService factory:', window.location.search, paramPlatform);

        if (paramPlatform) {
          environment.platform = paramPlatform;
        }

        switch (environment.platform) {
          case 'none': return new ReportsServiceGoogleSheets(pmaService);
          case 'sheets': return new ReportsServiceGoogleSheets(pmaService);
          case 'excel': return new ReportsServiceMicrosoftExcel(pmaService);
          case 'hub': return new ReportsServiceHub(pmaService);
        }
      },
      deps: [PMAService]
    },
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
}
