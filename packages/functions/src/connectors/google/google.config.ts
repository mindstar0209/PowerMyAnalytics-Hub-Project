import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface GoogleAuthenticationConfig extends GrantAuthenticationConfig {
  developerToken: string;
  api: {
    authentication: string;
    myBusiness: string;
    ads: string;
    analytics: {
      main: string;
      uploads: string;
    };
  };
}

// https://console.developers.google.com/apis/credentials/consent/edit?project=offline-transactions&duration=P1D
// https://console.developers.google.com/apis/credentials/oauthclient/606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com?project=offline-transactions
export const googleAuthenticationConfig: GoogleAuthenticationConfig = {
  clientId: '606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com',
  clientSecret: 'BYleRlyFiiEMC2NDzFfLZma5',
  tokenHost: 'https://www.googleapis.com/oauth2/v4/',
  tokenPath: 'token',
  authorizationHost: 'https://accounts.google.com/o/oauth2/v2/',
  authorizationPath: 'auth',
  authScope: 'profile openid email https://www.googleapis.com/auth/adwords https://www.googleapis.com/auth/business.manage https://www.googleapis.com/auth/analytics https://www.googleapis.com/auth/analytics.edit',
  developerToken: 'I7fO8dEslQDvgFbWNLA8gA',
  api: {
    authentication: 'https://www.googleapis.com/',
    myBusiness: 'https://mybusiness.googleapis.com/v4/',
    ads: 'https://googleads.googleapis.com/v6/',
    analytics: {
      main: 'https://www.googleapis.com/analytics/v3/',
      uploads: 'https://www.googleapis.com/upload/analytics/v3/',
    }
  }
};

// Google Ads
export const googleAdsDimensions: Dictionary = {
  'customer_id': 'customer.id',
  'campaign_id': 'campaign.id',
  'ad_group_id': 'ad_group.id',
  'ad_id': 'ad_group_ad.ad.id',
  'date': 'segments.date',
  'cost': 'metrics.cost_micros'
};

export const googleAdsFields: Dictionary = {
  'customer': ['customer.id', 'metrics.all_conversions', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.content_budget_lost_impression_share', 'metrics.content_impression_share', 'metrics.content_rank_lost_impression_share', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.engagements', 'metrics.impressions', 'metrics.interactions', 'metrics.invalid_clicks', 'metrics.search_budget_lost_impression_share', 'metrics.search_exact_match_impression_share', 'metrics.search_impression_share', 'metrics.search_rank_lost_impression_share', 'metrics.video_views', 'metrics.view_through_conversions'],
  'campaign': ['campaign.id', 'metrics.all_conversions', 'metrics.bounce_rate', 'metrics.average_time_on_site', 'metrics.percent_new_visitors', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.content_budget_lost_impression_share', 'metrics.content_impression_share', 'metrics.content_rank_lost_impression_share', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.current_model_attributed_conversions', 'metrics.current_model_attributed_conversions_value', 'metrics.engagements', 'metrics.gmail_forwards', 'metrics.gmail_saves', 'metrics.gmail_secondary_clicks', 'metrics.impressions', 'metrics.interactions', 'metrics.invalid_clicks', 'metrics.phone_calls', 'metrics.phone_impressions', 'metrics.search_budget_lost_absolute_top_impression_share', 'metrics.search_absolute_top_impression_share', 'metrics.search_budget_lost_impression_share', 'metrics.search_budget_lost_top_impression_share', 'metrics.search_click_share', 'metrics.search_exact_match_impression_share', 'metrics.search_impression_share', 'metrics.search_rank_lost_absolute_top_impression_share', 'metrics.search_rank_lost_impression_share', 'metrics.search_rank_lost_top_impression_share', 'metrics.search_top_impression_share', 'metrics.video_quartile_p100_rate', 'metrics.video_quartile_p25_rate', 'metrics.video_quartile_p50_rate', 'metrics.video_quartile_p75_rate,metrics.video_views', 'metrics.view_through_conversions'],
  'ad_group': ['campaign.id', 'ad_group.id', 'metrics.all_conversions', 'metrics.bounce_rate', 'metrics.average_time_on_site', 'metrics.percent_new_visitors', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.content_impression_share', 'metrics.content_rank_lost_impression_share', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.current_model_attributed_conversions', 'metrics.current_model_attributed_conversions_value', 'metrics.engagements', 'metrics.gmail_forwards', 'metrics.gmail_saves', 'metrics.gmail_secondary_clicks', 'metrics.impressions', 'metrics.interactions', 'metrics.phone_calls', 'metrics.phone_impressions', 'metrics.search_budget_lost_absolute_top_impression_share', 'metrics.search_budget_lost_top_impression_share', 'metrics.search_exact_match_impression_share', 'metrics.search_impression_share', 'metrics.search_rank_lost_absolute_top_impression_share', 'metrics.search_rank_lost_impression_share', 'metrics.search_rank_lost_top_impression_share', 'metrics.search_top_impression_share', 'metrics.video_quartile_p100_rate', 'metrics.video_quartile_p25_rate', 'metrics.video_quartile_p50_rate', 'metrics.video_quartile_p75_rate,metrics.video_views', 'metrics.view_through_conversions'],
  'ad_group_ad': ['campaign.id', 'ad_group.id', 'ad_group_ad.ad.id', 'metrics.bounce_rate', 'metrics.average_time_on_site', 'metrics.percent_new_visitors', 'metrics.all_conversions', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.current_model_attributed_conversions', 'metrics.current_model_attributed_conversions_value', 'metrics.engagements', 'metrics.gmail_forwards', 'metrics.gmail_saves', 'metrics.gmail_secondary_clicks', 'metrics.impressions', 'metrics.interactions', 'metrics.video_quartile_p100_rate', 'metrics.video_quartile_p25_rate', 'metrics.video_quartile_p50_rate', 'metrics.video_quartile_p75_rate,metrics.video_views', 'metrics.view_through_conversions']
};

export const googleAdsSqlQueries: Dictionary = {
  customers: 'SELECT customer_client.client_customer, customer_client.level, customer_client.manager, customer_client.descriptive_name, customer_client.currency_code, customer_client.time_zone, customer_client.id FROM customer_client WHERE customer_client.level <= 1',
  campaigns_dimensions: 'SELECT campaign.advertising_channel_sub_type, campaign.target_roas.target_roas, campaign.target_cpa.target_cpa_micros, campaign.name, campaign.id, campaign_budget.amount_micros, campaign.status, campaign.optimization_score, campaign.advertising_channel_type, campaign.bidding_strategy_type, campaign.serving_status FROM campaign',
  ad_groups_dimensions: 'SELECT campaign.id, ad_group.ad_rotation_mode, ad_group.name, campaign.name, ad_group.id, ad_group.status, campaign.status, ad_group.type FROM ad_group',
  ads_dimensions: 'SELECT ad_group.id, campaign.id, ad_group_ad.ad.video_ad.in_stream.action_headline, ad_group_ad.ad.responsive_display_ad.descriptions, ad_group_ad.ad.responsive_display_ad.headlines, ad_group_ad.ad.display_url, ad_group_ad.ad.final_urls, ad_group_ad.ad.expanded_text_ad.path1, ad_group_ad.ad.expanded_text_ad.headline_part3, ad_group_ad.ad.expanded_text_ad.headline_part2, ad_group_ad.ad.expanded_text_ad.headline_part1, ad_group_ad.ad.expanded_text_ad.description2, ad_group_ad.ad.expanded_text_ad.description, ad_group_ad.ad.expanded_text_ad.headline_part2, ad_group_ad.ad.video_ad.discovery.description1, ad_group_ad.ad.video_ad.discovery.description2, ad_group_ad.ad.video_ad.discovery.headline, ad_group_ad.ad.responsive_search_ad.descriptions, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.path1, ad_group_ad.ad.responsive_search_ad.path2, ad_group_ad.ad.image_ad.image_url, ad_group_ad.ad.image_ad.mime_type, ad_group_ad.ad.image_ad.name, ad_group_ad.ad.image_ad.preview_image_url , ad_group_ad.ad.call_only_ad.headline1, ad_group_ad.ad.call_only_ad.headline2, ad_group_ad.ad.call_only_ad.phone_number, ad_group_ad.ad.call_only_ad.phone_number_verification_url, ad_group_ad.ad.call_only_ad.business_name, ad_group_ad.ad.call_only_ad.description1, ad_group_ad.ad.call_only_ad.description2, ad_group_ad.ad.call_only_ad.country_code, ad_group_ad.ad.responsive_display_ad.business_name, ad_group_ad.ad.responsive_display_ad.headlines, ad_group_ad.ad.responsive_display_ad.descriptions, ad_group_ad.ad.expanded_dynamic_search_ad.description, ad_group_ad.ad.expanded_dynamic_search_ad.description2, ad_group_ad.ad_group, ad_group_ad.ad.text_ad.description2, ad_group_ad.ad.text_ad.headline, ad_group_ad.ad.text_ad.description1, ad_group_ad.ad_strength, ad_group_ad.policy_summary.approval_status, ad_group_ad.ad.name, ad_group_ad.ad.id, ad_group_ad.ad.type, ad_group_ad.status FROM ad_group_ad',
  keywords: 'SELECT segments.date, ad_group.id, campaign.id, ad_group_criterion.keyword.text, ad_group_criterion.system_serving_status, ad_group_criterion.keyword.match_type, ad_group_criterion.approval_status, ad_group_criterion.final_urls,metrics.historical_quality_score, metrics.gmail_secondary_clicks, metrics.all_conversions_value ,metrics.conversions_value, metrics.current_model_attributed_conversions, metrics.cross_device_conversions, metrics.conversions, metrics.clicks, metrics.search_click_share, metrics.search_exact_match_impression_share, metrics.search_budget_lost_top_impression_share, metrics.impressions, metrics.cost_micros, metrics.interactions, metrics.gmail_saves, metrics.gmail_forwards, metrics.engagements, metrics.current_model_attributed_conversions_value, metrics.search_absolute_top_impression_share, metrics.search_budget_lost_absolute_top_impression_share, metrics.all_conversions, metrics.view_through_conversions, metrics.video_views, metrics.video_quartile_p75_rate, metrics.video_quartile_p25_rate, metrics.video_quartile_p50_rate, metrics.video_quartile_p100_rate, metrics.search_top_impression_share, metrics.search_rank_lost_top_impression_share, metrics.search_rank_lost_impression_share, metrics.search_rank_lost_absolute_top_impression_share, metrics.search_impression_share FROM keyword_view WHERE segments.date',
  search: 'SELECT segments.date, ad_group.id, campaign.id, metrics.view_through_conversions, metrics.video_quartile_p50_rate, metrics.video_quartile_p75_rate, metrics.impressions, metrics.engagements, metrics.conversions, metrics.conversions_value, metrics.cost_micros, metrics.cross_device_conversions, metrics.interactions, metrics.video_quartile_p100_rate, metrics.video_quartile_p25_rate, search_term_view.ad_group, search_term_view.status, search_term_view.search_term, metrics.video_views, metrics.clicks, segments.keyword.info.text, metrics.all_conversions, segments.keyword.info.match_type FROM search_term_view WHERE segments.date'
};