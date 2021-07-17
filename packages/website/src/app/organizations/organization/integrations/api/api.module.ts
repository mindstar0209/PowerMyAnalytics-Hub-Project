import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ApiComponent} from './api.component';
import {RouterModule} from '@angular/router';
import {TranslocoModule} from '@ngneat/transloco';
import {SharedModule} from '../../../../shared/shared.module';

@NgModule({
  declarations: [ApiComponent],
  imports: [
    CommonModule,
    SharedModule,
    RouterModule.forChild([{
      path: '',
      component: ApiComponent
    }]),
    TranslocoModule
  ]
})
export class ApiModule {
}
