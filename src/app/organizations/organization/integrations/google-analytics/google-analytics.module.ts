import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {TranslocoModule} from '@ngneat/transloco';
import { NgxsFormPluginModule } from '@ngxs/form-plugin';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {GoogleAnalyticsComponent} from './google-analytics.component';
import {GoogleAnalyticsRoutingModule} from './google-analytics-routing.module';
import {GoogleAnalyticsState,} from '@store/google-analytics/google-analytics.state';
import {ImportDialogComponent} from './components/import-dialog/import-dialog.component';
import {MatSelectModule} from '@angular/material/select';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {MatStepperModule} from '@angular/material/stepper';


@NgModule({
  declarations: [
    GoogleAnalyticsComponent,
    ImportDialogComponent
  ],
    imports: [
        CommonModule,
        GoogleAnalyticsRoutingModule,
        NgxsModule.forFeature([GoogleAnalyticsState]),
        NgxsFormPluginModule,
        MatButtonModule,
        MatProgressBarModule,
        SharedModule,
        TranslocoModule,
        ReactiveFormsModule,
        MatInputModule,
        MatSelectModule,
        MatStepperModule,
    ]
})
export class GoogleAnalyticsModule {
}
