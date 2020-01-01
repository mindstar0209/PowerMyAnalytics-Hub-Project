import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface PinterestAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// TODO add redirect URI
export const pinterestAuthenticationConfig: PinterestAuthenticationConfig = {
  clientId: '4899006592055258377',
  clientSecret: 'bbfcd3dcb63a9a4056dfced436ff7a8a385317894a807dc2f2667e908b4e3442',
  tokenHost: 'https://api.pinterest.com/',
  tokenPath: 'v1/oauth/token',
  // authorizationHost: 'https://api.pinterest.com/',
  authorizationPath: 'oauth/',
  authScope: ['read_public', 'read_relationships'],
  apiUrl: 'https://api.pinterest.com/v1/'
};
