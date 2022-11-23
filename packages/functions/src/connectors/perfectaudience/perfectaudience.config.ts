import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface PerfectAudienceAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const perfectAudienceAuthenticationConfig: PerfectAudienceAuthenticationConfig = {
  tokenHost: 'https://api.perfectaudience.com',
  tokenPath: '/auth',
  apiUrl: 'https://api.perfectaudience.com/',
};
