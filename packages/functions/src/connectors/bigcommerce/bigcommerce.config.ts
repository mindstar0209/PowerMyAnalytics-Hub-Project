import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface BigCommerceAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const bigCommerceAuthenticationConfig: BigCommerceAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: 'api.bigcommerce.com/stores/',
};

export const bigCommerceOrderStatuses = [
  'Pending',
  'Awaiting Payment',
  'Awaiting Fulfillment',
  'Awaiting Shipment',
  'Awaiting Pickup',
  'Partially Shipped',
  'Completed',
  'Shipped',
  'Cancelled',
  'Declined',
  'Refunded',
  'Disputed',
  'Manual Verification Required',
  'Partially Refunded',
];
