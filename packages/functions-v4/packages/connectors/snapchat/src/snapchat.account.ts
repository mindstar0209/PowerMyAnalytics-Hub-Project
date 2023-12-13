import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface SnapchatSubAccount {
  advertiser_organization_id: string;
  agency_representing_client: boolean;
  billing_center_id: string;
  billing_type: string;
  client_paying_invoices: boolean;
  created_at: Date;
  currency: string;
  funding_source_ids: string[];
  id: string;
  name: string;
  organization_id: string;
  organization_name: string;
  status: string;
  timezone: string;
  type: string;
  updated_at: Date;
}

export interface SnapchatAccount extends ProviderAccountDocument {
  adAccounts?: SnapchatSubAccount[];
}
