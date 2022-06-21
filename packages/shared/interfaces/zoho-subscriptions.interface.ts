import {OrganizationBillingStatus, SubscriptionPlan} from '../types/organization/organization.interface';

export interface ZohoCustomer {
  customer_id?: string;
  display_name: string;
  email: string;
}

export interface ZohoCustomerContact {
  contactperson_id: string;
  email: string;
}

export interface ZohoCustomerCreditCard {
  card_id: string;
  status: string;
  last_four_digits: string;
  payment_gateway: string;
}

export interface ZohoSubscriptionAddon {
  addon_code: string;
  quantity: number;
}

export interface ZohoSubscriptionEvent {
  created_time: string;
  event_id: string;
  event_type: string;
  event_time_formatted: string;
  event_source: string;
  event_time: string;
  data: {
    subscription?: ZohoSubscription;
    payment?: ZohoPayment;
  };
}

export interface ZohoSubscriptionCoupon {
  coupon_code: string;
  discount_amount: number;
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
  end_of_term: boolean;
  plan: {
    plan_code: string;
  };
  card?: any;
  paypal_account?: any;
  addons: ZohoSubscriptionAddon[];
  previous_attribute?: ZohoPreviousAttribute;
  child_invoice_id?: string;
  product_id: string;
  name: string;
  custom_fields: Array<{
    label: string;
    value: string;
  }>;
  coupon?: ZohoSubscriptionCoupon;
}

export interface ZohoPayment {
  source: string;
  status: string;
  date: string;
  payment_mode: string;
  amount: number;
  reference_number: string;
  payment_id: string
  customer_id: string;
  customer_name: string;
  autotransaction: ZohoPaymentTransaction;
  invoices: ZohoPaymentInvoice[];
}

export interface ZohoPaymentTransaction {
  payment_gateway: string;
  gateway_error_code: string;
  cp_error_code: string;
  autotransaction_id: string;
  gateway_error_message: string;
  last_four_digits: string;
  paypal_account_email: string;
  gateway_transaction_id: string;
}

export interface ZohoPaymentInvoice {
  date: string;
  subscription_ids: string[];
  retry_count: number;
  invoice_id: string;
  transaction_type: string;
  invoice_number: string;
  invoice_amount: number;
  amount_applied: number;
  total: number;
  balance_amount: number;
}

export interface ZohoInvoice {
  invoice_id: string;
  number: string;
  invoice_date: string;
  due_date: string;
  total: number;
  currency_code: string;
  created_time: string;
  status: 'paid' | 'invoiced' | 'open' | 'unpaid' | 'dunning' | 'overdue' | 'partiallypaid';
}

export interface ZohoResponse {
  code: number;
  message: string;
  page_context?: {
    page: number;
    has_more_page: boolean;
  };
}

export interface ZohoPreviousAttribute {
  quantity: number;
  total: number;
  plan_id: string;
  plan_name: string;
  status: OrganizationBillingStatus;
}

export interface ZohoCustomersResponse extends ZohoResponse {
  customers: ZohoCustomer[];
}

export interface ZohoCustomerResponse extends ZohoResponse {
  customer: ZohoCustomer;
}

export interface ZohoCustomerContactsResponse extends ZohoResponse {
  contactpersons: ZohoCustomerContact[];
}

export interface ZohoCustomerContactResponse extends ZohoResponse {
  contactperson: ZohoCustomerContact;
}

export interface ZohoCustomerCardsResponse extends ZohoResponse {
  cards: ZohoCustomerCreditCard[];
}

export interface ZohoSubscriptionResponse extends ZohoResponse {
  subscription: ZohoSubscription;
}

export interface ZohoSubscriptionActivitiesResponse extends ZohoResponse {
  activities: any;
}

export interface ZohoInvoicesResponse extends ZohoResponse {
  invoices: ZohoInvoice[];
}

export interface ZohoInvoiceResponse extends ZohoResponse {
  invoice: {
    invoice_url: string;
    subscriptions: { subscription_id: string }[];
  };
}

export interface ZohoInvoice {
  invoice_id: string;
  number: string;
  invoice_date: string;
  due_date: string;
  total: number;
  currency_code: string;
  created_time: string;
  status: 'paid' | 'invoiced' | 'open' | 'unpaid' | 'dunning' | 'overdue' | 'partiallypaid';
}

export interface ZohoHostedPageResponse extends ZohoResponse {
  hostedpage: {
    url: string;
  };
}

export type TransactionType = 'All' | 'INVOICE' | 'PAYMENT' | 'CREDIT' | 'REFUND';

export interface ZohoCustomerTransaction {
  transaction_id: string;
  reference_id: string;
  date: string;
  type: string;
  status: string;
  amount: number;
}

export interface ZohoCustomerTransactionsResponse extends ZohoResponse {
  transactions: ZohoCustomerTransaction[];
}

export interface ZohoSubscriptionActivity {
  activity_id: string;
  description: string;
  activity_time: string;
  activity_time_formatted: string; // EST timezone, using format '06/02/2022 06:48 AM'
  commented_by: string;
}

export interface PricingInterface {
  plans: SubscriptionPlan[];
  addons: SubscriptionPlan[];
}
