import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface AppleSearchAdsAccount extends ProviderAccountDocument {
  campaigns?: any[];
}
