import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {GoogleLookerStudioComponent} from './google-looker-studio.component';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {MatSelectModule} from '@angular/material/select';
import {SharedModule} from '@shared/shared.module';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {RouterModule} from '@angular/router';
import {TranslocoModule} from '@ngneat/transloco';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatCheckboxModule} from '@angular/material/checkbox';

@NgModule({
  declarations: [GoogleLookerStudioComponent],
  imports: [
    CommonModule,
    SharedModule,
    ReactiveFormsModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatProgressBarModule,
    RouterModule.forChild([
      {
        path: '',
        component: GoogleLookerStudioComponent,
      },
    ]),
    TranslocoModule,
    MatTooltipModule,
    MatCheckboxModule,
  ],
})
export class GoogleLookerStudioModule {}
