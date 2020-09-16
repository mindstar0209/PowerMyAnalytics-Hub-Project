import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface TikTokAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://ads.tiktok.com/marketing_api/apps/1665910255785989?rid=w74wpx0i71
// no localhost
export const tiktokAuthenticationConfig: TikTokAuthenticationConfig = {
  clientId: '1665910255785989',
  clientSecret: '4fd4ca3771d5d4ab97ce6f9c4cd593bd35e92ba7',
  tokenHost: 'https://ads.tiktok.com/',
  tokenPath: 'open_api/oauth2/access_token_v2/',
  authorizationPath: 'marketing_api/auth',
//  authScope: ['read_public', 'read_relationships'],
  apiUrl: 'https://ads.tiktok.com/open_api/v1.1/'
};
