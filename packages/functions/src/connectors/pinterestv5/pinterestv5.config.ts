import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {PinterestV5AnalyticsType} from './pinterestv5_analytics.connector';

export interface PinterestV5AuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://developers.pinterest.com/manage/1451068/
// no localhost
export const pinterestV5AuthenticationConfig: PinterestV5AuthenticationConfig = {
  clientId: '1451068',
  clientSecret: 'ae45ce980a7b18bb892a315798aa4658df27c26b',
  tokenHost: 'https://api.pinterest.com/',
  tokenPath: 'v5/oauth/token',
  authorizationHost: 'https://www.pinterest.com/',
  authorizationPath: 'oauth',
  authScope: 'boards:read,pins:read,user_accounts:read,ads:read',
  apiUrl: 'https://api.pinterest.com/v5/',
};

// Pinterest Analytics
export const pinterestV5AnalyticsBreakdowns: string[] = ['APP_TYPE', 'OWNED_CONTENT', 'PIN_FORMAT'];
export const pinterestV5AnalyticsMetrics: TypedDictionary<PinterestV5AnalyticsType, string[]> = {
  analytics: ['ENGAGEMENT', 'IMPRESSION', 'OUTBOUND_CLICK', 'PIN_CLICK', 'SAVE'],
  analytics_top_pins: ['ENGAGEMENT', 'IMPRESSION', 'OUTBOUND_CLICK', 'PIN_CLICK', 'SAVE'],
  analytics_top_video_pins: [
    'IMPRESSION',
    'OUTBOUND_CLICK',
    'SAVE',
    'VIDEO_MRC_VIEW',
    'VIDEO_AVG_WATCH_TIME',
    'VIDEO_V50_WATCH_TIME',
    'QUARTILE_95_PERCENT_VIEW',
    'VIDEO_10S_VIEW',
    'VIDEO_START',
  ],
};

export const pinterestV5AnalyticsClaimedContent: Dictionary<string> = {
  // from_claimed_content
  '': 'All (Default)', // BOTH
  CLAIMED: 'Your Pins',
  OTHER: 'Other Pins',
};

export const pinterestV5AnalyticsPinFormat: Dictionary<string> = {
  // pin_format
  '': 'All Pins (Default)', // ALL
  REGULAR: 'Standard Pins',
  PRODUCT: 'Product Pins',
  VIDEO: 'Video Pins',
};

export const pinterestV5AnalyticsDevice: Dictionary<string> = {
  // app_types
  '': 'All (Default)', // ALL
  MOBILE: 'Mobile',
  TABLET: 'Tablet',
  WEB: 'Desktop',
};

export const pinterestV5AnalyticsPinsSortBy: Dictionary<string> = {
  // pins_sort_by
  '': 'Engagements (Default)', // ENGAGEMENT
  IMPRESSION: 'Impressions',
  OUTBOUND_CLICK: 'Outbound Clicks',
  PIN_CLICK: 'Pin Clicks',
  SAVE: 'Saves',
};

export const pinterestV5AnalyticsVideoPinsSortBy: Dictionary<string> = {
  // video_pins_sort_by
  '': 'Video Start (Default)', // VIDEO_START
  IMPRESSION: 'Impressions',
  OUTBOUND_CLICK: 'Outbound Clicks',
  SAVE: 'Saves',
  QUARTILE_95_PERCENT_VIEW: 'Quartile 95% Views',
  VIDEO_10S_VIEW: 'Video 10sec Views',
  VIDEO_AVG_WATCH_TIME: 'Video AVG Watch Time',
  VIDEO_MRC_VIEW: 'Video MRC Views',
  VIDEO_START: 'Video Start',
  VIDEO_V50_WATCH_TIME: 'Video V50 Watch Time',
};

export const pinterestV5AnalyticDefaultSortBy: TypedDictionary<PinterestV5AnalyticsType, string> = {
  analytics_top_pins: 'ENGAGEMENT',
  analytics_top_video_pins: 'VIDEO_START',
};
