import { OrganizationUsers, OrganizationUsersData } from '../interfaces/organization.interface';
import { BaseModel } from './base.model';

export interface OrganizationModelBilling {
  amount: number;
  date: Date;
}

export interface OrganizationModel extends BaseModel {
  id: string;
  name: string;
  zoho: {
    customerId: string;
    subscriptionId: string;
    lastBilling: OrganizationModelBilling;
    nextBilling: OrganizationModelBilling;
  };
  users: OrganizationUsers;
  usersData?: OrganizationUsersData;
}
