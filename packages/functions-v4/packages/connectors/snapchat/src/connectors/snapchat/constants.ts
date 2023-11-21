import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export interface SnapchatReportDataConfig extends ReportDataConfig {
  ad_account: string;
  attribution_windows?: string;
  conversion_type?: string;
}

export interface SnapchatDimensionsReportDataConfig extends ReportDataConfig {
  ad_account: string;
}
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

// additional metrics can't fetch in breakdowns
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
];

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

export const statsReportFields = snapchatCoreMetrics
  .concat(snapchatConversionMetrics)
  .concat(snapchatAdditionalMetrics);

export const campaignStatsReportFields = snapchatBreakdownMetrics.concat(snapchatConversionMetrics);

export const MAX_API_CALLS_PER_SEC = 100;
