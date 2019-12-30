import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface WalmartAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const walmartAuthenticationConfig: WalmartAuthenticationConfig = {
  tokenHost: 'https://marketplace.walmartapis.com',
  tokenPath: '/v3/token',
  apiUrl: 'https://marketplace.walmartapis.com'
};
