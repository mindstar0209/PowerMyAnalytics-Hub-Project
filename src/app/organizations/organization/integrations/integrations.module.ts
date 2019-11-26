import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { NgxsModule } from '@ngxs/store';
import { ConnectorsProvidersState } from '@store/providers/connectors-providers-state.service';
import { IntegrationsRoutingModule } from './integrations-routing.module';
import { IntegrationsComponent } from './integrations.component';
import {MatTabsModule} from '@angular/material';
import {TranslocoModule} from '@ngneat/transloco';


@NgModule({
  declarations: [
    IntegrationsComponent,
  ],
  imports: [
    CommonModule,
    IntegrationsRoutingModule,
    MatTabsModule,
    TranslocoModule,
    NgxsModule.forFeature([ConnectorsProvidersState])
  ]
})
export class IntegrationsModule {
}
