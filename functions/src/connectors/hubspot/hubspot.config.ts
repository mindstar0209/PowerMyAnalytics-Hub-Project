import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface HubSpotAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// TODO change redirectUri when going live (only 1 per app)
// https://app.hubspot.com/developer/4707539/application/196295
export const hubspotAuthenticationConfig: HubSpotAuthenticationConfig = {
  clientId: '4c987c8c-0451-4869-b5f9-6884c087e2ae',
  clientSecret: '6473ee61-1280-4ad4-bf14-389547022d23',
  tokenHost: 'https://api.hubapi.com/oauth/v1/',
  tokenPath: 'token',
  authorizationHost: 'https://app.hubspot.com/oauth/',
  authorizationPath: 'authorize',
  authScope: 'contacts content business-intelligence',
  apiUrl: 'https://api.hubapi.com/'
};
