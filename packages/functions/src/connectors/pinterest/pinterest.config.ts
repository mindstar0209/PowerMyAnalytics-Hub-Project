import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {PinterestAdsType} from './pinterest_ads.connector';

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
  // tokenPath: 'v5/oauth/token', TODO V5 token endpoint
  authorizationHost: 'https://www.pinterest.com/',
  authorizationPath: 'oauth',
  authScope: 'read_boards,read_pins,read_user_followers,read_users,read_advertisers,read_campaigns,read_pin_promotions',
  // authScope: 'boards:read,pins:read,user_accounts:read,ads:read', TODO V5 scopes
  apiUrl: 'https://api.pinterest.com/',
};

// Pinterest Ads
export const pinterestAdsAttributionWindows: string[] = ['1', '7', '30', '60'];

export const pinterestAdsConversionTimeOptions: Dictionary<string> = {
  '': 'Date of ad event (impression, click, engagement)',
  TIME_OF_CONVERSION: 'Date of conversion event',
};

export const pinterestAdsKeys: TypedDictionary<PinterestAdsType, string> = {
  campaigns: 'campaign_id',
  ad_groups: 'ad_group_id',
  ads: 'ad_id',
};
export const pinterestAdsDateFields: TypedDictionary<PinterestAdsType, string[]> = {
  campaigns: ['created_time', 'start_time', 'end_time', 'updated_time'],
  ad_groups: ['created_time', 'start_time', 'end_time', 'updated_time'],
  ads: ['created_time', 'updated_time'],
};
export const pinterestAdsMicroCurrencyFields: TypedDictionary<PinterestAdsType, string[]> = {
  campaigns: ['daily_spend_cap', 'lifetime_spend_cap'],
  ad_groups: ['bid_in_micro_currency', 'budget_in_micro_currency'],
  ads: [],
};
export const pinterestAdsToDeleteFields: TypedDictionary<PinterestAdsType, string[]> = {
  campaigns: ['id', 'tracking_urls'],
  ad_groups: ['id', 'optimization_goal_metadata', 'targeting_spec', 'tracking_urls', 'dca_assets'],
  ads: ['id', 'tracking_urls', 'rejected_reasons', 'rejection_labels'],
};

export const pinterestAdsAnalyticsLevel: TypedDictionary<PinterestAdsType> = {
  analytics_advertiser: 'ADVERTISER',
  analytics_campaigns: 'CAMPAIGN',
  analytics_adgroups: 'AD_GROUP',
  analytics: 'PIN_PROMOTION',
};

export const pinterestAdsAnalyticsKeys: Dictionary = {
  campaign_id: 'CAMPAIGN_ID',
  ad_group_id: 'AD_GROUP_ID',
  ad_id: 'PIN_PROMOTION_ID',
  pin_id: 'PIN_ID',
};

export const pinterestAdsAnalyticsActions = [
  'APP_INSTALL',
  'WEB_CHECKOUT',
  'INAPP_CHECKOUT',
  'OFFLINE_CHECKOUT',
  'WEB_ADD_TO_CART',
  'INAPP_ADD_TO_CART',
  'WEB_PAGE_VISIT',
  'WEB_SIGNUP',
  'INAPP_SIGNUP',
  'OFFLINE_SIGNUP',
  'WEB_WATCH_VIDEO',
  'WEB_LEAD',
  'OFFLINE_LEAD',
  'WEB_SEARCH',
  'INAPP_SEARCH',
  'WEB_VIEW_CATEGORY',
  'WEB_CUSTOM',
  'OFFLINE_CUSTOM',
  'WEB_UNKNOWN',
  'INAPP_UNKNOWN',
  'OFFLINE_UNKNOWN',
  'INAPP_APP_INSTALL',
];
