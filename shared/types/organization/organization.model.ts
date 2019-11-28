import {Organization, OrganizationBilling, OrganizationBillingEvent, OrganizationConnection} from './organization.interface';
import {WithId} from '../../interfaces/with-id';
import {BaseModel} from '../base';

export interface OrganizationModelBillingEvent extends OrganizationBillingEvent<Date> {
}

export interface OrganizationModelBilling extends OrganizationBilling<Date> {
}

export interface OrganizationModelConnection extends WithId<Omit<OrganizationConnection<Date>, 'ref'>> {
}

export interface OrganizationModel extends BaseModel, WithId<Omit<Organization<Date>, 'connections'>> {
  connections: Map<string, OrganizationModelConnection>;
}
