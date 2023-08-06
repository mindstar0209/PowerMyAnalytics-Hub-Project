import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface TikTokAccount extends ProviderAccountDocument {
  advertisers?: TikTokSubAccount[];
}

export interface TikTokSubAccount {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  balance: number;
}
