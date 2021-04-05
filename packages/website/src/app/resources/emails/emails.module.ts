import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {NgxsModule} from '@ngxs/store';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {SharedModule} from '@shared/shared.module';
import {EmailsRoutingModule} from './emails-routing.module';
import {TranslocoModule} from '@ngneat/transloco';
import {AngularFireStorageModule} from '@angular/fire/storage';
import {MatTabsModule} from '@angular/material/tabs';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatButtonModule} from '@angular/material/button';
import {MatMenuModule} from '@angular/material/menu';
import {EmailsComponent} from './emails.component';
import {EmailsState} from '../../core/store/emails/emails.state';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatSelectModule} from '@angular/material/select';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatInputModule} from '@angular/material/input';
import {FormsModule} from '@angular/forms';

@NgModule({
  declarations: [EmailsComponent],
  imports: [
    CommonModule,
    NgxsModule.forFeature([EmailsState]),
    MatProgressBarModule,
    SharedModule,
    EmailsRoutingModule,
    TranslocoModule,
    AngularFireStorageModule,
    MatTabsModule,
    MatTooltipModule,
    MatButtonModule,
    MatMenuModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatSelectModule,
    MatCheckboxModule,
    MatInputModule,
    FormsModule
  ]
})
export class EmailsModule {
}
