import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface SnapchatAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// new app when going live with V3 (can't edit redirectUri)
// only one redirectUri (no localhost, no dev)
export const snapchatAuthenticationConfig: SnapchatAuthenticationConfig = {
  clientId: 'e014a2b6-173a-4a14-9041-ec1095f8a3f0',
  clientSecret: 'fadda1ddd223a381c451',
  tokenHost: 'https://accounts.snapchat.com/login/oauth2/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  authScope: 'snapchat-marketing-api',
  apiUrl: 'https://adsapi.snapchat.com/v1/'
};
