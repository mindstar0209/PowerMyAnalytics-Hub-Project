import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataConnectionsComponent } from './data-connections.component';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslocoModule} from '@ngneat/transloco';
import {UsageTableComponent} from './usage-table/usage-table.component';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {RouterModule} from '@angular/router';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {SharedModule} from '@shared/shared.module';
import {MatMenuModule} from '@angular/material/menu';
import {BackfillMenuModule} from '../../../components/backfill-menu/backfill-menu.module';
import {MatButtonModule} from '@angular/material/button';


@NgModule({
  declarations: [DataConnectionsComponent, UsageTableComponent],
  imports: [
    CommonModule,
    FontAwesomeModule,
    MatTooltipModule,
    TranslocoModule,
    MatProgressBarModule,
    RouterModule.forChild([{
      path: '',
      component: DataConnectionsComponent
    }]),
    MatPaginatorModule,
    MatTableModule,
    MatSortModule,
    SharedModule,
    MatMenuModule,
    BackfillMenuModule,
    MatButtonModule,
  ]
})
export class DataConnectionsModule { }
