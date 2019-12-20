import { PublicUserData, UserRole } from '../user';

export type OrganizationBillingStatus = 'live' | 'trial' | 'cancelled' | 'trial_expired';
export type OrganizationBillingPlanType = 'monthly' | 'yearly' | 'agency';
export type PublicOrganizationConnectionData = PublicUserData;

export interface PublicOrganizationData {
  name: string;
}

export interface OrganizationUsers {
  [userId: string]: UserRole;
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
  type: string;
  data: PublicOrganizationConnectionData;
  usage: { [key: string]: { [key: string]: Time } };
  createdAt: Time;
}

export interface OrganizationGoogleAnalyticsImport {
  connectorType: string;
  connectorQuery: any;
  timeOffset: number;
  ga: {
    accountId: string;
    webPropertyId: string;
    dataSourceId: string;
    profileId: string;
  };
  connector: {
    type: string;
  };
  defaultValues: {
    source: string;
    medium: string;
  };
}

export interface Organization<Time = Date> {
  name: string;
  billing: OrganizationBilling<Time>;
  users: OrganizationUsers;
  usersData?: PublicUserData[];
  connections: Map<string, OrganizationConnection<Time>>;
  gaImports: Map<string, OrganizationGoogleAnalyticsImport>;
}
