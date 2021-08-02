import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {SharedModule} from '@shared/shared.module';
import {TranslocoModule} from '@ngneat/transloco';
import {MatButtonModule} from '@angular/material/button';

import {OverviewRoutingModule} from './overview-routing.module';
import {OverviewComponent} from './overview.component';

@NgModule({
  declarations: [
    OverviewComponent,
  ],
  imports: [
    CommonModule,
    OverviewRoutingModule,
    SharedModule,
    TranslocoModule,
    MatButtonModule
  
  ]
})
export class OverviewModule {
}
