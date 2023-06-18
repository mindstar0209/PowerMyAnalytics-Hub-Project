import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SnapchatType} from './snapchat.connector';

export interface SnapchatAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// V3 new app (only 1 redirectUri per app - production)
// https://business.snapchat.com/52f1a973-d77a-4184-9d4d-239b8e54b1cf/settings/business-details?ref_aid=3bf73755-f832-4bcb-b1db-30eb20bd1270
export const snapchatAuthenticationConfig: SnapchatAuthenticationConfig = {
  clientId: 'e014a2b6-173a-4a14-9041-ec1095f8a3f0',
  clientSecret: 'fadda1ddd223a381c451',
  tokenHost: 'https://accounts.snapchat.com/login/oauth2/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  authScope: 'snapchat-marketing-api',
  apiUrl: 'https://adsapi.snapchat.com/v1/',
};

export const snapchatAccountReportTypes: SnapchatType[] = ['campaigns', 'adsquads', 'ads', 'creatives'];
export const snapchatAttributionReportTypes: SnapchatType[] = [
  'stats',
  'stats_country',
  'stats_region',
  'stats_gender_age_bucket',
];

export const snapchatCoreMetrics = [
  'impressions',
  'swipes',
  'view_time_millis',
  'screen_time_millis',
  'quartile_1',
  'quartile_2',
  'quartile_3',
  'view_completion',
  'spend',
  'video_views',
  'attachment_quartile_1',
  'attachment_quartile_2',
  'attachment_quartile_3',
  'attachment_view_completion',
  'attachment_total_view_time_millis',
  'attachment_video_views',
  'story_opens',
  'story_completes',
  'shares',
  'saves',
  'total_installs',
];
export const snapchatAdditionalMetrics = [
  'earned_reach',
  'total_reach',
  'frequency',
  'attachment_uniques',
  'attachment_frequency',
  'uniques',
  'android_installs',
  'ios_installs',
  'position_impressions',
  'paid_impressions',
  'earned_impressions',
  'total_impressions',
  'native_leads',
  'video_views_15s',
  'video_views_time_based',
  'play_time_millis',
]; // additional metrics can't fetch in breakdowns
export const snapchatConversionMetrics = [
  'conversion_purchases',
  'conversion_purchases_value',
  'conversion_save',
  'conversion_start_checkout',
  'conversion_add_cart',
  'conversion_view_content',
  'conversion_add_billing',
  'conversion_sign_ups',
  'conversion_searches',
  'conversion_level_completes',
  'conversion_app_opens',
  'conversion_page_views',
  'conversion_subscribe',
  'conversion_ad_click',
  'conversion_ad_view',
  'conversion_complete_tutorial',
  'conversion_invite',
  'conversion_login',
  'conversion_share',
  'conversion_reserve',
  'conversion_achievement_unlocked',
  'conversion_add_to_wishlist',
  'conversion_spend_credits',
  'conversion_rate',
  'conversion_start_trial',
  'conversion_list_view',
  'custom_event_1',
  'custom_event_2',
  'custom_event_3',
  'custom_event_4',
  'custom_event_5',
  'conversion_total_installs_sk_ad_network',
  'conversion_total_installs_sk_ad_network_view',
  'conversion_total_installs_sk_ad_network_total',
];
export const snapchatBreakdownMetrics = [
  'impressions',
  'swipes',
  'android_installs',
  'ios_installs',
  'paid_impressions',
  'screen_time_millis',
  'quartile_1',
  'quartile_2',
  'quartile_3',
  'view_completion',
  'spend',
  'video_views',
  'attachment_quartile_1',
  'attachment_quartile_2',
  'attachment_quartile_3',
  'attachment_view_completion',
  'attachment_total_view_time_millis',
  'attachment_video_views',
  'story_opens',
  'story_completes',
  'shares',
  'saves',
  'total_installs',
];
export const snapchatBreakdownDimensions: TypedDictionary<SnapchatType, string> = {
  stats_country: 'country',
  stats_region: 'region',
  stats_gender_age_bucket: 'gender,age',
};

export const breakdownLevel: Dictionary = {
  campaign: ['campaign_id', 'campaign_daily_budget', 'campaign_name', 'campaign_status'],
  adsquad: [
    'campaign_id',
    'campaign_daily_budget',
    'campaign_name',
    'campaign_status',
    'ad_squad_id',
    'ad_squad_name',
    'ad_squad_status',
  ],
  ad: [
    'campaign_id',
    'campaign_daily_budget',
    'campaign_name',
    'campaign_status',
    'ad_squad_id',
    'ad_squad_name',
    'ad_squad_status',
    'ad_id',
    'ad_name',
  ],
};

export const attributionWindows: Dictionary = {
  '': '28 Day Swipe + 1 Day View (Default)',
  '1_DAY,None': '1 Day Swipe',
  '7_DAY,None': '7 Day Swipe',
  '28_DAY,None': '28 Day Swipe',
  '1_DAY,1_DAY': '1 Day Swipe + 1 Day View',
  '7_DAY,1_DAY': '7 Day Swipe + 1 Day View',
  '7_DAY,7_DAY': '7 Day Swipe + 7 Day View',
  '28_DAY,7_DAY': '28 Day Swipe + 7 Day View',
  '28_DAY,28_DAY': '28 Day Swipe + 28 Day View',
};

export const conversionTypeOptions: Dictionary<string> = {
  '': 'Conversion Time (Default)',
  impression: 'Exposure Time',
};
