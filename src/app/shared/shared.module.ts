import { CommonModule, KeyValuePipe } from '@angular/common';
import { NgModule } from '@angular/core';
import { FaIconLibrary, FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faFacebookF } from '@fortawesome/free-brands-svg-icons/faFacebookF';
import { faLinkedinIn } from '@fortawesome/free-brands-svg-icons/faLinkedinIn';
import { faTwitter } from '@fortawesome/free-brands-svg-icons/faTwitter';
import { faCheckCircle } from '@fortawesome/pro-light-svg-icons/faCheckCircle';
import { faChevronDown as falChevronDown } from '@fortawesome/pro-light-svg-icons/faChevronDown';
import { faTimes } from '@fortawesome/pro-light-svg-icons/faTimes';
import { faSearch } from '@fortawesome/pro-regular-svg-icons/faSearch';
import { faInbox } from '@fortawesome/pro-solid-svg-icons/faInbox';
import { faPrintSearch } from '@fortawesome/pro-solid-svg-icons/faPrintSearch';
import { faSignOut } from '@fortawesome/pro-solid-svg-icons/faSignOut';
import { DocumentPipe } from '@shared/pipes/document/document.pipe';
import { OrganizationPipe } from '@shared/pipes/organization/organization.pipe';
import { BaseComponent } from './components/base/base.component';
import { PageTitleComponent } from './components/page-title/page-title.component';
import { PictureComponent } from './components/picture/picture.component';
import { PromptComponent } from './components/prompt/prompt.component';
import { TableUserCellComponent } from './components/table-user-cell/table-user-cell.component';
import { UserPipe } from './pipes/auth/user.pipe';
import { ConnectorsProviderPipe } from './pipes/connectors-provider/connectors-provider.pipe';
import { NotificationPipe } from './pipes/notification/notification.pipe';
import { flatten } from 'lodash';

const sharedPipes = [
  UserPipe,
  DocumentPipe,
  OrganizationPipe,
  KeyValuePipe,
  NotificationPipe,
  ConnectorsProviderPipe,
];

const sharedComponents = [
  PictureComponent,
  TableUserCellComponent,
];

@NgModule({
  declarations: [
    ...sharedPipes,
    ...sharedComponents,
    PromptComponent,
    BaseComponent,
    PageTitleComponent,
  ],
  exports: [
    ...sharedPipes,
    ...sharedComponents,
    FontAwesomeModule,
    PageTitleComponent,
  ],
  imports: [
    CommonModule,
  ],
  providers: [
    ...sharedPipes
  ]
})
export class SharedModule {
  constructor(library: FaIconLibrary) {
    const brandIcons = [faLinkedinIn, faTwitter, faFacebookF];
    const lightIcons = [falChevronDown, faCheckCircle, faTimes];
    const regularIcons = [faSearch];
    const solidIcons = [faInbox, faSignOut, faPrintSearch];

    library.addIcons(...flatten([brandIcons, lightIcons, regularIcons, solidIcons]));
  }
}
