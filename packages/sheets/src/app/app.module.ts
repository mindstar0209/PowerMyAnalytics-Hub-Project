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

@NgModule({
  declarations: [],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    DataExplorerModule,

    NgxsModule.forRoot([], ngxsConfig),
    NgxsReduxDevtoolsPluginModule.forRoot(),
    NgxsLoggerPluginModule.forRoot({
      disabled: environment.production || true
    })
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
}
