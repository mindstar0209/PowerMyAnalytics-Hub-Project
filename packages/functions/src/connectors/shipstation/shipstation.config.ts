import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface shipStationAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const shipStationAuthenticationConfig: shipStationAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: 'https://ssapi.shipstation.com/',
};

export const shipstationOrderStatuses = [
  'awaiting_payment',
  'awaiting_shipment',
  'pending_fulfillment',
  'shipped',
  'on_hold',
  'cancelled',
];
