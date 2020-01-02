import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface ShareASaleAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const shareASaleAuthenticationConfig: ShareASaleAuthenticationConfig = {
  tokenHost: 'https://marketplace.walmartapis.com',
  tokenPath: '/v3/token',
  apiUrl: 'https://marketplace.walmartapis.com'
};
