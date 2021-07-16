import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {RouterModule} from '@angular/router';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatRippleModule} from '@angular/material/core';
import {MatDialogModule} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatSelectModule} from '@angular/material/select';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import {FaIconLibrary, FontAwesomeModule} from '@fortawesome/angular-fontawesome';
import {faFacebookF} from '@fortawesome/free-brands-svg-icons/faFacebookF';
import {faLinkedinIn} from '@fortawesome/free-brands-svg-icons/faLinkedinIn';
import {faTwitter} from '@fortawesome/free-brands-svg-icons/faTwitter';
import {faChevronDown as falChevronDown} from '@fortawesome/pro-light-svg-icons/faChevronDown';
import {faChevronLeft as falChevronLeft} from '@fortawesome/pro-light-svg-icons/faChevronLeft';
import {faChevronRight as falChevronRight} from '@fortawesome/pro-light-svg-icons/faChevronRight';
import {faTimes} from '@fortawesome/pro-light-svg-icons/faTimes';
import {faSearch} from '@fortawesome/pro-regular-svg-icons/faSearch';
import {faCog} from '@fortawesome/pro-solid-svg-icons/faCog';
import {faEdit} from '@fortawesome/pro-solid-svg-icons/faEdit';
import {faInbox} from '@fortawesome/pro-solid-svg-icons/faInbox';
import {faPrintSearch} from '@fortawesome/pro-solid-svg-icons/faPrintSearch';
import {faTrash} from '@fortawesome/pro-solid-svg-icons/faTrash';
import {faPlus} from '@fortawesome/pro-solid-svg-icons/faPlus';
import {faCaretDown} from '@fortawesome/pro-solid-svg-icons/faCaretDown';
import {TranslocoModule} from '@ngneat/transloco';
import {NgxsModule} from '@ngxs/store';
import {PromptDialogComponent} from '@shared/components/prompt-dialog/prompt-dialog.component';
import {ProviderCardComponent} from '@shared/components/provider-card/provider-card.component';
import {AccountPipe} from '@shared/pipes/account/account.pipe';
import {ConnectorPipe} from '@shared/pipes/connector/connector.pipe';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';
import {LogPipe} from '@shared/pipes/logs/log.pipe';
import {OrganizationPipe} from '@shared/pipes/organization/organization.pipe';
import {SheetPipe} from '@shared/pipes/sheet/sheet.pipe';
import {LogsState} from '@store/logs/logs.state';
import {flatten} from 'lodash';
import {BaseComponent} from './components/base/base.component';
import {ConfigFormComponent} from './components/config-form/config-form.component';
import {ConfirmDialogComponent} from './components/confirm-dialog/confirm-dialog.component';
import {PageTitleComponent} from './components/page-title/page-title.component';
import {PictureComponent} from './components/picture/picture.component';
import {TableUserCellComponent} from './components/table-user-cell/table-user-cell.component';
import {UserPipe} from './pipes/auth/user.pipe';
import {ConnectorsProviderPipe} from './pipes/connectors-provider/connectors-provider.pipe';
import {NotificationPipe} from './pipes/notification/notification.pipe';
import {SignInWithGoogleComponent} from '../components/nav/auth-nav-items/sign-in-with-google/sign-in-with-google.component';
import {faCheckCircle} from '@fortawesome/pro-solid-svg-icons/faCheckCircle';
import {faInfoCircle} from '@fortawesome/pro-solid-svg-icons/faInfoCircle';
import {faEye} from '@fortawesome/pro-solid-svg-icons/faEye';
import {faExclamationTriangle} from '@fortawesome/pro-solid-svg-icons/faExclamationTriangle';
import {faArrowCircleLeft} from '@fortawesome/pro-solid-svg-icons/faArrowCircleLeft';
import {faSignOut} from '@fortawesome/pro-solid-svg-icons/faSignOut';
import {faUserCircle} from '@fortawesome/pro-solid-svg-icons/faUserCircle';
import {faClock} from '@fortawesome/pro-solid-svg-icons/faClock';
import {IconComponent} from './components/icon/icon.component';
import {faDatabase} from '@fortawesome/pro-solid-svg-icons/faDatabase';
import {faTimesSquare} from '@fortawesome/pro-solid-svg-icons/faTimesSquare';
import {MatTooltipModule} from '@angular/material/tooltip';
import {faCloudUpload} from '@fortawesome/pro-solid-svg-icons/faCloudUpload';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {faMinus} from '@fortawesome/pro-solid-svg-icons/faMinus';
import {faSyncAlt} from '@fortawesome/pro-solid-svg-icons/faSyncAlt';
import {SheetsTableComponent} from './components/sheets/sheets-table.component';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatMenuModule} from '@angular/material/menu';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatCardModule} from '@angular/material/card';
import {MatRadioModule} from '@angular/material/radio';
import {IntegrationComponent} from './components/integration/integration.component';
import {UsageTableComponent} from './components/usage-table/usage-table.component';
import {BackfillMenuModule} from '../components/backfill-menu/backfill-menu.module';
import {faBars} from '@fortawesome/pro-solid-svg-icons/faBars';

import {faAlbumCollection} from '@fortawesome/pro-solid-svg-icons/faAlbumCollection';
import {faHouseUser} from '@fortawesome/pro-solid-svg-icons/faHouseUser';
import {faFileExport} from '@fortawesome/pro-solid-svg-icons/faFileExport';
import {faTools} from '@fortawesome/pro-solid-svg-icons/faTools';
import {faObjectGroup} from '@fortawesome/pro-solid-svg-icons/faObjectGroup';
import {faUsers} from '@fortawesome/pro-solid-svg-icons/faUsers';
import {faMoneyBill} from '@fortawesome/pro-solid-svg-icons/faMoneyBill';
import {faEllipsisV} from '@fortawesome/pro-solid-svg-icons/faEllipsisV';
import {faBell} from '@fortawesome/pro-solid-svg-icons/faBell';
import {faQuestionCircle} from '@fortawesome/pro-solid-svg-icons/faQuestionCircle';
import {faTimesCircle} from '@fortawesome/pro-solid-svg-icons/faTimesCircle';
import {faBolt} from '@fortawesome/pro-solid-svg-icons/faBolt';

import {MatIconModule} from '@angular/material/icon';

const sharedPipes = [
  UserPipe,
  DocumentPipe,
  OrganizationPipe,
  AccountPipe,
  NotificationPipe,
  ConnectorPipe,
  ConnectorsProviderPipe,
  LogPipe,
  SheetPipe
];

const sharedComponents = [
  PictureComponent,
  TableUserCellComponent,
  ProviderCardComponent,
  BaseComponent,
  PageTitleComponent,
  ConfirmDialogComponent,
  PromptDialogComponent,
  ConfigFormComponent,
  SignInWithGoogleComponent,
  IconComponent,
  SheetsTableComponent,
  IntegrationComponent,
  UsageTableComponent
];

@NgModule({
  declarations: [
    ...sharedPipes,
    ...sharedComponents
  ],
  exports: [
    ...sharedPipes,
    ...sharedComponents,
    FontAwesomeModule,
    MatIconModule,
    PageTitleComponent,
    ConfigFormComponent
  ],
  imports: [
    CommonModule,
    RouterModule,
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
    FormsModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatTableModule,
    MatSortModule,
    MatMenuModule,
    MatRadioModule,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    MatIconModule,
    BackfillMenuModule
  ],
  providers: [
    ...sharedPipes,
  ]
})
export class SharedModule {
  constructor(library: FaIconLibrary) {
    const brandIcons = [faLinkedinIn, faTwitter, faFacebookF];
    const lightIcons = [falChevronDown, falChevronLeft, falChevronRight, faTimes];
    const regularIcons = [faSearch];
    const solidIcons = [faInbox, faSignOut, faPrintSearch, faCog, faEdit, faTrash, faMinus, faPlus, faCheckCircle, faInfoCircle,
      faDatabase, faTimesSquare, faCloudUpload, faSyncAlt, faEye, faArrowCircleLeft, faExclamationTriangle, faUserCircle, faClock, faCaretDown, faBars,
      faAlbumCollection, faHouseUser, faFileExport, faTools, faObjectGroup, faUsers, faMoneyBill, faEllipsisV, faBell, faQuestionCircle, faTimesCircle, faBolt];

    library.addIcons(...flatten([brandIcons, lightIcons, regularIcons, solidIcons]));
  }
}
