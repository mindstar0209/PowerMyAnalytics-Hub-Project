import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {NgxsModule} from '@ngxs/store';
import {ScreenshotsRoutingModule} from './screenshots-routing.module';
import {SharedModule} from '@shared/shared.module';
import {AngularFireStorageModule} from '@angular/fire/storage';
import {TranslocoModule} from '@ngneat/transloco';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatTabsModule} from '@angular/material/tabs';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatButtonModule} from '@angular/material/button';
import {MatMenuModule} from '@angular/material/menu';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatSelectModule} from '@angular/material/select';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatInputModule} from '@angular/material/input';
import {MatCardModule} from '@angular/material/card';
import {MatRadioModule} from '@angular/material/radio';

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
    AngularFireStorageModule,
    FormsModule,
    MatProgressBarModule,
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
    MatCardModule,
    MatRadioModule
  ]
})
export class ScreenshotsModule {
}
