import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MembersRoutingModule} from './members-routing.module';
import {MembersComponent} from './members.component';
import {MemberSettingsComponent} from './member-settings/member-settings.component';
import {InviteMemberDialogComponent} from './invite-member-dialog/invite-member-dialog.component';
import {SharedModule} from '@shared/shared.module';
import {TranslocoModule} from '@ngneat/transloco';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatButtonModule} from '@angular/material/button';
import {MatMenuModule} from '@angular/material/menu';
import {MatFormFieldModule} from '@angular/material/form-field';
import {FormsModule} from '@angular/forms';
import {ReactiveFormsModule} from '@angular/forms';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatDialogModule} from '@angular/material/dialog';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatCheckboxModule} from '@angular/material/checkbox';

@NgModule({
  declarations: [
    MembersComponent,
    MemberSettingsComponent,
    InviteMemberDialogComponent
  ],
  imports: [
    CommonModule,
    MembersRoutingModule,
    SharedModule,
    TranslocoModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatMenuModule,
    MatFormFieldModule,
    FormsModule,
    ReactiveFormsModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatProgressBarModule,
    MatCheckboxModule
  ]
})
export class MembersModule {
}
