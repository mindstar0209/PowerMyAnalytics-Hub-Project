import {
  Organization,
  OrganizationBilling,
  OrganizationBillingEvent,
  OrganizationConnection,
  OrganizationIntegration,
  OrganizationToken,
} from './organization.interface';
import {WithId} from '../../interfaces/with-id';
import {BaseModel} from '../base';

export interface OrganizationModelBillingEvent extends OrganizationBillingEvent<Date> {}

export interface OrganizationModelBilling extends OrganizationBilling<Date> {
  isActive: boolean;
}

export interface OrganizationModelConnection extends WithId<OrganizationConnection<Date>> {}

export interface OrganizationModelIntegration extends OrganizationIntegration<Date> {}

export interface OrganizationModel extends BaseModel, WithId<Omit<Organization<Date>, 'connections'>> {
  connections: Map<string, OrganizationModelConnection>;
  billing: OrganizationModelBilling;
}

export interface OrganizationTokenModel extends BaseModel, OrganizationToken {
  id: string;
}
