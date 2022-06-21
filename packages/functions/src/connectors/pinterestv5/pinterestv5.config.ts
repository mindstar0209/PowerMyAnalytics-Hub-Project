import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface PinterestV5AuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://developers.pinterest.com/manage/1451068/
// no localhost
export const pinterestV5AuthenticationConfig: PinterestV5AuthenticationConfig = {
  clientId: '1451068',
  clientSecret: 'ae45ce980a7b18bb892a315798aa4658df27c26b',
  tokenHost: 'https://api.pinterest.com/',
  tokenPath: 'v5/oauth/token',
  authorizationHost: 'https://www.pinterest.com/',
  authorizationPath: 'oauth',
  authScope: 'boards:read,pins:read,user_accounts:read,ads:read',
  apiUrl: 'https://api.pinterest.com/v5/'
};
