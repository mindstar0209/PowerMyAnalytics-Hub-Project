import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface FacebookAdsSubAccount {
  id: string;
  name: string;

  account_status: number;
  customconversions?: {
    data: {id: string; name: string}[];
  };
  custom: Dictionary<string>;
  business?: {
    name: string;
  };
  business_name?: string;
}

export interface FacebookAccount extends ProviderAccountDocument {
  // pages?: FacebookPage[];
  accounts?: FacebookAdsSubAccount[];
}
