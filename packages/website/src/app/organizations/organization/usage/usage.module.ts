import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {UsageComponent} from './usage.component';
import {FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslocoModule} from '@ngneat/transloco';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {RouterModule} from '@angular/router';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {SharedModule} from '@shared/shared.module';
import {MatMenuModule} from '@angular/material/menu';

import {MatButtonModule} from '@angular/material/button';

@NgModule({
  declarations: [UsageComponent],
  imports: [
    CommonModule,
    FontAwesomeModule,
    MatTooltipModule,
    TranslocoModule,
    MatProgressBarModule,
    RouterModule.forChild([{
      path: '',
      component: UsageComponent
    }]),
    MatPaginatorModule,
    MatTableModule,
    MatSortModule,
    SharedModule,
    MatMenuModule,
    MatButtonModule,
  ]
})
export class UsageModule {
}
