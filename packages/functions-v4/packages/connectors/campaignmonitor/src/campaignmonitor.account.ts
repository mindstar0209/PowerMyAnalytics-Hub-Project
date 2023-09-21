import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface CampaignMonitorSubAccount {
  id: string;
  name: string;
  lists?: string[];
  segments?: string[];
  campaigns?: string[];
  journeys?: string[];
  currency: string;
  // timezone: string; not in normal form, investigate if needed
}

export interface CampaignMonitorAccount extends ProviderAccountDocument {
  clients?: CampaignMonitorSubAccount[];
}
