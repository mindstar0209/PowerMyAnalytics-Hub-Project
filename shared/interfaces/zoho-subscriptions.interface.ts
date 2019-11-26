import {OrganizationBillingStatus} from '../types/organization/organization.interface';

export interface ZohoCustomer {
  customer_id?: string;
  display_name: string;
  email: string;
}

export interface ZohoSubscriptionAddon {
  addon_code: string;
  quantity: number;
}

export interface ZohoSubscription {
  subscription_id: string;
  status: OrganizationBillingStatus;
  trial_remaining_days: number;
  customer: ZohoCustomer;
  customer_id: string;
  amount: number;
  last_billing_at: string;
  next_billing_at: string;
  plan: {
    plan_code: string;
  };
  addons: ZohoSubscriptionAddon[];
  custom_fields: Array<{
    label: string;
    value: string;
  }>;
}

export interface ZohoResponse {
  code: number;
  message: string;
}

export interface ZohoCustomersResponse extends ZohoResponse {
  customers: ZohoCustomer[];
}

export interface ZohoSubscriptionResponse extends ZohoResponse {
  subscription: ZohoSubscription;
}

export interface ZohoUpdateCardResponse extends ZohoResponse {
  hostedpage: {
    url: string;
  };
}
