import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface ShopifyAccount extends ProviderAccountDocument {
  currency: string;
  plan_name: string;
  timezone: string;
}
