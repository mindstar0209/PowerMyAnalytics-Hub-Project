import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface TheTradeDeskAccount extends ProviderAccountDocument {
  advertisers?: TheTradeDeskAdvertiser[];
}

export interface TheTradeDeskAdvertiser {
  id: string;
  name: string;
  currency: string;
  campaignIds: string[];
}
