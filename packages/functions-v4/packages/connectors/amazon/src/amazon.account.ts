import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface AmazonAdsSubAccount {
  id: string;
  name: string;
  type: 'seller' | 'vendor';
  marketplaceId: string;
  currency?: string;
  timezone?: string;
}

export interface AmazonAdsAccount extends ProviderAccountDocument {
  profiles?: AmazonAdsSubAccount[];
}
