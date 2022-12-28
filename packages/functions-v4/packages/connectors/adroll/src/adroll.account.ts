import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface AdRollSubAccount {
  eid: string;
  name: string;
  currency: string;
}

export interface AdRollAccount extends ProviderAccountDocument {
  advertisables?: AdRollSubAccount[];
}
