import {Auth} from './auth/base.auth';
import {Metadata} from './metadata/metadata';
import {ProviderAccountDocument} from './account.document';


export abstract class Provider<T extends ProviderAccountDocument = ProviderAccountDocument> {
  abstract type: string;
  abstract metadata: Metadata;
  abstract auth: Auth<T>;

  get authenticationInterfaceUrl(): string {
    return 'https://hub.powermyanalytics.com/organizations?provider=' + this.type;
  }
}

