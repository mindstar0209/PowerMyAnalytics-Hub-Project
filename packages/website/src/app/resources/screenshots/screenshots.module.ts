import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {TranslocoModule} from '@ngneat/transloco';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatTabsModule} from '@angular/material/tabs';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatButtonModule} from '@angular/material/button';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {ScreenshotsRoutingModule} from './screenshots-routing.module';
import {ScreenshotsComponent} from './screenshots.component';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {ConnectorState} from '@store//connector/connector.state';

@NgModule({
  declarations: [ScreenshotsComponent],
  imports: [
    NgxsModule.forFeature([ConnectorsState, ConnectorState]),
    CommonModule,
    ScreenshotsRoutingModule,
    SharedModule,
    TranslocoModule,
    FormsModule,
    MatProgressBarModule,
    MatTabsModule,
    MatTooltipModule,
    MatButtonModule,
    MatInputModule,
    MatSelectModule
  ]
})
export class ScreenshotsModule {
}
