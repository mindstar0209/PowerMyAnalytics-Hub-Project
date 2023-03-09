import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface OutbrainSubAccount {
  id: string;
  name: string;
  custom: string[]; // custom conversions
}

export interface OutbrainAccount extends ProviderAccountDocument {
  marketers?: OutbrainSubAccount[];
}
