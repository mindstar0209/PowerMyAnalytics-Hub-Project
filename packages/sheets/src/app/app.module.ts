import {BrowserModule} from '@angular/platform-browser';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';

import {NgModule} from '@angular/core';
import {environment} from '../environments/environment';

import {NgxsModule} from '@ngxs/store';
import {ngxsConfig} from './ngxs.config';
import {NgxsLoggerPluginModule} from '@ngxs/logger-plugin';
import {NgxsReduxDevtoolsPluginModule} from '@ngxs/devtools-plugin';
import {AppComponent} from './app.component';
import {DataExplorerModule} from './data-explorer.module';

import {APIDataState} from './store/api-data/api-data.state';
import {ReportState, SubTitlesState} from './store/report/report.state';
import {TemplateState} from './store/template/template.state';

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    DataExplorerModule,
    NgxsModule.forRoot([APIDataState, ReportState, SubTitlesState, TemplateState], ngxsConfig),
    NgxsReduxDevtoolsPluginModule.forRoot(),
    NgxsLoggerPluginModule.forRoot({
      disabled: environment.production || true,
    }),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
