import * as firebase from 'firebase/app';
import { OrganizationUsers, OrganizationUsersData } from '../interfaces/organization.interface';
import { BaseDocument } from './base.document';

export interface OrganizationDocumentBilling {
  amount: number;
  date: firebase.firestore.Timestamp;
}

export interface OrganizationDocument extends BaseDocument {
  name: string;
  zoho: {
    customerId: string;
    subscriptionId: string;
    lastBilling: OrganizationDocumentBilling;
    nextBilling: OrganizationDocumentBilling;
  };
  users: OrganizationUsers;
  usersData?: OrganizationUsersData;
}
