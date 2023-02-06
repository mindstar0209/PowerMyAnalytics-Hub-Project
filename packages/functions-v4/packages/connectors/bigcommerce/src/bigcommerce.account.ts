import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface BigCommerceAccount extends ProviderAccountDocument {
  id: string;
  timezone: string;
  currency: string;
}

// export type BigCommerceAccount = ProviderAccountDocument;
