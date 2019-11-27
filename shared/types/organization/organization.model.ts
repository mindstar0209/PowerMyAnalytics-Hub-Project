import {
  Organization, OrganizationBilling,
  OrganizationBillingEvent, OrganizationConnection,
} from './organization.interface';
import { WithId } from '../../interfaces/with-id';
import {BaseModel} from '../base/base.model';

export interface OrganizationModelBillingEvent extends OrganizationBillingEvent<Date> {
}

export interface OrganizationModelBilling extends OrganizationBilling<Date> {
}

export interface OrganizationModelConnection extends Omit<OrganizationConnection<Date>, 'ref'> {
}

export interface OrganizationModel extends BaseModel, WithId<Organization<Date>> {
}
