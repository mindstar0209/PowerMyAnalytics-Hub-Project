import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {flatArrayList} from '../../utils/flat-array/flat-array';

export interface GoogleAuthenticationConfig extends GrantAuthenticationConfig {
  developerToken: string;
  api: {
    authentication: string;
    myBusiness: {
      main: string;
      accounts: string;
      locations: string;
    };
    ads: string;
    analytics: {
      main: string;
      uploads: string;
      report: string;
      multiChannelFunnels: string;
    };
    GA4: {
      main: string;
      report: string;
    }
    searchConsole: string;
    youtube: {
      data: string;
      analytics: string;
    }
    bigQuery: {
      main: string;
    }
  };
}

// When adding new scope for a connector - all old clients will stop reporting for this connector -> add it as "other_<connector type>"
export const CONNECTOR_AUTH_SCOPES: Dictionary<string[]> = {
  'basic': ['profile', 'openid', 'email'],
  'google_ads': ['https://www.googleapis.com/auth/adwords'],
  'google_mybusiness': ['https://www.googleapis.com/auth/business.manage'],
  'google_analytics': ['https://www.googleapis.com/auth/analytics', 'https://www.googleapis.com/auth/analytics.edit'],
  'google_analytics4': ['https://www.googleapis.com/auth/analytics', 'https://www.googleapis.com/auth/analytics.edit'],
  'google_ga_importer': ['https://www.googleapis.com/auth/analytics', 'https://www.googleapis.com/auth/analytics.edit'],
  'google_searchconsole': ['https://www.googleapis.com/auth/webmasters.readonly'],
  'google_youtube': ['https://www.googleapis.com/auth/youtube'],
  'other_google_youtube': ['https://www.googleapis.com/auth/youtubepartner', 'https://www.googleapis.com/auth/yt-analytics-monetary.readonly'],
  'google_bigquery': ['https://www.googleapis.com/auth/bigquery', 'https://www.googleapis.com/auth/bigquery.insertdata'],
};

// https://console.developers.google.com/apis/credentials/consent/edit?project=offline-transactions&duration=P1D
// https://console.developers.google.com/apis/credentials/oauthclient/606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com?project=offline-transactions
export const googleAuthenticationConfig: GoogleAuthenticationConfig = {
  clientId: '606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com',
  clientSecret: 'BYleRlyFiiEMC2NDzFfLZma5',
  tokenHost: 'https://www.googleapis.com/oauth2/v4/',
  tokenPath: 'token',
  authorizationHost: 'https://accounts.google.com/o/oauth2/v2/',
  authorizationPath: 'auth',
  authScope: [...new Set(flatArrayList(Object.values(CONNECTOR_AUTH_SCOPES)))].join(' '),
  developerToken: 'I7fO8dEslQDvgFbWNLA8gA',
  api: {
    authentication: 'https://www.googleapis.com/',
    myBusiness: {
      main: 'https://mybusiness.googleapis.com/v4/',
      accounts: 'https://mybusinessaccountmanagement.googleapis.com/v1/',
      locations: 'https://mybusinessbusinessinformation.googleapis.com/v1/'
    },
    ads: 'https://googleads.googleapis.com/v10/',
    analytics: {
      main: 'https://www.googleapis.com/analytics/v3/',
      uploads: 'https://www.googleapis.com/upload/analytics/v3/',
      report: 'https://analyticsreporting.googleapis.com/v4/',
      multiChannelFunnels: 'https://analytics.googleapis.com/analytics/v3/'
    },
    GA4: {
      main: 'https://analyticsadmin.googleapis.com/v1alpha/',
      report: 'https://analyticsdata.googleapis.com/v1beta/properties/'
    },
    searchConsole: 'https://www.googleapis.com/webmasters/v3/',
    youtube: {
      data: 'https://www.googleapis.com/youtube/v3/',
      analytics: 'https://youtubeanalytics.googleapis.com/v2/'
    },
    bigQuery: {
      main: 'https://bigquery.googleapis.com/bigquery/v2/'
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
  'month': 'segments.month',
  'device': 'segments.device',
  'adNetworkType': 'segments.ad_network_type',
  'cost': 'metrics.cost_micros',
  'conversionActionCategory': 'segments.conversion_action_category',
  'conversionActionName': 'segments.conversion_action_name',
  'click_type': 'segments.click_type',
  'product_channel': 'segments.product_channel',
  'product_brand': 'segments.product_brand',
  'product_condition': 'segments.product_condition',
  'product_country': 'segments.product_country',
  'product_item_id': 'segments.product_item_id',
  'product_language': 'segments.product_language',
  'product_merchant_id': 'segments.product_merchant_id',
  'product_store_id': 'segments.product_store_id',
  'product_title': 'segments.product_title',
  'product_type_l1': 'segments.product_type_l1',
  'product_type_l2': 'segments.product_type_l2',
  'product_type_l3': 'segments.product_type_l3',
  'product_type_l4': 'segments.product_type_l4',
  'product_type_l5': 'segments.product_type_l5'
};

export const googleAdsFields: Dictionary = {
  'customer': ['customer.id', 'metrics.all_conversions', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.engagements', 'metrics.impressions', 'metrics.interactions', 'metrics.invalid_clicks', 'metrics.video_views', 'metrics.view_through_conversions', 'metrics.search_budget_lost_impression_share', 'metrics.search_exact_match_impression_share', 'metrics.search_impression_share', 'metrics.search_rank_lost_impression_share'],
  'campaign': ['campaign.id', 'metrics.all_conversions', 'metrics.bounce_rate', 'metrics.average_time_on_site', 'metrics.percent_new_visitors', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.current_model_attributed_conversions', 'metrics.current_model_attributed_conversions_value', 'metrics.engagements', 'metrics.gmail_forwards', 'metrics.gmail_saves', 'metrics.gmail_secondary_clicks', 'metrics.impressions', 'metrics.interactions', 'metrics.invalid_clicks', 'metrics.phone_calls', 'metrics.video_quartile_p100_rate', 'metrics.video_quartile_p25_rate', 'metrics.video_quartile_p50_rate', 'metrics.video_quartile_p75_rate', 'metrics.video_views', 'metrics.view_through_conversions', 'metrics.search_budget_lost_absolute_top_impression_share', 'metrics.search_absolute_top_impression_share', 'metrics.search_budget_lost_impression_share', 'metrics.search_budget_lost_top_impression_share', 'metrics.search_click_share', 'metrics.search_exact_match_impression_share', 'metrics.search_impression_share', 'metrics.search_rank_lost_absolute_top_impression_share', 'metrics.search_rank_lost_impression_share', 'metrics.search_rank_lost_top_impression_share', 'metrics.search_top_impression_share', 'metrics.relative_ctr'],
  'ad_group': ['campaign.id', 'ad_group.id', 'metrics.all_conversions', 'metrics.bounce_rate', 'metrics.average_time_on_site', 'metrics.percent_new_visitors', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.current_model_attributed_conversions', 'metrics.current_model_attributed_conversions_value', 'metrics.engagements', 'metrics.gmail_forwards', 'metrics.gmail_saves', 'metrics.gmail_secondary_clicks', 'metrics.impressions', 'metrics.interactions', 'metrics.phone_calls', 'metrics.phone_impressions', 'metrics.video_quartile_p100_rate', 'metrics.video_quartile_p25_rate', 'metrics.video_quartile_p50_rate', 'metrics.video_quartile_p75_rate', 'metrics.video_views', 'metrics.view_through_conversions', 'metrics.relative_ctr', 'metrics.search_absolute_top_impression_share', 'metrics.search_budget_lost_absolute_top_impression_share', 'metrics.search_budget_lost_top_impression_share', 'metrics.search_exact_match_impression_share', 'metrics.search_impression_share', 'metrics.search_rank_lost_absolute_top_impression_share', 'metrics.search_rank_lost_impression_share', 'metrics.search_rank_lost_top_impression_share', 'metrics.search_top_impression_share'],
  'ad_group_ad': ['campaign.id', 'ad_group.id', 'ad_group_ad.ad.id', 'metrics.bounce_rate', 'metrics.average_time_on_site', 'metrics.percent_new_visitors', 'metrics.all_conversions', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.current_model_attributed_conversions', 'metrics.current_model_attributed_conversions_value', 'metrics.engagements', 'metrics.gmail_forwards', 'metrics.gmail_saves', 'metrics.gmail_secondary_clicks', 'metrics.impressions', 'metrics.interactions', 'metrics.video_quartile_p100_rate', 'metrics.video_quartile_p25_rate', 'metrics.video_quartile_p50_rate', 'metrics.video_quartile_p75_rate', 'metrics.video_views', 'metrics.view_through_conversions']
};

export const googleAdsSqlQueries: Dictionary = {
  customers: 'SELECT customer_client.status, customer_client.client_customer, customer_client.level, customer_client.manager, customer_client.descriptive_name, customer_client.currency_code, customer_client.time_zone, customer_client.id FROM customer_client WHERE customer_client.level <= 1',
  campaigns_dimensions: 'SELECT campaign.advertising_channel_sub_type, campaign.labels, campaign.target_roas.target_roas, campaign.target_cpa.target_cpa_micros, campaign.name, campaign.id, campaign_budget.amount_micros, campaign_budget.total_amount_micros, campaign.status, campaign.optimization_score, campaign.advertising_channel_type, campaign.bidding_strategy_type, campaign.serving_status FROM campaign',
  ad_groups_dimensions: 'SELECT campaign.id, ad_group.labels, ad_group.ad_rotation_mode, ad_group.name, campaign.name, ad_group.id, ad_group.status, campaign.status, ad_group.type FROM ad_group',
  ads_dimensions: 'SELECT ad_group.id, campaign.id, ad_group_ad.labels, ad_group_ad.ad.video_ad.in_stream.action_headline, ad_group_ad.ad.responsive_display_ad.descriptions, ad_group_ad.ad.responsive_display_ad.headlines, ad_group_ad.ad.responsive_display_ad.marketing_images, ad_group_ad.ad.display_url, ad_group_ad.ad.final_urls, ad_group_ad.ad.expanded_text_ad.path1, ad_group_ad.ad.expanded_text_ad.headline_part3, ad_group_ad.ad.expanded_text_ad.headline_part2, ad_group_ad.ad.expanded_text_ad.headline_part1, ad_group_ad.ad.expanded_text_ad.description2, ad_group_ad.ad.expanded_text_ad.description, ad_group_ad.ad.expanded_text_ad.headline_part2, ad_group_ad.ad.responsive_search_ad.descriptions, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.path1, ad_group_ad.ad.responsive_search_ad.path2, ad_group_ad.ad.image_ad.image_url, ad_group_ad.ad.image_ad.mime_type, ad_group_ad.ad.image_ad.name, ad_group_ad.ad.image_ad.preview_image_url, ad_group_ad.ad.responsive_display_ad.business_name, ad_group_ad.ad.responsive_display_ad.headlines, ad_group_ad.ad.responsive_display_ad.descriptions, ad_group_ad.ad.expanded_dynamic_search_ad.description, ad_group_ad.ad.expanded_dynamic_search_ad.description2, ad_group_ad.ad_group, ad_group_ad.ad.text_ad.description2, ad_group_ad.ad.text_ad.headline, ad_group_ad.ad.text_ad.description1, ad_group_ad.ad_strength, ad_group_ad.policy_summary.approval_status, ad_group_ad.ad.name, ad_group_ad.ad.id, ad_group_ad.ad.type, ad_group_ad.status, ad_group_ad.ad.video_responsive_ad.descriptions, ad_group_ad.ad.video_responsive_ad.headlines, ad_group_ad.ad.call_ad.description1, ad_group_ad.ad.call_ad.description2, ad_group_ad.ad.call_ad.headline1, ad_group_ad.ad.call_ad.headline2, ad_group_ad.ad.video_ad.in_feed.description1, ad_group_ad.ad.video_ad.in_feed.description2, ad_group_ad.ad.video_ad.in_feed.headline FROM ad_group_ad',
  assets: 'SELECT asset.id, asset.image_asset.full_size.url FROM asset',
  keywords: 'SELECT segments.date, ad_group.id, campaign.id, ad_group_criterion.labels, ad_group_criterion.position_estimates.first_page_cpc_micros, ad_group_criterion.position_estimates.first_position_cpc_micros, ad_group_criterion.status, ad_group_criterion.keyword.text, ad_group_criterion.system_serving_status, ad_group_criterion.keyword.match_type, ad_group_criterion.approval_status, ad_group_criterion.final_urls,metrics.historical_quality_score, metrics.gmail_secondary_clicks, metrics.all_conversions_value ,metrics.conversions_value, metrics.current_model_attributed_conversions, metrics.cross_device_conversions, metrics.conversions, metrics.clicks, metrics.impressions, metrics.cost_micros, metrics.interactions, metrics.gmail_saves, metrics.gmail_forwards, metrics.engagements, metrics.current_model_attributed_conversions_value, metrics.all_conversions, metrics.view_through_conversions, metrics.video_views, metrics.video_quartile_p75_rate, metrics.video_quartile_p25_rate, metrics.video_quartile_p50_rate, metrics.video_quartile_p100_rate FROM keyword_view WHERE segments.date',
  search: 'SELECT search_term_view.search_term, search_term_view.ad_group, search_term_view.status, segments.search_term_match_type, segments.keyword.info.match_type, segments.date, ad_group.id, campaign.id, metrics.view_through_conversions, metrics.impressions, metrics.engagements, metrics.conversions, metrics.conversions_value, metrics.cost_micros, metrics.cross_device_conversions, metrics.interactions, search_term_view.ad_group, search_term_view.status, search_term_view.search_term, metrics.clicks, segments.keyword.info.text, metrics.all_conversions, metrics.all_conversions_value FROM search_term_view WHERE segments.date'
};

export const googleAdsGeo: Dictionary = {
  'geo_fields': ['segments.date', 'campaign.id', 'metrics.all_conversions', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.impressions', 'metrics.interactions', 'metrics.video_views', 'metrics.view_through_conversions'],
  'geo_breakdown': ['city', 'region', 'postal_code'] // add country in the code
};

export const googleAdsShoppingFields: Dictionary = {
  'fields': ['segments.date', 'campaign.id', 'ad_group.id', 'segments.click_type', 'segments.device', 'segments.product_brand', 'segments.product_channel', 'segments.product_condition', 'segments.product_country', 'segments.product_item_id', 'segments.product_language', 'segments.product_merchant_id', 'segments.product_store_id', 'segments.product_title', 'segments.product_type_l1', 'segments.product_type_l2', 'segments.product_type_l3', 'segments.product_type_l4', 'segments.product_type_l5', 'metrics.cross_device_conversions', 'metrics.cost_micros', 'metrics.impressions', 'metrics.search_absolute_top_impression_share', 'metrics.search_click_share', 'metrics.search_impression_share', 'metrics.all_conversions', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value'],
};

export const googleAdsDemographicsFields: Dictionary = {
  'fields': ['campaign.id', 'ad_group.id', 'metrics.all_conversions', 'metrics.all_conversions_value', 'metrics.clicks', 'metrics.conversions', 'metrics.conversions_value', 'metrics.cost_micros', 'metrics.cross_device_conversions', 'metrics.engagements', 'metrics.gmail_forwards', 'metrics.gmail_saves', 'metrics.gmail_secondary_clicks', 'metrics.impressions', 'metrics.interactions', 'metrics.video_quartile_p100_rate', 'metrics.video_quartile_p25_rate', 'metrics.video_quartile_p50_rate', 'metrics.video_quartile_p75_rate', 'metrics.video_views', 'metrics.view_through_conversions'],
};
export const googleAdsDemographicsView: Dictionary = {
  'age': 'ageRangeView',
  'gender': 'genderView'
};

export const googleAdsDemographicsFormat: Dictionary = {
  'age': {
    503001: '18-24',
    503002: '25-34',
    503003: '35-44',
    503004: '45-54',
    503005: '55-64',
    503006: '65+',
    503999: 'Undetermined'
  },
  'gender': {
    10: 'Male',
    11: 'Female',
    20: 'Undetermined'
  }
};

// Google Analytics
export const GoogleAnalyticsFields: Dictionary = {
  'dimensions': ['dateHour', 'yearMonth', 'socialNetwork', 'hostname', 'currencyCode', 'searchUsed', 'searchKeywordRefinement', 'searchCategory', 'searchStartPage', 'searchDestinationPage', 'searchAfterDestinationPage', 'interestOtherCategory', 'interestAffinityCategory', 'interestInMarketCategory', 'searchKeyword', 'adDestinationUrl', 'adMatchedQuery', 'adContent', 'date', 'city', 'country', 'metro', 'region', 'language', 'browser', 'userGender', 'userAgeBracket', 'operatingSystem', 'networkLocation', 'screenResolution', 'sourceMedium', 'medium', 'source', 'referralPath', 'keyword', 'pagePath', 'pageTitle', 'campaign', 'adGroup', 'adwordsAdGroupID', 'internalPromotionCreative', 'orderCouponCode', 'affiliation', 'transactionId', 'userType', 'clientID', 'productCategory', 'productName', 'productBrand', 'productSku', 'productListName', 'productListPosition', 'productVariant', 'productCouponCode', 'checkoutOptions', 'sessionsToTransaction', 'shoppingStage', 'goalCompletionLocation', 'eventCategory', 'eventAction', 'eventLabel', 'channelGrouping', 'deviceCategory', 'landingPagePath', 'landingContentGroup1', 'landingContentGroup2', 'landingContentGroup3', 'landingContentGroup4', 'landingContentGroup5', 'previousContentGroup1', 'previousContentGroup2', 'previousContentGroup3', 'previousContentGroup4', 'previousContentGroup5', 'contentGroup1', 'contentGroup2', 'contentGroup3', 'contentGroup4', 'contentGroup5', 'dimension1', 'dimension2', 'dimension3', 'dimension4', 'dimension5', 'dimension6', 'dimension7', 'dimension8', 'dimension9', 'dimension10', 'dimension11', 'dimension12', 'dimension13', 'dimension14', 'dimension15', 'dimension16', 'dimension17', 'dimension18', 'dimension19', 'dimension20', 'dimension21', 'dimension22', 'dimension23', 'dimension24', 'dimension25', 'dimension26', 'dimension27', 'dimension28', 'dimension29', 'dimension30', 'dimension31', 'dimension32', 'dimension33', 'dimension34', 'dimension35', 'dimension36', 'dimension37', 'dimension38', 'dimension39', 'dimension40', 'dimension41', 'dimension42', 'dimension43', 'dimension44', 'dimension45', 'dimension46', 'dimension47', 'dimension48', 'dimension49', 'dimension50', 'dimension51', 'dimension52', 'dimension53', 'dimension54', 'dimension55', 'dimension56', 'dimension57', 'dimension58', 'dimension59', 'dimension60', 'dimension61', 'dimension62', 'dimension63', 'dimension64', 'dimension65', 'dimension66', 'dimension67', 'dimension68', 'dimension69', 'dimension70', 'dimension71', 'dimension72', 'dimension73', 'dimension74', 'dimension75', 'dimension76', 'dimension77', 'dimension78', 'dimension79', 'dimension80', 'dimension81', 'dimension82', 'dimension83', 'dimension84', 'dimension85', 'dimension86', 'dimension87', 'dimension88', 'dimension89', 'dimension90', 'dimension91', 'dimension92', 'dimension93', 'dimension94', 'dimension95', 'dimension96', 'dimension97', 'dimension98', 'dimension99', 'secondPagePath'],
  'metrics': ['searchResultViews', 'searchUniques', 'searchSessions', 'searchDepth', 'avgSearchDepth', 'searchRefinements', 'searchDuration', 'avgSearchDuration', 'searchExits', 'goalValueAllPerSearch', 'impressions', 'adClicks', 'adCost', 'users', 'sessions', 'sessionDuration', 'newUsers', 'pageviews', 'transactionRevenue', 'transactions', 'uniquePageviews', 'entrances', 'exits', 'pageValue', 'itemRevenue', 'uniquePurchases', 'itemQuantity', 'transactionShipping', 'transactionTax', 'productCheckouts', 'productRefunds', 'productRefundAmount', 'totalRefunds', 'refundAmount', 'goalCompletionsAll', 'goalValueAll', 'goal1Completions', 'goal2Completions', 'goal3Completions', 'goal4Completions', 'goal5Completions', 'goal6Completions', 'goal7Completions', 'goal8Completions', 'goal9Completions', 'goal10Completions', 'goal11Completions', 'goal12Completions', 'goal13Completions', 'goal14Completions', 'goal15Completions', 'goal16Completions', 'goal17Completions', 'goal18Completions', 'goal19Completions', 'goal20Completions', 'goal1Value', 'goal2Value', 'goal3Value', 'goal4Value', 'goal5Value', 'goal6Value', 'goal7Value', 'goal8Value', 'goal9Value', 'goal10Value', 'goal11Value', 'goal12Value', 'goal13Value', 'goal14Value', 'goal15Value', 'goal16Value', 'goal17Value', 'goal18Value', 'goal19Value', 'goal20Value', 'eventValue', 'uniqueEvents', 'totalEvents', 'sessionsWithEvent', 'productDetailViews', 'productAddsToCart', 'avgPageLoadTime', 'metric1', 'metric2', 'metric3', 'metric4', 'metric5', 'metric6', 'metric7', 'metric8', 'metric9', 'metric10', 'metric11', 'metric12', 'metric13', 'metric14', 'metric15', 'metric16', 'metric17', 'metric18', 'metric19', 'metric20', 'metric21', 'metric22', 'metric23', 'metric24', 'metric25', 'metric26', 'metric27', 'metric28', 'metric29', 'metric30', 'metric31', 'metric32', 'metric33', 'metric34', 'metric35', 'metric36', 'metric37', 'metric38', 'metric39', 'metric40', 'metric41', 'metric42', 'metric43', 'metric44', 'metric45', 'metric46', 'metric47', 'metric48', 'metric49', 'metric50', 'metric51', 'metric52', 'metric53', 'metric54', 'metric55', 'metric56', 'metric57', 'metric58', 'metric59', 'metric60', 'metric61', 'metric62', 'metric63', 'metric64', 'metric65', 'metric66', 'metric67', 'metric68', 'metric69', 'metric70', 'metric71', 'metric72', 'metric73', 'metric74', 'metric75', 'metric76', 'metric77', 'metric78', 'metric79', 'metric80', 'metric81', 'metric82', 'metric83', 'metric84', 'metric85', 'metric86', 'metric87', 'metric88', 'metric89', 'metric90', 'metric91', 'metric92', 'metric93', 'metric94', 'metric95', 'metric96', 'metric97', 'metric98', 'metric99', 'bounces'],
  'datesDimensions': ['date', 'dateHour']
};

export const GoogleAnalyticsRateMetrics = ['percentSearchRefinements', 'searchExitRate', 'bounceRate', 'goalAbandonRateAll', 'goalConversionRateAll', 'ROAS', 'goal1ConversionRate', 'goal2ConversionRate', 'goal3ConversionRate', 'goal4ConversionRate', 'goal5ConversionRate', 'goal6ConversionRate', 'goal7ConversionRate', 'goal8ConversionRate', 'goal9ConversionRate', 'goal10ConversionRate', 'goal11ConversionRate', 'goal12ConversionRate', 'goal13ConversionRate', 'goal14ConversionRate', 'goal15ConversionRate', 'goal16ConversionRate', 'goal17ConversionRate', 'goal18ConversionRate', 'goal19ConversionRate', 'goal20ConversionRate', 'searchGoal1ConversionRate', 'searchGoal2ConversionRate', 'searchGoal3ConversionRate', 'searchGoal4ConversionRate', 'searchGoal5ConversionRate', 'searchGoal6ConversionRate', 'searchGoal7ConversionRate', 'searchGoal8ConversionRate', 'searchGoal9ConversionRate', 'searchGoal10ConversionRate'];

export const GoogleAnalyticsMCFFields: Dictionary = {
  'dimensions': ['basicChannelGrouping', 'source', 'medium', 'sourceMedium', 'campaignName', 'keyword', 'adwordsAdContent', 'adwordsAdGroup', 'adwordsAdGroupID', 'adwordsAdNetworkType', 'adwordsCampaign', 'adwordsCampaignID', 'adwordsCreativeID', 'adwordsCriteriaID', 'adwordsCustomerID', 'adwordsDestinationUrl', 'adwordsDisplayUrl', 'adwordsKeyword', 'adwordsMatchedSearchQuery', 'adwordsMatchType', 'adwordsPlacementDomain', 'adwordsPlacementType', 'adwordsPlacementUrl', 'adwordsTargetingType', 'basicChannelGroupingPath', 'sourcePath', 'mediumPath', 'sourceMediumPath', 'campaignPath', 'keywordPath', 'adwordsAdContentPath', 'adwordsAdGroupIDPath', 'adwordsAdGroupPath', 'adwordsCampaignIDPath', 'adwordsCampaignPath', 'adwordsCreativeIDPath', 'adwordsCriteriaIDPath', 'adwordsCustomerIDPath', 'adwordsDestinationUrlPath', 'adwordsDisplayUrlPath', 'adwordsKeywordPath', 'adwordsMatchedSearchQueryPath', 'adwordsPlacementDomainPath', 'adwordsPlacementUrlPath', 'conversionDate', 'conversionGoalNumber', 'conversionType', 'pathLengthInInteractionsHistogram', 'timeLagInDaysHistogram'],
  'metrics': ['assistedConversions', 'assistedValue', 'firstInteractionConversions', 'firstInteractionValue', 'lastInteractionConversions', 'lastInteractionValue', 'firstImpressionConversions', 'firstImpressionValue', 'impressionAssistedConversions', 'impressionAssistedValue', 'totalConversions', 'totalConversionValue']
};

// Google Analytics 4
export const GA4Fields: Dictionary = {
  'dimensions': ['landingPage', 'achievementId', 'adFormat', 'adSourceName', 'adUnitName', 'appVersion', 'audienceId', 'audienceName', 'brandingInterest', 'browser', 'campaignId', 'campaignName', 'character', 'city', 'cityId', 'contentGroup', 'contentId', 'contentType', 'country', 'countryId', 'date', 'dateHour', 'day', 'dayOfWeek', 'defaultChannelGrouping', 'deviceCategory', 'deviceModel', 'eventName', 'fileExtension', 'fileName', 'firstSessionDate', 'firstUserCampaignId', 'firstUserCampaignName', 'firstUserDefaultChannelGrouping', 'firstUserGoogleAdsAdGroupId', 'firstUserGoogleAdsAdGroupName', 'firstUserGoogleAdsAdNetworkType', 'firstUserGoogleAdsCreativeId', 'firstUserGoogleAdsKeyword', 'firstUserGoogleAdsQuery', 'firstUserMedium', 'firstUserSource', 'firstUserSourceMedium', 'firstUserTrafficOrigin', 'fullPageUrl', 'googleAdsAccountName', 'googleAdsAdGroupId', 'googleAdsAdGroupName', 'googleAdsAdNetworkType', 'googleAdsCreativeId', 'googleAdsKeyword', 'googleAdsQuery', 'groupId', 'hostName', 'hour', 'isConversionEvent', 'itemBrand', 'itemCategory', 'itemCategory2', 'itemCategory3', 'itemCategory4', 'itemCategory5', 'itemId', 'itemListId', 'itemListName', 'itemName', 'itemPromotionCreativeName', 'itemPromotionId', 'itemPromotionName', 'language', 'languageCode', 'linkClasses', 'linkDomain', 'linkId', 'linkText', 'linkUrl', 'medium', 'method', 'mobileDeviceBranding', 'mobileDeviceMarketingName', 'mobileDeviceModel', 'month', 'nthDay', 'nthHour', 'nthMonth', 'nthWeek', 'nthYear', 'operatingSystem', 'operatingSystemVersion', 'operatingSystemWithVersion', 'orderCoupon', 'outbound', 'pageLocation', 'pagePath', 'pagePathPlusQueryString', 'pageReferrer', 'pageTitle', 'percentScrolled', 'platform', 'region', 'screenResolution', 'searchTerm', 'sessionCampaignId', 'sessionCampaignName', 'sessionDefaultChannelGrouping', 'sessionGoogleAdsAccountName', 'sessionGoogleAdsAdGroupId', 'sessionGoogleAdsAdGroupName', 'sessionGoogleAdsAdNetworkType', 'sessionGoogleAdsCreativeId', 'sessionGoogleAdsKeyword', 'sessionGoogleAdsQuery', 'sessionMedium', 'sessionSource', 'sessionTrafficOrigin', 'signedInWithUserId', 'source', 'streamId', 'streamName', 'testDataFilterName', 'trafficOrigin', 'transactionId', 'unifiedPageScreen', 'unifiedScreenClass', 'unifiedScreenName', 'userAgeBracket', 'userGender', 'videoProvider', 'videoTitle', 'videoUrl', 'visible', 'week', 'year'],
  'metrics': ['active1DayUsers', 'active28DayUsers', 'active7DayUsers', 'activeUsers', 'adUnitExposure', 'addToCarts', 'averagePurchaseRevenue', 'averagePurchaseRevenuePerPayingUser', 'averageRevenuePerUser', 'cartToViewRate', 'checkouts', 'conversions', 'ecommercePurchases', 'engagedSessions', 'engagementRate', 'eventCount', 'eventCountPerUser', 'eventValue', 'firstTimePurchasers', 'itemListClickThroughRate', 'itemListClicks', 'itemListViews', 'itemPromotionClickThroughRate', 'itemPromotionClicks', 'itemPromotionViews', 'itemPurchaseQuantity', 'itemRevenue', 'itemViews', 'newUsers', 'publisherAdClicks', 'publisherAdImpressions', 'purchaseRevenue', 'purchaseToViewRate', 'screenPageViews', 'sessions', 'totalAdRevenue', 'totalPurchasers', 'totalRevenue', 'totalUsers', 'transactions', 'userEngagementDuration'],
  'datesDimensions': ['date', 'firstSessionDate', 'dateHour']
};

export const GA4Datetime: Dictionary = {
  'day': 'day_of_month',
  'dayOfWeek': 'day_of_week',
  'month': 'month_only'
};

// Google Search Console
export const GoogleSearchConsoleAggregationTypes: Dictionary<string> = {
  'Url Impression': 'BY_PAGE',
  'Site Impression': 'BY_PROPERTY'
};

export const GoogleSearchConsoleSearchTypes: Dictionary<string> = {
  'web': 'WEB',
  'image': 'IMAGE',
  'video': 'VIDEO',
  'news': 'NEWS',
  'discover': 'DISCOVER',
  'google news': 'GOOGLE_NEWS',
};

export const GoogleSearchConsoleDimensions = ['date', 'query', 'page', 'country', 'device', 'search_appearance'];

// Google YouTube
export const YouTubeFields: Dictionary = {
  'dimensions': ['video', 'country', 'gender', 'ageGroup', 'day', 'month', 'sharingService', 'subscribedStatus', 'deviceType', 'operatingSystem', 'liveOrOnDemand', 'insightTrafficSourceType', 'insightPlaybackLocationType'],
  'metrics': ['views', 'subscribersGained', 'averageViewDuration', 'likes', 'shares', 'subscribersLost', 'comments', 'dislikes', 'estimatedMinutesWatched', 'annotationClosableImpressions', 'annotationCloses', 'annotationImpressions', 'annotationClicks', 'annotationClickableImpressions', 'estimatedRedMinutesWatched', 'redViews', 'videosAddedToPlaylists', 'videosRemovedFromPlaylists', 'cardImpressions', 'cardClicks', 'cardTeaserImpressions', 'cardTeaserClicks'],
  'percentage': ['viewerPercentage', 'averageViewPercentage', 'cardClickRate', 'annotationClickThroughRate', 'annotationCloseRate', 'cardTeaserClickRate'],
  'earning': ['estimatedRevenue', 'estimatedAdRevenue', 'estimatedRedPartnerRevenue', 'grossRevenue', 'adImpressions', 'monetizedPlaybacks']
};

export const YouTubeVideoCategories: Dictionary<string> = {
  '1': 'Film & Animation',
  '2': 'Autos & Vehicles',
  '10': 'Music',
  '15': 'Pets & Animals',
  '17': 'Sports',
  '18': 'Short Movies',
  '19': 'Travel & Events',
  '20': 'Gaming',
  '21': 'Videoblogging',
  '22': 'People & Blogs',
  '23': 'Comedy',
  '24': 'Entertainment',
  '25': 'News & Politics',
  '26': 'Howto & Style',
  '27': 'Education',
  '28': 'Science & Technology',
  '29': 'Nonprofits & Activism',
  '30': 'Movies',
  '31': 'Anime/Animation',
  '32': 'Action/Adventure',
  '33': 'Classics',
  '34': 'Comedy',
  '35': 'Documentary',
  '36': 'Drama',
  '37': 'Family',
  '38': 'Foreign',
  '39': 'Horror',
  '40': 'Sci-Fi/Fantasy',
  '41': 'Thriller',
  '42': 'Shorts',
  '43': 'Shows',
  '44': 'Trailers'
};

export const YouTubeTrafficSourceType: Dictionary<string> = {
  'ADVERTISING': 'YouTube advertising',
  'ANNOTATION': 'Video cards and annotations',
  'CAMPAIGN_CARD': 'Programming from claimed content',
  'END_SCREEN': 'Interactive video endscreen',
  'EXT_URL': 'External',
  'NO_LINK_EMBEDDED': 'No link embedded',
  'NO_LINK_OTHER': 'Direct or unknown',
  'NOTIFICATION': 'Notifications',
  'PLAYLIST': 'Playlists',
  'PROMOTED': 'Promoted',
  'RELATED_VIDEO': 'Suggested video',
  'SHORTS': 'Shorts',
  'SUBSCRIBER': 'Browse features',
  'YT_CHANNEL': 'YouTube channels',
  'YT_OTHER_PAGE': 'Other YouTube features',
  'YT_PLAYLIST_PAGE': 'Playlist pages',
  'YT_SEARCH': 'YouTube search'
};

// Google My Business
export const locationStateResolver: Dictionary<string> = {
  'isGoogleUpdated': 'hasGoogleUpdated',
  'canDelete': 'canDelete',
  'isLocalPostApiDisabled': 'canOperateLocalPost',
  'canModifyServiceList': 'canModifyServiceList',
  'canHaveFoodMenus': 'canHaveFoodMenus',
  'canHaveBusinessCalls': 'canHaveBusinessCalls',
  'hasPendingEdits': 'hasPendingEdits',
  'canOperateHealthData': 'canOperateHealthData',
  'canOperateLodgingData': 'canOperateLodgingData',
};