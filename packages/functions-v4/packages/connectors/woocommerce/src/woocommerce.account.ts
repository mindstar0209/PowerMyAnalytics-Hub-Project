import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface WoocommerceAccount extends ProviderAccountDocument {
  siteAddress?: string;
  timezone?: string;
}

// export type WoocommerceAccount = ProviderAccountDocument;
