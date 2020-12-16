import {PublicUserData, UserRole} from '../user';
import {Dictionary} from '../../interfaces/dictionary.interface';

export type OrganizationBillingStatus = 'live' | 'trial' | 'dunning' | 'unpaid' | 'non_renewing' | 'cancelled' |
  'creation_failed' | 'cancelled_from_dunning' | 'expired' | 'trial_expired ' | 'future' | 'paused';
export type PublicOrganizationConnectionData = PublicUserData;

export interface SubscriptionPlan {
  id: string;
  monthlyCode: string;
  yearlyCode: string;
  dataSources?: number;
  members?: number;
  accounts?: number;
  businessLocations?: number;
  spreadsheets?: number;
  monthlyPrice: number;
  yearlyPrice: number;
  volumeLimit1?: number; // Volume pricing with 3 tiers. This is tier 1 limit. E.G. When volume ranges are  1-2, 3-7, 8-unlimited  then this will be 2
  volumeLimit2?: number; // Volume pricing with 3 tiers. This is tier 2 limit. E.G. When volume ranges are  1-2, 3-7, 8-unlimited  then this will be 7
  monthlyPriceVolume1?: number;
  monthlyPriceVolume2?: number;
  yearlyPriceVolume1?: number;
  yearlyPriceVolume2?: number;
}

export interface PublicOrganizationData {
  name: string;
}

export interface OrganizationUsers {
  [userId: string]: UserRole;
}

export interface OrganizationBillingEvent<Time = Date> {
  amount: number;
  date: Time | null;
}

export interface OrganizationBilling<Time = Date> {
  provider: string;
  customerId: string;
  subscriptionId: string;
  status: OrganizationBillingStatus;
  planCode: string;
  addons: Dictionary<number>;
  lastBilling: OrganizationBillingEvent<Time>;
  nextBilling: OrganizationBillingEvent<Time>;
  paymentMethod?: {
    type: 'creditCard' | 'paypal';
    id: string
  };
  users: string[];
  lastUpdatedSpreadsheet: Time;
}

export interface OrganizationConnection<Time = Date> {
  type: string;
  data: PublicOrganizationConnectionData;
  usage: { [key: string]: { [key: string]: Time } };
  usageNames?: { [key: string]: { [key: string]: string } };
  createdAt: Time;
}

export interface OrganizationTrackers {
  ga?: {
    initialClientId?: string;
    latestClientId?: string;
  };
}

export interface Organization<Time = Date> {
  name: string;
  billing: OrganizationBilling<Time>;
  users: OrganizationUsers;
  usersData?: PublicUserData[];
  connections: Map<string, OrganizationConnection<Time>>;
  trackers: OrganizationTrackers;
}
