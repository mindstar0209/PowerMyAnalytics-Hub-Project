import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {OrganizationsRoutingModule} from './organizations-routing.module';
import {OrganizationsComponent} from './organizations.component';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import {TranslocoModule} from '@ngneat/transloco';

@NgModule({
  declarations: [OrganizationsComponent],
  imports: [
    CommonModule,
    TranslocoModule,
    MatSnackBarModule,
    OrganizationsRoutingModule
  ]
})
export class OrganizationsModule {
}
