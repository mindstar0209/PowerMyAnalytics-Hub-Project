import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
//TODO We need to add webhooks to the code.
export interface EbayAccount extends ProviderAccountDocument {
  site: string;
}
