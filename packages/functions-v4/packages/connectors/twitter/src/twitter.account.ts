import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface TwitterAccount extends ProviderAccountDocument {
  adAccount?: string; // ad account that promotes this twitter account
}
