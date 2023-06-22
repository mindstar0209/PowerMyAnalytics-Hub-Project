import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface AmazonMwsAccount extends ProviderAccountDocument {
  marketplaces?: string[]; // all client marketplaces
  marketplace: string; // default marketplace
  isFBA?: string;
}
