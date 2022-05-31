import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface TwitterAdsAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  reqPath: string;
}

// https://developer.twitter.com/en/apps/15885211
export const twitteradsAuthenticationConfig: TwitterAdsAuthenticationConfig = {
  clientId: '2zB1TzZ1ZIXhq2r7egSglM9nZ',
  clientSecret: 'yK7EHt3e6A24c6i8uoVl4ek97Ks0G31JjNgUJN70gKTPY4KkKI',
  tokenHost: 'https://api.twitter.com/oauth/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  apiUrl: 'https://twitter.com/',
  reqPath: 'request_token'
};
