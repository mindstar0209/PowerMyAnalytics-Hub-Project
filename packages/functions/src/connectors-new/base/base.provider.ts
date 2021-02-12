import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {Auth} from './auth/base.auth';
import {Metadata} from './base.metadata';




export abstract class Provider<T = ProviderAccountDocument> {
  abstract type: string;
  abstract metadata: Metadata;
  abstract auth: Auth;
}

