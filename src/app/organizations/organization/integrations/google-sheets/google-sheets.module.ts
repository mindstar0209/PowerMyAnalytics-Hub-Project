import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {GoogleSheetsComponent} from './google-sheets.component';
import {RouterModule} from '@angular/router';
import {TranslocoModule} from '@ngneat/transloco';


@NgModule({
  declarations: [GoogleSheetsComponent],
  imports: [
    CommonModule,
    TranslocoModule,
    RouterModule.forChild([{
      path: '',
      component: GoogleSheetsComponent
    }])
  ]
})
export class GoogleSheetsModule {
}
