import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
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
  apiUrl: 'https://api.pinterest.com/'
};

// Pinterest Ads
export const pinterestAdsKeys: TypedDictionary<PinterestAdsType, string> = {
  campaigns: 'campaign_id',
  ad_groups: 'ad_group_id',
  ads: 'ad_id'
};
export const pinterestAdsDateFields: TypedDictionary<PinterestAdsType, string[]> = {
  campaigns: ['created_time', 'start_time', 'end_time', 'updated_time'],
  ad_groups: ['created_time', 'start_time', 'end_time', 'updated_time'],
  ads: ['created_time', 'updated_time']
};
export const pinterestAdsMicroCurrencyFields: TypedDictionary<PinterestAdsType, string[]> = {
  campaigns: ['daily_spend_cap', 'lifetime_spend_cap'],
  ad_groups: ['bid_in_micro_currency', 'budget_in_micro_currency'],
  ads: []
};
export const pinterestAdsToDeleteFields: TypedDictionary<PinterestAdsType, string[]> = {
  campaigns: ['id', 'tracking_urls'],
  ad_groups: ['id', 'optimization_goal_metadata', 'targeting_spec', 'tracking_urls', 'dca_assets'],
  ads: ['id', 'tracking_urls', 'rejected_reasons', 'rejection_labels']
};