import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface MicrosoftSubAccount {
  Id: string;
  Name: string;
  Number: string;
  AccountLifeCycleStatus: 'Active' | string;
  currency: string;
  timezone: string;
  autoTagType: 'Inactive' | 'Preserve' | 'Replace';
}

export interface MicrosoftAccount extends ProviderAccountDocument {
  CustomerId?: string | null;
  activeAccounts?: MicrosoftSubAccount[];
}
