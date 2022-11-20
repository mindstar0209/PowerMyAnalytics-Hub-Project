import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {TranslocoModule} from '@ngneat/transloco';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatMenuModule} from '@angular/material/menu';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {ConnectorState} from '../../core/store/connector/connector.state';
import {DowntimeStatusRoutingModule} from './downtime-status-routing.module';
import {DowntimeStatusComponent} from './downtime-status.component';

@NgModule({
  declarations: [DowntimeStatusComponent],
  imports: [
    CommonModule,
    NgxsModule.forFeature([ConnectorsState, ConnectorState]),
    SharedModule,
    DowntimeStatusRoutingModule,
    TranslocoModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatMenuModule,
  ],
})
export class DowntimeStatusModule {}
