import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface TwitterAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  reqPath: string;
}

export const twitterAuthenticationConfig: TwitterAuthenticationConfig = {
  clientId: 'mLK2tcIAlRN6KyFloqMdPxuhm',
  clientSecret: '6zyjqqhEiOvWpPRjI1xioSpFMkLZexBC7tl7uHOIqdU4oVcdsD',
  tokenHost: 'https://api.twitter.com/oauth/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  apiUrl: 'https://api.pinterest.com/v1/',
  reqPath: 'request_token'
};
