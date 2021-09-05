import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface PinterestAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://developers.pinterest.com/manage/1451068/
// no localhost
export const pinterestAuthenticationConfig: PinterestAuthenticationConfig = {
  clientId: '1451068',
  clientSecret: 'ae45ce980a7b18bb892a315798aa4658df27c26b',
  tokenHost: 'https://api.pinterest.com/',
  tokenPath: 'v3/oauth/access_token/',
  authorizationHost: 'https://www.pinterest.com/',
  authorizationPath: 'oauth',
  authScope: 'read_boards,read_pins,read_user_followers,read_users,read_advertisers,read_campaigns,read_pin_promotions',
  apiUrl: 'https://api.pinterest.com/v3/'
};
