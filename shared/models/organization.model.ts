import {
  Organization, OrganizationBilling,
  OrganizationBillingEvent, OrganizationConnection,
} from '../interfaces/organization.interface';
import { WithId } from '../interfaces/with-id';
import {BaseModel} from './base.model';

export interface OrganizationModelBillingEvent extends OrganizationBillingEvent<Date> {
}

export interface OrganizationModelBilling extends OrganizationBilling<Date> {
}

export interface OrganizationModelConnection extends OrganizationConnection<Date> {
}

export interface OrganizationModel extends BaseModel, WithId<Organization<Date>> {
}
