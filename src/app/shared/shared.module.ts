import {CommonModule, KeyValuePipe} from '@angular/common';
import {NgModule} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatDialogModule} from '@angular/material/dialog';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {FaIconLibrary, FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {faFacebookF} from '@fortawesome/free-brands-svg-icons/faFacebookF';
import {faLinkedinIn} from '@fortawesome/free-brands-svg-icons/faLinkedinIn';
import {faTwitter} from '@fortawesome/free-brands-svg-icons/faTwitter';
import {faCheckCircle} from '@fortawesome/pro-light-svg-icons/faCheckCircle';
import {faChevronDown as falChevronDown} from '@fortawesome/pro-light-svg-icons/faChevronDown';
import {faTimes} from '@fortawesome/pro-light-svg-icons/faTimes';
import {faSearch} from '@fortawesome/pro-regular-svg-icons/faSearch';
import {faCog} from '@fortawesome/pro-solid-svg-icons/faCog';
import {faInbox} from '@fortawesome/pro-solid-svg-icons/faInbox';
import {faPrintSearch} from '@fortawesome/pro-solid-svg-icons/faPrintSearch';
import {faSignOut} from '@fortawesome/pro-solid-svg-icons/faSignOut';
import {TranslocoModule} from '@ngneat/transloco';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';
import {OrganizationPipe} from '@shared/pipes/organization/organization.pipe';
import {flatten} from 'lodash';
import {BaseComponent} from './components/base/base.component';
import {ConfirmDialogComponent} from './components/confirm-dialog/confirm-dialog.component';
import {PageTitleComponent} from './components/page-title/page-title.component';
import {PictureComponent} from './components/picture/picture.component';
import {TableUserCellComponent} from './components/table-user-cell/table-user-cell.component';
import {UserPipe} from './pipes/auth/user.pipe';
import {ConnectorsProviderPipe} from './pipes/connectors-provider/connectors-provider.pipe';
import {NotificationPipe} from './pipes/notification/notification.pipe';
import {AccountPipe} from '@shared/pipes/account/account.pipe';
import {MatRippleModule} from '@angular/material';
import {ProviderCardComponent} from '@shared/components/provider-card/provider-card.component';
import {ConnectorPipe} from '@shared/pipes/connector/connector.pipe';
import {NgxsModule} from '@ngxs/store';
import {LogsState} from '@store/logs/logs.state';
import {LogPipe} from '@shared/pipes/logs/log.pipe';
import { ConfigFormComponent } from './components/config-form/config-form.component';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {ReactiveFormsModule} from '@angular/forms';
import {PromptDialogComponent} from '@shared/components/prompt-dialog/prompt-dialog.component';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import {faEdit} from '@fortawesome/pro-solid-svg-icons/faEdit';
import {faTrash} from '@fortawesome/pro-solid-svg-icons/faTrash';

const sharedPipes = [
  UserPipe,
  DocumentPipe,
  OrganizationPipe,
  AccountPipe,
  KeyValuePipe,
  NotificationPipe,
  ConnectorPipe,
  ConnectorsProviderPipe,
  LogPipe
];

const sharedComponents = [
  PictureComponent,
  TableUserCellComponent,
  ProviderCardComponent,
  BaseComponent,
  PageTitleComponent,
  ConfirmDialogComponent,
  PromptDialogComponent
];

@NgModule({
  declarations: [
    ...sharedPipes,
    ...sharedComponents,
    ConfigFormComponent
  ],
  exports: [
    ...sharedPipes,
    ...sharedComponents,
    FontAwesomeModule,
    PageTitleComponent,
    ConfigFormComponent
  ],
  imports: [
    CommonModule,
    TranslocoModule,
    MatDialogModule,
    MatButtonModule,
    MatProgressBarModule,
    MatRippleModule,
    FontAwesomeModule,
    NgxsModule.forFeature([LogsState]),
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    MatSnackBarModule
  ],
  providers: [
    ...sharedPipes,
  ]
})
export class SharedModule {
  constructor(library: FaIconLibrary) {
    const brandIcons = [faLinkedinIn, faTwitter, faFacebookF];
    const lightIcons = [falChevronDown, faCheckCircle, faTimes];
    const regularIcons = [faSearch];
    const solidIcons = [faInbox, faSignOut, faPrintSearch, faCog, faEdit, faTrash];

    library.addIcons(...flatten([brandIcons, lightIcons, regularIcons, solidIcons]));
  }
}
