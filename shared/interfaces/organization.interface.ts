import * as firebase from 'firebase';
import { PublicUserData, UserPermission } from './user.interface';

export type OrganizationBillingStatus = 'live' | 'trial' | 'cancelled' | 'trial_expired';
export type OrganizationBillingPlanType = 'monthly' | 'yearly' | 'agency';

export interface PublicOrganizationData {
  name: string;
}

export interface OrganizationUsers {
  [userId: string]: UserPermission;
}

export interface OrganizationUsersData {
  [userId: string]: PublicUserData;
}

export interface OrganizationBillingEvent<Time = Date> {
  amount: number;
  date: Time;
}

export interface OrganizationBilling<Time = Date> {
  provider: string;
  customerId: string;
  subscriptionId: string;
  status: OrganizationBillingStatus;
  planType: OrganizationBillingPlanType;
  lastBilling: OrganizationBillingEvent<Time>;
  nextBilling: OrganizationBillingEvent<Time>;
}

export interface OrganizationConnection<Time = Date> {
  ref: firebase.firestore.DocumentReference;
  provider: string;
  data: {
    displayName: string;
    email: string;
    photoURL: string;
  },
  usage: { [key: string]: { [key: string]: Time } };
}

export interface Organization<Time = Date> {
  name: string;
  billing: OrganizationBilling<Time>;
  users: OrganizationUsers;
  usersData?: OrganizationUsersData;
  connections: OrganizationConnection<Time>[];
}
