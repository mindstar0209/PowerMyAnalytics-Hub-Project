import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NgxsModule } from '@ngxs/store';
import { ConnectorsProvidersState } from '@store/providers/connectors-providers-state.service';
import { ProviderDialogComponent } from './components/provider-dialog/provider-dialog.component';
import { ConnectorsRoutingModule } from './connectors-routing.module';
import { ConnectorsComponent } from './connectors.component';


@NgModule({
  declarations: [
    ConnectorsComponent,
    ProviderDialogComponent,
  ],
  imports: [
    CommonModule,
    ConnectorsRoutingModule,
    NgxsModule.forFeature([ConnectorsProvidersState]),
    MatButtonModule,
    MatProgressBarModule
  ]
})
export class ConnectorsModule {
}
