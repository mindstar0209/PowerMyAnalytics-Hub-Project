import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataStudioComponent } from './data-studio.component';
import {NgxsModule} from '@ngxs/store';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {SharedModule} from '@shared/shared.module';
import {TranslocoModule} from '@ngneat/transloco';
import {DataStudioProductRoutingModule} from './data-studio-routing.module';
import { DataStudioConnectorComponent } from './data-studio-connector/data-studio-connector.component';
import {AngularFireStorageModule} from '@angular/fire/storage';
import {MatTabsModule} from '@angular/material/tabs';
import { DowntimeStatusComponent } from './downtime-status/downtime-status.component';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatButtonModule} from '@angular/material/button';
import {MatMenuModule} from '@angular/material/menu';



@NgModule({
  declarations: [DataStudioComponent, DataStudioConnectorComponent, DowntimeStatusComponent],
    imports: [
        CommonModule,
        DataStudioProductRoutingModule,
        NgxsModule.forFeature([ConnectorsState]),
        MatProgressBarModule,
        SharedModule,
        TranslocoModule,
        AngularFireStorageModule,
        MatTabsModule,
        MatTooltipModule,
        MatButtonModule,
        MatMenuModule
    ]
})
export class DataStudioProductModule { }
