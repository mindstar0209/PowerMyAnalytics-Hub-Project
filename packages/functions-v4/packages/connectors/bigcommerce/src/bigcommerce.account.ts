import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface BigCommerceAccount extends ProviderAccountDocument {
  timezone: string;
  currency: string;
}
