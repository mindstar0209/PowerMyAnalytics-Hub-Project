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
import { ScreenshotsComponent } from './data-studio-connector/screenshots/screenshots.component';
import { SchemaComponent } from './data-studio-connector/schema/schema.component';
import {ConnectorState} from '../../core/store/connector/connector.state';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatSelectModule} from '@angular/material/select';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatInputModule} from '@angular/material/input';
import {FormsModule} from '@angular/forms';



@NgModule({
  declarations: [DataStudioComponent, DataStudioConnectorComponent, DowntimeStatusComponent, ScreenshotsComponent, SchemaComponent],
  imports: [
    CommonModule,
    DataStudioProductRoutingModule,
    NgxsModule.forFeature([ConnectorsState, ConnectorState]),
    MatProgressBarModule,
    SharedModule,
    TranslocoModule,
    AngularFireStorageModule,
    MatTabsModule,
    MatTooltipModule,
    MatButtonModule,
    MatMenuModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatSelectModule,
    MatCheckboxModule,
    MatInputModule,
    FormsModule
  ]
})
export class DataStudioProductModule { }
