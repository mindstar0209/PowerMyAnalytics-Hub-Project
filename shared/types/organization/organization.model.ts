import {Organization, OrganizationBilling, OrganizationBillingEvent, OrganizationConnection, OrganizationGoogleAnalyticsImport} from './organization.interface';
import {WithId} from '../../interfaces/with-id';
import {BaseModel} from '../base';

export interface OrganizationModelBillingEvent extends OrganizationBillingEvent<Date> {
}

export interface OrganizationModelBilling extends OrganizationBilling<Date> {
}

export interface OrganizationModelConnection extends WithId<OrganizationConnection<Date>> {
}

export interface OrganizationModelGoogleAnalyticsImport extends OrganizationGoogleAnalyticsImport {
  accountId: string;
}

export interface OrganizationModel extends BaseModel, WithId<Omit<Organization<Date>, 'connections'>> {
  connections: Map<string, OrganizationModelConnection>;
}
