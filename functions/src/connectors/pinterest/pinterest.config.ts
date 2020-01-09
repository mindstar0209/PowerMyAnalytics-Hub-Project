import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface PinterestAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://developers.pinterest.com/apps/4899006592055258377/
// no localhost
export const pinterestAuthenticationConfig: PinterestAuthenticationConfig = {
  clientId: '4899006592055258377',
  clientSecret: 'bbfcd3dcb63a9a4056dfced436ff7a8a385317894a807dc2f2667e908b4e3442',
  tokenHost: 'https://api.pinterest.com/',
  tokenPath: 'v1/oauth/token',
  authorizationPath: 'oauth/',
  authScope: ['read_public', 'read_relationships'],
  apiUrl: 'https://api.pinterest.com/v1/'
};
