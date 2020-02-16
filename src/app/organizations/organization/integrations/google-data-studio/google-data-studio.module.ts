import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {GoogleDataStudioComponent} from './google-data-studio.component';
import {SharedModule} from '@shared/shared.module';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {RouterModule} from '@angular/router';
import {TranslocoModule} from '@ngneat/transloco';
import {MatTooltipModule} from '@angular/material/tooltip';
import {UsageTableComponent} from './usage-table/usage-table.component';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';


@NgModule({
  declarations: [GoogleDataStudioComponent, UsageTableComponent],
  imports: [
    CommonModule,
    SharedModule,
    MatProgressBarModule,
    RouterModule.forChild([{
      path: '',
      component: GoogleDataStudioComponent
    }]),
    TranslocoModule,
    MatTooltipModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule
  ]
})
export class GoogleDataStudioModule {
}
