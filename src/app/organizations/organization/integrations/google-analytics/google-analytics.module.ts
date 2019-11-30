import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {TranslocoModule} from '@ngneat/transloco';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {GoogleAnalyticsComponent} from './google-analytics.component';
import {GoogleAnalyticsRoutingModule} from './google-analytics-routing.module';
import {GoogleAnalyticsState,} from '@store/google-analytics/google-analytics.state';
import {ImportDialogComponent} from './components/import-dialog/import-dialog.component';


@NgModule({
  declarations: [
    GoogleAnalyticsComponent,
    ImportDialogComponent
  ],
  imports: [
    CommonModule,
    GoogleAnalyticsRoutingModule,
    NgxsModule.forFeature([GoogleAnalyticsState]),
    MatButtonModule,
    MatProgressBarModule,
    SharedModule,
    TranslocoModule,
  ]
})
export class GoogleAnalyticsModule {
}
