import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface QuoraAccountsCampaign {
  id: string;
  name: string;
}

export interface QuoraSubAccount {
  id: string;
  name: string;
  campaigns?: QuoraAccountsCampaign[];
  currency: string;
}

export interface QuoraAccount extends ProviderAccountDocument {
  accounts?: QuoraSubAccount[];
}
