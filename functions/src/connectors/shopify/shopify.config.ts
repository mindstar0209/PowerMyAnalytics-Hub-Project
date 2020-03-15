import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface ShopifyAuthenticationConfig extends CredentialsAuthenticationConfig {
}

export const shopifyAuthenticationConfig: ShopifyAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-'
};
