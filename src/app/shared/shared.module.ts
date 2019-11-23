import { CommonModule, KeyValuePipe } from '@angular/common';
import { NgModule } from '@angular/core';
import { FaIconLibrary, FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faFacebookF } from '@fortawesome/free-brands-svg-icons/faFacebookF';
import { faLinkedinIn } from '@fortawesome/free-brands-svg-icons/faLinkedinIn';
import { faTwitter } from '@fortawesome/free-brands-svg-icons/faTwitter';
import { faCheckCircle } from '@fortawesome/pro-light-svg-icons/faCheckCircle';
import { faChevronDown as falChevronDown } from '@fortawesome/pro-light-svg-icons/faChevronDown';
import { faSearch } from '@fortawesome/pro-regular-svg-icons/faSearch';
import { OrganizationPipe } from '@shared/pipes/organization/organization.pipe';
import { BaseComponent } from './components/base/base.component';
import { PageTitleComponent } from './components/page-title/page-title.component';
import { PictureComponent } from './components/picture/picture.component';
import { PromptComponent } from './components/prompt/prompt.component';
import { UserPipe } from './pipes/auth/user.pipe';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';

const sharedPipes = [
  UserPipe,
  DocumentPipe,
  OrganizationPipe,
  KeyValuePipe,
];

const sharedComponents = [
  PictureComponent,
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
    library.addIcons(faLinkedinIn, faTwitter, faFacebookF, falChevronDown, faCheckCircle, faSearch);
  }
}
