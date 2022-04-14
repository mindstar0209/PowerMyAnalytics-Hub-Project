import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface BigCommerceAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const bigCommerceAuthenticationConfig: BigCommerceAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: 'api.bigcommerce.com/stores/'
};

export const bigCommerceOrderStatuses = [
  'pending', 'awaitingPayment', 'awaitingFulfillment', 'awaitingShipment', 'awaitingPickup', 'partiallyShipped', 'completed',
  'shipped', 'cancelled', 'declined', 'refunded', 'disputed', 'manualVerificationRequired', 'partiallyRefunded'
];

