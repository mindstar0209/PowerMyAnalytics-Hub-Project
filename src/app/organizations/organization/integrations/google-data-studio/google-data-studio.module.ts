import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {GoogleDataStudioComponent} from './google-data-studio.component';
import {SharedModule} from '@shared/shared.module';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {RouterModule} from '@angular/router';
import {TranslocoModule} from '@ngneat/transloco';


@NgModule({
  declarations: [GoogleDataStudioComponent],
  imports: [
    CommonModule,
    SharedModule,
    MatProgressBarModule,
    RouterModule.forChild([{
      path: '',
      component: GoogleDataStudioComponent
    }]),
    TranslocoModule
  ]
})
export class GoogleDataStudioModule {
}
