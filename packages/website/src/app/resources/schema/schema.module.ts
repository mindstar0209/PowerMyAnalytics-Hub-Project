import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {NgxsModule} from '@ngxs/store';
import {SchemaRoutingModule} from './schema-routing.module';
import {SharedModule} from '@shared/shared.module';
import {AngularFireStorageModule} from '@angular/fire/compat/storage';
import {TranslocoModule} from '@ngneat/transloco';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatButtonModule} from '@angular/material/button';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatSelectModule} from '@angular/material/select';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatInputModule} from '@angular/material/input';
import {MatCardModule} from '@angular/material/card';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {SchemaComponent} from './schema.component';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {ConnectorState} from '@store/connector/connector.state';
import {MatMenuModule} from '@angular/material/menu';

@NgModule({
  declarations: [SchemaComponent],
  imports: [
    NgxsModule.forFeature([ConnectorsState, ConnectorState]),
    CommonModule,
    SchemaRoutingModule,
    SharedModule,
    TranslocoModule,
    AngularFireStorageModule,
    FormsModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatButtonModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatSelectModule,
    MatCheckboxModule,
    MatInputModule,
    MatCardModule,
    MatSlideToggleModule,
    MatMenuModule,
  ],
})
export class SchemaModule {}
