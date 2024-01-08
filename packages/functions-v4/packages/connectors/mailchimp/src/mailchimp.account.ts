import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface MailchimpAccount extends ProviderAccountDocument {
  metadata: {
    dc: string;
    role: string;
  };
  timezone: string;

  lists?: any[];
  campaigns?: any[];
  automations?: any[];
  customerJourneys?: any[];
}
