import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface QuoraAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// redirectUri can be changed only via email support: ads-api-help@quora.com
// https://www.quora.com/ads/oauth_client_data
export const quoraAuthenticationConfig: QuoraAuthenticationConfig = {
  clientId: '67e8099fd5d0422289da695ba23ba001',
  clientSecret: 'gHtyShQ9EmLIB0Wpq-c-wB4fJi1abA85-4nvTqfIFJc=',
  tokenHost: 'https://www.quora.com/_/oauth/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  authScope: 'ads_read',
  apiUrl: 'https://api.quora.com/ads/v0/'
};
