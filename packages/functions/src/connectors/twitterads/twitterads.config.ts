import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {TypedDictionary} from "../../../../shared/interfaces/dictionary.interface";
import {TwitterAdsType} from "./twitterads.connector";

export interface TwitterAdsAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  reqPath: string;
}

// https://developer.twitter.com/en/apps/15885211
export const twitteradsAuthenticationConfig: TwitterAdsAuthenticationConfig = {
  clientId: '2zB1TzZ1ZIXhq2r7egSglM9nZ',
  clientSecret: 'yK7EHt3e6A24c6i8uoVl4ek97Ks0G31JjNgUJN70gKTPY4KkKI',
  tokenHost: 'https://api.twitter.com/oauth/',
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  apiUrl: 'https://twitter.com/',
  reqPath: 'request_token'
};

export const TwitterAdsReportType: TypedDictionary<TwitterAdsType, string> = {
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
  analytics_regions: 'REGIONS'
};

export const TwitterAdsMicroCurrencyFields: TypedDictionary<TwitterAdsType, string[]> = {
  line_items: ['bid_amount_local_micro', 'target_cpa_local_micro', 'daily_budget_amount_local_micro', 'total_budget_amount_local_micro'],
  funding_instruments: ['credit_limit_local_micro', 'funded_amount_local_micro', 'credit_remaining_local_micro'],
};