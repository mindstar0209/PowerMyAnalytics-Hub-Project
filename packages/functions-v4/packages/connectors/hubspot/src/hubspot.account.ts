import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface HubSpotCustomProperty {
  description: string;
  label: string;
  name: string;
  type: string;
}

export interface HubSpotCustomObject {
  id: string;
  name: string;
  searchableProperties: string[];
  properties: HubSpotCustomProperty[];
}

export interface HubspotAccount extends ProviderAccountDocument {
  customproperties?: Dictionary<HubSpotCustomProperty[]>;
  customObjects?: Dictionary<HubSpotCustomObject>;
  contactPersona?: Dictionary;
  dealOwners?: Dictionary;
  dealStages?: Dictionary;
  ticketStages?: Dictionary;
  contactStages?: Dictionary;

  scopes: string[];
  timezone: string;
  currency: string;
}
