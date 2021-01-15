import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {Auth} from './base.auth';

export class MetadataColor {
  constructor(public base: string, public contrast: string) {
  }
}

export interface OptionalMetadata {
  logo: string;
}

export class Metadata {
  logo: string;

  constructor(private type: string, public title: string, public color: MetadataColor, optional?: OptionalMetadata) {
    this.logo = (optional && optional.logo) || this.type + '/' + this.type;
  }
}


export abstract class Provider<T = ProviderAccountDocument> {
  abstract type: string;
  abstract metadata: Metadata;
  abstract auth: Auth;
}

