import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface CriteoSubAccount {
  id: string;
  name: string;
}

export interface CriteoAccount extends ProviderAccountDocument {
  currency: string;
  advertisers?: CriteoSubAccount[];
}
