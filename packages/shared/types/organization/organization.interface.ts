import {PublicUserData, UserRole} from '../user';
import {Dictionary} from '../../interfaces/dictionary.interface';

export type OrganizationBillingStatus =
  | 'live'
  | 'trial'
  | 'dunning'
  | 'unpaid'
  | 'non_renewing'
  | 'cancelled'
  | 'creation_failed'
  | 'cancelled_from_dunning'
  | 'expired'
  | 'trial_expired'
  | 'future'
  | 'paused';
export type PublicOrganizationConnectionData = PublicUserData;

export interface SubscriptionPlan {
  id: string;
  level: number;
  monthlyCode: string;
  yearlyCode: string;
  dataSources?: number;
  members?: number;
  accounts?: number;
  businessLocations?: number;
  spreadsheets: number;
  monthlyPrice: number;
  monthlyPriceVolume?: Dictionary<number>;
  yearlyPrice: number;
  yearlyPriceVolume?: Dictionary<number>;
  accountAddonId: string;
  locationAddonId?: string;
  dataSourceAddonId: string;
  accountsOverageMax: boolean;
  hidden?: boolean;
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

export interface OrganizationBillingCoupon {
  code: string;
  discountAmount: number;
}

export interface OrganizationBillingWarning<Time = Date> {
  isWarn: string;
  lastWarned: Time;
}

export interface OrganizationBilling<Time = Date> {
  provider: string;
  customerId: string;
  subscriptionId: string;
  status: OrganizationBillingStatus;
  planCode: string;
  addons: Dictionary<number>;
  lastBilling: OrganizationBillingEvent<Time>;
  currentBilling: OrganizationBillingEvent<Time>;
  nextBilling: OrganizationBillingEvent<Time>;
  paymentMethod?: {
    type: 'creditCard' | 'paypal';
    id: string;
  };
  paymentMethodIsOffline?: boolean; // Manually set to true for organizations paying offline via wire-transfer
  paymentMethodWarnDate?: Time | null; // Date when the organization was warned to provide a payment method
  coupon?: OrganizationBillingCoupon;
  users: string[];
  trialExtendedCount?: number;
  warning?: OrganizationBillingWarning<Time>;
}

export interface OrganizationBillingDetails {
  companyName: string;
  streetAddress: string;
  city: string;
  state: string;
  country: string;
  zip: string;
  phoneNumber: string;
  VAT: string;
  website: string;
  customerDisplayName?: string;
}

export interface OrganizationConnection<Time = Date> {
  type: string;
  data: PublicOrganizationConnectionData;
  usage: {[key: string]: {[key: string]: Time}};
  usageNames?: {[key: string]: {[key: string]: string}};
  createdAt: Time;
}

export interface OrganizationTrackers {
  ga?: {
    initialClientId?: string;
    latestClientId?: string;
  };
}

export interface OrganizationSQLDatabase<Time = Date> {
  host: string;
  port?: string;
  database: string;
  user: string;
  password: string;
  ssl?: {
    ca: string;
    key: string;
    cert: string;
  };
  status?: {
    isValid: boolean;
    lastCheck: Time;
  };
}

export interface OrganizationIntegration<Time = Date> {
  usedFirst: Time;
  usedLast: Time;
  status: OrganizationBillingStatus;
}

export interface OrganizationAccountUsage {
  date: string;
  name: string;
  isActive: boolean;
}

export interface Organization<Time = Date> {
  name: string;
  billing: OrganizationBilling<Time>;
  details: OrganizationBillingDetails;
  users: OrganizationUsers;
  usersData?: PublicUserData[];
  connections: Map<string, OrganizationConnection<Time>>;
  trackers: OrganizationTrackers;
  sqlDatabase?: OrganizationSQLDatabase<Time>;
  integrations?: {[key: string]: OrganizationIntegration<Time>};
  settings?: any;
  usage: Map<string, Map<string, Map<string, OrganizationAccountUsage>>>; // connector -> account -> subaccount
}

export interface OrganizationLookup {
  id: string;
  name: string;
  subscriptionId: string;
  emails: string[];
}

export interface OrganizationToken {
  apiToken: string;
  requestCount: number;
}

export interface ConnectorUsage {
  accountId: string;
  account: PublicOrganizationConnectionData;
  provider: string;
  connector: string;
  lastUsed: Date;
  usageKey: string;
  usageName: string | null;
  usageIsActive: boolean;
}
