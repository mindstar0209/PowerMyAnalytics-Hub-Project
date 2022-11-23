import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface PinterestAdsSubAccount {
  id: string;
  name: string;
  currency: string;
}

export interface PinterestAccount extends ProviderAccountDocument {
  advertisers?: PinterestAdsSubAccount[];
}
