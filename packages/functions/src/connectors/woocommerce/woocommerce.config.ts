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

export const wooCommerceOrderMetrics = [
  'discount_total',
  'discount_tax',
  'shipping_total',
  'shipping_tax',
  'cart_tax',
  'total',
  'total_tax',
  'prices_include_tax',
];

export const wooCommerceLineItemsMetrics = ['price', 'subtotal', 'quantity', 'subtotal_tax'];
