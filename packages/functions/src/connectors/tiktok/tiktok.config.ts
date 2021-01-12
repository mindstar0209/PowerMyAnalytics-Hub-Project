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

export const tiktokDimensions: string[] = ['ad_id', 'campaign_id', 'adgroup_id'];
export const tiktokAudienceDimensions: string[] = ['gender', 'age', 'country_code', 'platform', 'placement'];
export const tiktokMetrics: string[] = ['clicks', 'impressions', 'real_time_conversion', 'spend', 'reach', 'real_time_result', 'video_play_actions', 'video_watched_2s', 'video_watched_6s', 'video_views_p25', 'video_views_p50', 'video_views_p75', 'video_views_p100'];

export const tiktokStatus: Dictionary = {
  'ENABLE': 'Active',
  'DISABLE': 'Inactive'
};

export const tiktokLevels: Dictionary = {
  'advertiser_id': 'AUCTION_ADVERTISER',
  'campaign_id': 'AUCTION_CAMPAIGN',
  'adgroup_id': 'AUCTION_ADGROUP',
  'ad_id': 'AUCTION_AD'
};

export const tiktokAudience: Dictionary = {
  'age': {
    'AGE_13_17': '13-17 years old',
    'AGE_18_24': '18-24 years old',
    'AGE_25_34': '25-34 years old',
    'AGE_35_44': '35-44 years old',
    'AGE_45_54': '45-54 years old',
    'AGE_55_100': '55+'
  },
  'placement_id': {
    'PLACEMENT_TOPBUZZ': 'TopBuzz',
    'PLACEMENT_VIGO': 'Vigo',
    'PLACEMENT_TIKTOK': 'TikTok',
    'PLACEMENT_HELO': 'Helo',
    'PLACEMENT_PANGLE': 'Pangle'
  },
  'platform': {
    'ANDROID': 'android',
    'IOS': 'iOS',
    'PC': 'PC'
  }
};

