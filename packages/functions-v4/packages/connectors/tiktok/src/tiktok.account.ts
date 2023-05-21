import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface TikTokSubAccount {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  balance: number;
}

export interface TikTokAccount extends ProviderAccountDocument {
  advertisers?: TikTokSubAccount[];
}
