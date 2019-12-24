import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {NgxsModule} from '@ngxs/store';
import {IntegrationsRoutingModule} from './integrations-routing.module';
import {IntegrationsComponent} from './integrations.component';
import { MatTabsModule } from '@angular/material/tabs';
import {TranslocoModule} from '@ngneat/transloco';
import {ConnectorsState} from '@store/connectors/connectors.state';


@NgModule({
  declarations: [
    IntegrationsComponent
  ],
  imports: [
    CommonModule,
    IntegrationsRoutingModule,
    MatTabsModule,
    TranslocoModule,
    NgxsModule.forFeature([ConnectorsState])
  ]
})
export class IntegrationsModule {
}
