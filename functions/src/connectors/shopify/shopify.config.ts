import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface ShopifyAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
  graphQLendpoint: string;
}

export const shopifyAuthenticationConfig: ShopifyAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: 'https://',
  graphQLendpoint: 'https://'
};
