import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {OrganizationsRoutingModule} from './organizations-routing.module';
import {OrganizationsComponent} from './organizations.component';

@NgModule({
  declarations: [OrganizationsComponent],
  imports: [
    CommonModule,
    OrganizationsRoutingModule
  ]
})
export class OrganizationsModule {
}
