import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type TikTokType =
  | 'ads'
  | 'ads_age_gender'
  | 'ads_country_code'
  | 'ads_platform'
  | 'ads_placement'
  | 'campaigns_dimensions'
  | 'adsgroups_dimensions'
  | 'ads_dimensions'
  | 'balance';

export interface TikTokReportDataConfig extends ReportDataConfig {
  type: TikTokType;
  account_id: string;
}

export const tiktokDimensions: Dictionary<string[]> = {
  ads: ['ad_id', 'adgroup_id', 'campaign_id'], // This order (ad,adgroup,campaign) is critical for obtaining the desirable request level.
  ads_age_gender: ['gender', 'age'],
  ads_country_code: ['country_code'],
  ads_platform: ['platform'],
  ads_placement: ['placement'],
};

export const tiktokLevels: Dictionary<string> = {
  advertiser_id: 'AUCTION_ADVERTISER',
  campaign_id: 'AUCTION_CAMPAIGN',
  adgroup_id: 'AUCTION_ADGROUP',
  ad_id: 'AUCTION_AD',
};

export interface TikTokParams {
  advertiser_id: string;
  report_type: string;
  data_level: string;
  start_date: string;
  end_date: string;
  metrics: string;
  dimensions: string;
  page_size: 1000;
  page: number;
}

export interface TikTokDimensionParams {
  advertiser_id: string;
  page_size: number;
  page: number;
  filtering?: string;
}

export const tiktokAudience: Dictionary = {
  age: {
    AGE_13_17: '13-17 years old',
    AGE_18_24: '18-24 years old',
    AGE_25_34: '25-34 years old',
    AGE_35_44: '35-44 years old',
    AGE_45_54: '45-54 years old',
    AGE_55_100: '55+',
  },
  placement_id: {
    PLACEMENT_TOPBUZZ: 'TopBuzz',
    PLACEMENT_VIGO: 'Vigo',
    PLACEMENT_TIKTOK: 'TikTok',
    PLACEMENT_HELO: 'Helo',
    PLACEMENT_PANGLE: 'Pangle',
  },
  platform: {
    ANDROID: 'Android',
    IOS: 'iOS',
    PC: 'PC',
  },
};

export const tiktokAudienceMetrics: string[] = [
  'clicks',
  'impressions',
  'spend',
  'conversion',
  'real_time_conversion',
  'result',
  'real_time_result',
];

export const tiktokAdsMetrics: string[] = [
  'sales_lead',
  'total_sales_lead',
  'total_sales_lead_value',
  'follows',
  'profile_visits',
  'shares',
  'comments',
  'likes',
  'clicks',
  'conversion',
  'real_time_conversion',
  'impressions',
  'spend',
  'reach',
  'video_play_actions',
  'video_watched_2s',
  'video_watched_6s',
  'video_views_p25',
  'video_views_p50',
  'video_views_p75',
  'video_views_p100',
  'complete_payment',
  'total_complete_payment_rate',
  'result',
  'real_time_result',
  'ratings',
  'total_ratings',
  'total_ratings_value',
  'subscribe',
  'total_subscribe',
  'total_subscribe_value',
  'login',
  'total_login',
  'sales_lead',
  'launch_app',
  'total_launch_app',
  'add_to_wishlist',
  'total_add_to_wishlist',
  'total_add_to_wishlist_value',
  'view_content',
  'total_view_content',
  'total_view_content_value',
  'checkout',
  'total_checkout',
  'total_checkout_value',
  'registration',
  'total_registration',
  'purchase',
  'total_purchase',
  'total_purchase_value',
  'average_video_play',
  'app_install',
  'real_time_app_install',
  'skan_result',
  'skan_conversion',
  'skan_app_install',
  'skan_registration',
  'skan_total_registration',
  'skan_purchase',
  'skan_total_purchase',
  'skan_total_purchase_value',
  'skan_add_to_cart',
  'skan_total_add_to_cart',
  'skan_total_add_to_cart_value',
  'skan_checkout',
  'skan_total_checkout',
  'skan_total_checkout_value',
  'skan_view_content',
  'skan_total_view_content',
  'skan_total_view_content_value',
  'skan_add_payment_info',
  'skan_total_add_payment_info',
  'skan_add_to_wishlist',
  'skan_total_add_to_wishlist',
  'skan_total_add_to_wishlist_value',
  'skan_launch_app',
  'skan_total_launch_app',
  'skan_complete_tutorial',
  'skan_total_complete_tutorial',
  'skan_total_complete_tutorial_value',
  'skan_create_group',
  'skan_total_create_group',
  'skan_total_create_group_value',
  'skan_join_group',
  'skan_total_join_group',
  'skan_total_join_group_value',
  'skan_create_gamerole',
  'skan_total_create_gamerole',
  'skan_total_create_gamerole_value',
  'skan_spend_credits',
  'skan_total_spend_credits',
  'skan_total_spend_credits_value',
  'skan_achieve_level',
  'skan_total_achieve_level',
  'skan_total_achieve_level_value',
  'skan_unlock_achievement',
  'skan_total_unlock_achievement',
  'skan_total_unlock_achievement_value',
  'skan_sales_lead',
  'skan_total_sales_lead',
  'skan_total_sales_lead_value',
  'skan_in_app_ad_click',
  'skan_total_in_app_ad_click',
  'skan_total_in_app_ad_click_value',
  'skan_in_app_ad_impr',
  'skan_total_in_app_ad_impr',
  'skan_total_in_app_ad_impr_value',
  'skan_loan_apply',
  'skan_total_loan_apply',
  'skan_loan_credit',
  'skan_total_loan_credit',
  'skan_loan_disbursement',
  'skan_total_loan_disbursement',
  'skan_login',
  'skan_total_login',
  'skan_ratings',
  'skan_total_ratings',
  'skan_total_ratings_value',
  'skan_search',
  'skan_total_search',
  'skan_start_trial',
  'skan_total_start_trial',
  'skan_subscribe',
  'skan_total_subscribe',
  'skan_total_subscribe_value',
  'web_event_add_to_cart',
  'total_web_event_add_to_cart_value',
  'user_registration',
  'total_user_registration_value',
  'form',
  'total_form_value',
  'product_details_page_browse',
  'total_product_details_page_browse_value',
];

export function arrayToString(arr: string[]): string {
  return `[${arr.map(f => `"${f}"`).join(',')}]`;
}
