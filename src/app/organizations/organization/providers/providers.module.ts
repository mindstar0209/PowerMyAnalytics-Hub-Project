import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatRippleModule } from '@angular/material/core';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoModule } from '@ngneat/transloco';
import { NgxsModule } from '@ngxs/store';
import { SharedModule } from '@shared/shared.module';
import { ConnectorsProvidersState } from '@store/providers/providers.state';
import { ProviderDialogComponent } from './components/provider-dialog/provider-dialog.component';
import { ProvidersRoutingModule } from './providers-routing.module';
import { ProvidersComponent } from './providers.component';
import { ProviderAccountsComponent } from './components/provider-accounts/provider-accounts.component';


@NgModule({
  declarations: [
    ProvidersComponent,
    ProviderDialogComponent,
    ProviderAccountsComponent,
  ],
  imports: [
    CommonModule,
    ProvidersRoutingModule,
    NgxsModule.forFeature([ConnectorsProvidersState]),
    MatButtonModule,
    MatProgressBarModule,
    SharedModule,
    TranslocoModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatTooltipModule,
    MatRippleModule,
    MatBadgeModule
  ]
})
export class ProvidersModule {
}
