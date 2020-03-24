import {Organization, OrganizationBilling, OrganizationBillingEvent, OrganizationConnection} from './organization.interface';
import {WithId} from '../../interfaces/with-id';
import {BaseModel} from '../base';
import {Dictionary} from '../../interfaces/dictionary.interface';

export interface OrganizationModelBillingEvent extends OrganizationBillingEvent<Date> {
}

export interface OrganizationModelBilling extends OrganizationBilling<Date> {
  isActive: boolean;
}

export interface OrganizationModelConnection extends WithId<OrganizationConnection<Date>> {
}

export interface OrganizationModelBillingDetails {
  companyName: string;
  streetAddress: string;
  city: string;
  state: string;
  country: string;
  zip: string;
  phoneNumber: string;
  VAT: string;
  website: string;
}

export interface OrganizationModel extends BaseModel, WithId<Omit<Organization<Date>, 'connections'>> {
  connections: Map<string, OrganizationModelConnection>;
  details: OrganizationModelBillingDetails;
  billing: OrganizationModelBilling;
  usage: Dictionary<Dictionary<string>>;
}
