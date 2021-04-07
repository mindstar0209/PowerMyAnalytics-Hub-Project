import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {TikTokType} from './tiktok.connector';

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

// export const tiktokDimensions: string[] = ['ad_id', 'campaign_id', 'adgroup_id'];
// export const tiktokAudienceDimensions: string[] = ['gender', 'age', 'country_code', 'platform', 'placement'];
export const tiktokDimensions: Dictionary<string[]> = {
  'ads': ['ad_id'],
  'ads_age_gender': ['gender', 'age'],
  'ads_country_code': ['country_code'],
  'ads_platform': ['platform'],
  'ads_placement': ['placement']
};
export const tiktokAdsMetrics: string[] = ['campaign_id', 'adgroup_id', 'total_sales_lead', 'total_sales_lead_value', 'follows', 'profile_visits', 'shares', 'comments', 'likes', 'clicks', 'real_time_conversion', 'impressions', 'spend', 'reach', 'video_play_actions', 'video_watched_2s', 'video_watched_6s', 'video_views_p25', 'video_views_p50', 'video_views_p75', 'video_views_p100'];
export const tiktokAudienceMetrics: string[] = ['clicks', 'impressions', 'spend', 'real_time_conversion'];

export const tiktokOnOffStatus: Dictionary = {
  'ENABLE': 'Active',
  'DISABLE': 'Inactive'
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

export const tiktokStatus: TypedDictionary<TikTokType> = {
  'campaigns_dimensions': {
    'CAMPAIGN_STATUS_DELETE': 'Deleted',
    'CAMPAIGN_STATUS_ADVERTISER_AUDIT_DENY': 'Advertiser review failed',
    'CAMPAIGN_STATUS_ADVERTISER_AUDIT': 'Advertiser review in progress',
    'CAMPAIGN_STATUS_BUDGET_EXCEED': 'Over budget',
    'CAMPAIGN_STATUS_DISABLE': 'Suspended',
    'CAMPAIGN_STATUS_ENABLE': 'Advertising in delivery',
  },
  'adsgroups_dimensions': {
    'ADGROUP_STATUS_DELETE': 'Deleted',
    'ADGROUP_STATUS_CAMPAIGN_DELETE': 'Campaign deleted',
    'ADGROUP_STATUS_ADVERTISER_AUDIT_DENY': 'Advertiser review failed',
    'ADGROUP_STATUS_ADVERTISER_AUDIT': 'Advertiser review in progress',
    'ADGROUP_STATUS_CAMPAIGN_EXCEED': 'Campaign over budget',
    'ADGROUP_STATUS_BUDGET_EXCEED': 'Ad group over budget',
    'ADGROUP_STATUS_BALANCE_EXCEED': 'Insufficient account balance',
    'ADGROUP_STATUS_AUDIT_DENY': 'Ad group review failed',
    'ADGROUP_STATUS_REAUDIT': 'Review of modifications in progress',
    'ADGROUP_STATUS_AUDIT': 'New review created',
    'ADGROUP_STATUS_CREATE': 'New ad group created',
    'ADGROUP_STATUS_NOT_START': 'The scheduled delivery time has not started',
    'ADGROUP_STATUS_TIME_DONE': 'Completed',
    'ADGROUP_STATUS_CAMPAIGN_DISABLE': 'Campaign suspended',
    'ADGROUP_STATUS_DISABLE': 'Suspended',
    'ADGROUP_STATUS_DELIVERY_OK': 'Advertising in delivery',
    'ADGROUP_STATUS_SHADOW_ADGROUP_REAUDIT': 'Ad group in re-review progress',
  },
  'ads_dimensions': {
    'AD_STATUS_CAMPAIGN_DELETE': 'Campaign deleted',
    'AD_STATUS_ADGROUP_DELETE': 'Ad group deleted',
    'AD_STATUS_DELETE': 'Deleted',
    'AD_STATUS_ADVERTISER_AUDIT_DENY': 'Account review failed',
    'AD_STATUS_ADVERTISER_AUDIT': 'Account review summary released',
    'AD_STATUS_BALANCE_EXCEED': 'Insufficient account balance',
    'AD_STATUS_CAMPAIGN_EXCEED': 'Campaign over budget',
    'AD_STATUS_BUDGET_EXCEED': 'Ad group over budget',
    'AD_STATUS_AUDIT': 'Under review',
    'AD_STATUS_REAUDIT': 'Modifications under review',
    'AD_STATUS_AUDIT_DENY': 'Review failed',
    'AD_STATUS_ADGROUP_AUDIT_DENY': 'Ad group review failed',
    'AD_STATUS_NOT_START': 'The scheduled delivery time has not started',
    'AD_STATUS_DONE': 'Completed',
    'AD_STATUS_CAMPAIGN_DISABLE': 'Campaign suspended',
    'AD_STATUS_ADGROUP_DISABLE': 'Ad group suspended',
    'AD_STATUS_DISABLE': 'Ad suspended',
    'AD_STATUS_DELIVERY_OK': 'Advertising in delivery',
  }
};
