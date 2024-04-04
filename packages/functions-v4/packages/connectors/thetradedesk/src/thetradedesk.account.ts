import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface TheTradeDeskAccount extends ProviderAccountDocument {
  advertisers?: TheTradeDeskAdvertiser[];
  advertisersIdHash?: string;
  schedulerId?: string;
}

export interface TheTradeDeskAdvertiser {
  id: string;
  name: string;
  currency: string;
  campaignIds: string[];
}
