import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface HubSpotAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// V3 new app (only 1 redirectUri per app - production)
// https://app.hubspot.com/developer/4707539/application/212478
export const hubspotAuthenticationConfig: HubSpotAuthenticationConfig = {
  clientId: '62534b8e-ebcb-4783-b51a-642dd8a6dd08',
  clientSecret: '283bf08e-3817-491b-8a8f-9a6c63d12be7',
  tokenHost: 'https://api.hubapi.com/oauth/v1/',
  tokenPath: 'token',
  authorizationHost: 'https://app.hubspot.com/oauth/',
  authorizationPath: 'authorize',
  authScope: 'contacts content business-intelligence forms social',
  apiUrl: 'https://api.hubapi.com/'
};
