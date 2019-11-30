import {NgModule} from '@angular/core';
import {MatRippleModule} from '@angular/material/core';
import {SharedModule} from '@shared/shared.module';
import {ProviderCardComponent} from '@shared/components/provider-card/provider-card.component';


@NgModule({
  declarations: [
    ProviderCardComponent
  ],
  imports: [
    SharedModule,
    MatRippleModule
  ]
})
export class ProviderCardComponentModule {
}
