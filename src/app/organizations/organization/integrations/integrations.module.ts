import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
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
    TranslocoModule
  ]
})
export class IntegrationsModule {
}
