import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface WooCommerceAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const woocommerceAuthenticationConfig: WooCommerceAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: '/wp-json/wc/v3/',
};

export const wooCommerceOrderStatuses = [
  'completed',
  'pending',
  'processing',
  'on-hold',
  'cancelled',
  'refunded',
  'failed',
  'trash',
];
