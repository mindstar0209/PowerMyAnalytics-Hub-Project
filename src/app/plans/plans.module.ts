import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PlansRoutingModule } from './plans-routing.module';
import { PlansComponent } from './plans.component';
import { PlansSelectorComponent } from './plans-selector/plans-selector.component';
import {CoreModule} from '../core/core.module';
import {TranslocoModule} from '@ngneat/transloco';
import {MatButtonModule} from '@angular/material/button';
import {MatRadioModule} from '@angular/material/radio';
import {FormsModule} from '@angular/forms';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';


@NgModule({
  declarations: [PlansComponent, PlansSelectorComponent],
  exports: [
    PlansSelectorComponent
  ],
  imports: [
    CommonModule,
    PlansRoutingModule,
    TranslocoModule,
    MatButtonModule,
    MatRadioModule,
    FormsModule,
    MatSlideToggleModule
  ]
})
export class PlansModule { }
