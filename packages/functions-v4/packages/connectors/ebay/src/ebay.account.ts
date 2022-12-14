import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface EbayAccount extends ProviderAccountDocument {
  site: string;
}
