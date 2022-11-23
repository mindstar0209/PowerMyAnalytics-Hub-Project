import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface TwitterAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  reqPath: string;
}

// https://developer.twitter.com/en/apps/15885211
export const twitterAuthenticationConfig: TwitterAuthenticationConfig = {
  clientId: 'mLK2tcIAlRN6KyFloqMdPxuhm',
  clientSecret: '6zyjqqhEiOvWpPRjI1xioSpFMkLZexBC7tl7uHOIqdU4oVcdsD',
  tokenHost: 'https://api.twitter.com/oauth/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  apiUrl: 'https://twitter.com/',
  reqPath: 'request_token',
};
