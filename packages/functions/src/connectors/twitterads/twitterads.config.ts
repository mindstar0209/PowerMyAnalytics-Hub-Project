import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {TwitterAdsType} from './twitterads.connector';

export interface TwitterAdsAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  reqPath: string;
}

// https://developer.twitter.com/en/portal/apps/15886780/settings
export const twitteradsAuthenticationConfig: TwitterAdsAuthenticationConfig = {
  clientId: '2zB1TzZ1ZIXhq2r7egSglM9nZ',
  clientSecret: 'yK7EHt3e6A24c6i8uoVl4ek97Ks0G31JjNgUJN70gKTPY4KkKI',
  tokenHost: 'https://api.twitter.com/oauth/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  apiUrl: 'https://twitter.com/',
  reqPath: 'request_token',
};

export const TwitterAdsReportType: TypedDictionary<TwitterAdsType, string> = {
  analytics_campaigns: 'campaign',
  analytics: 'line_item',
  analytics_platforms: 'line_item',
  analytics_age: 'line_item',
  analytics_gender: 'line_item',
  analytics_languages: 'line_item',
  analytics_locations: 'line_item',
  analytics_regions: 'line_item',
  analytics_promoted_tweet: 'promoted_tweet',
  analytics_creative: 'media_creative',
  analytics_funding: 'funding_instrument',
};

export const TwitterAdsReportBreakdown: TypedDictionary<TwitterAdsType, string> = {
  analytics_platforms: 'PLATFORMS',
  analytics_age: 'AGE',
  analytics_gender: 'GENDER',
  analytics_languages: 'LANGUAGES',
  analytics_locations: 'LOCATIONS',
  analytics_regions: 'REGIONS',
};

export const TwitterAdsMicroCurrencyFields: TypedDictionary<TwitterAdsType, string[]> = {
  campaigns: ['daily_budget_amount_local_micro', 'total_budget_amount_local_micro'],
  line_items: [
    'bid_amount_local_micro',
    'target_cpa_local_micro',
    'daily_budget_amount_local_micro',
    'total_budget_amount_local_micro',
  ],
  funding_instruments: ['credit_limit_local_micro', 'funded_amount_local_micro', 'credit_remaining_local_micro'],
};

export const TwitterAdsMetricGroups: Dictionary<string[]> = {
  ENGAGEMENT: [
    'engagements',
    'impressions',
    'retweets',
    'replies',
    'likes',
    'follows',
    'card_engagements',
    'clicks',
    'app_clicks',
    'url_clicks',
    'qualified_impressions',
  ],
  BILLING: ['billed_engagements', 'billed_charge_local_micro'],
  VIDEO: [
    'video_total_views',
    'video_views_25',
    'video_views_50',
    'video_views_75',
    'video_views_100',
    'video_cta_clicks',
    'video_content_starts',
    'video_3s100pct_views',
    'video_6s_views',
    'video_15s_views',
  ],
  MEDIA: ['media_views', 'media_engagements'],
  WEB_CONVERSION: [
    'conversion_purchases',
    'conversion_sign_ups',
    'conversion_site_visits',
    'conversion_downloads',
    'conversion_custom',
  ],
  MOBILE_CONVERSION: [
    'mobile_conversion_spent_credits',
    'mobile_conversion_installs',
    'mobile_conversion_content_views',
    'mobile_conversion_add_to_wishlists',
    'mobile_conversion_checkouts_initiated',
    'mobile_conversion_reservations',
    'mobile_conversion_tutorials_completed',
    'mobile_conversion_achievements_unlocked',
    'mobile_conversion_searches',
    'mobile_conversion_add_to_carts',
    'mobile_conversion_payment_info_additions',
    'mobile_conversion_re_engages',
    'mobile_conversion_shares',
    'mobile_conversion_rates',
    'mobile_conversion_logins',
    'mobile_conversion_updates',
    'mobile_conversion_levels_achieved',
    'mobile_conversion_invites',
    'mobile_conversion_key_page_views',
    'mobile_conversion_downloads',
    'mobile_conversion_purchases',
    'mobile_conversion_sign_ups',
    'mobile_conversion_site_visits',
  ],
};

export const TwitterAdsFormulaFields: string[] = ['engagements', 'follows', 'clicks', 'app_clicks', 'url_clicks'];
