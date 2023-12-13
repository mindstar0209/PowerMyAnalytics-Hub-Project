import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface TwitterAccount extends ProviderAccountDocument {
  adAccounts?: TwitterSubAccount[]; // ad account that promotes this twitter account
}

export interface TwitterSubAccount {
  ad_accountId: string;
  name: string;
}
