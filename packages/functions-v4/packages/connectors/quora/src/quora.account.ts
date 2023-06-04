import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface QuoraAccount extends ProviderAccountDocument {
  accounts?: QuoraSubAccount[];
}

export interface QuoraSubAccount {
  campaigns?: QuoraAccountsCampaign[];
  id: string;
  name: string;
  currency: string;
}

export interface QuoraAccountsCampaign {
  id: string;
  name: string;
}
