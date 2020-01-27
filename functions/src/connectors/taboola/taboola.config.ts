import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface TaboolaAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const taboolaAuthenticationConfig: TaboolaAuthenticationConfig = {
  tokenHost: 'https://backstage.taboola.com',
  tokenPath: '/backstage/oauth/token',
  apiUrl: 'https://backstage.taboola.com'
};
