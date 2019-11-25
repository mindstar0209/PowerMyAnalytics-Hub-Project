import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxsModule } from '@ngxs/store';
import { OrganizationsState } from '@store/organizations/organizations.state';

import { OrganizationsRoutingModule } from './organizations-routing.module';
import { OrganizationsComponent } from './organizations.component';
import {ProvidersState} from '@store/providers/providers.state';


@NgModule({
  declarations: [OrganizationsComponent],
  imports: [
    CommonModule,
    OrganizationsRoutingModule,
    NgxsModule.forFeature([OrganizationsState, ProvidersState])
  ]
})
export class OrganizationsModule { }
