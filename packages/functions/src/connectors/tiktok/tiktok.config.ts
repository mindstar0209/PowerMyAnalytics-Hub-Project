import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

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
  authScope: '[1,2,3,4]',
  apiUrl: 'https://ads.tiktok.com/open_api/v1.1/'
};

export const tiktokDimensions = ['ad_id', 'campaign_id', 'adgroup_id'];
export const tiktokMetrics = ['click_cnt', 'show_cnt', 'convert_cnt', 'stat_cost', 'show_uv', 'effect_cnt'];
export const tiktokGroupBy = ['STAT_GROUP_BY_FIELD_STAT_TIME'];

export const tiktokStatus: Dictionary = {
  'ENABLE': 'Active',
  'DISABLE': 'Inactive'
};
