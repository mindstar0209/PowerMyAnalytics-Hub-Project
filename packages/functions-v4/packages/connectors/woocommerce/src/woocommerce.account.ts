import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface WooCommerceAccount extends ProviderAccountDocument {
  timezone?: string;
}
