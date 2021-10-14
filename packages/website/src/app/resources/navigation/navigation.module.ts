import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {SharedModule} from '@shared/shared.module';
import {NavigationRoutingModule} from './navigation-routing.module';
import {NavigationComponent} from './navigation.component';
import {TranslocoModule} from '@ngneat/transloco';
import {MatCardModule} from '@angular/material/card';

@NgModule({
  declarations: [NavigationComponent],
  exports: [
    NavigationComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    NavigationRoutingModule,
    TranslocoModule,
    SharedModule,
    MatCardModule
  ]
})
export class NavigationModule {
}
