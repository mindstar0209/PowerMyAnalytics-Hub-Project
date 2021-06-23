import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {RouterModule} from '@angular/router';
import {TranslocoModule} from '@ngneat/transloco';
import {SharedModule} from '@shared/shared.module';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatMenuModule} from '@angular/material/menu';
import {MatButtonModule} from '@angular/material/button';
import {HubSheetsComponent} from './hub.component';
import {AgGridModule} from 'ag-grid-angular';

@NgModule({
  declarations: [
    HubSheetsComponent
  ],
  imports: [
    CommonModule,
    TranslocoModule,
    SharedModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatMenuModule,
    MatButtonModule,

    RouterModule.forChild([{
      path: '',
      component: HubSheetsComponent
    }]),

    AgGridModule.withComponents([])
  ]
})
export class HubSheetsModule {
}
