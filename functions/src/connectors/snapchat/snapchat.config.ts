import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface SnapchatAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// new app when going live with V3 (can't edit redirectUri)
// only one redirectUri (no localhost, no dev)
// https://business.snapchat.com/52f1a973-d77a-4184-9d4d-239b8e54b1cf/settings/business-details?ref_aid=3bf73755-f832-4bcb-b1db-30eb20bd1270
export const snapchatAuthenticationConfig: SnapchatAuthenticationConfig = {
  clientId: 'e014a2b6-173a-4a14-9041-ec1095f8a3f0',
  clientSecret: 'fadda1ddd223a381c451',
  tokenHost: 'https://accounts.snapchat.com/login/oauth2/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  authScope: 'snapchat-marketing-api',
  apiUrl: 'https://adsapi.snapchat.com/v1/'
};

export const snapchatCoreMetrics = ['impressions', 'swipes', 'view_time_millis', 'screen_time_millis', 'quartile_1', 'quartile_2', 'quartile_3', 'view_completion', 'spend', 'video_views'];
export const snapchatConversionMetrics = ['conversion_purchases', 'conversion_purchases_value', 'conversion_save', 'conversion_start_checkout', 'conversion_add_cart', 'conversion_view_content', 'conversion_add_billing', 'conversion_sign_ups', 'conversion_searches', 'conversion_level_completes', 'conversion_app_opens', 'conversion_page_views', 'conversion_subscribe', 'conversion_ad_click', 'conversion_ad_view', 'conversion_complete_tutorial', 'conversion_invite', 'conversion_login', 'conversion_share', 'conversion_reserve', 'conversion_achievement_unlocked', 'conversion_add_to_wishlist', 'conversion_spend_credits', 'conversion_rate', 'conversion_start_trial', 'conversion_list_view', 'custom_event_1', 'custom_event_2', 'custom_event_3', 'custom_event_4', 'custom_event_5'];
export const snapchatBreakdownMetrics = ['impressions', 'impression_composition', 'uniques', 'unique_composition', 'spend', 'swipes'];
export const snapchatBreakdownFields: Dictionary<{ dimension: string, pivots: string }> = {
  stats_geo: {dimension: 'GEO', pivots: 'country,region'},
  stats_gender: {dimension: 'DEMO', pivots: 'gender'},
  stats_age_bucket: {dimension: 'DEMO', pivots: 'age_bucket'}
};
