import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface YahooAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://developer.yahoo.com/apps/n1P0zs7k/
export const yahooAuthenticationConfig: YahooAuthenticationConfig = {
  clientId: 'dj0yJmk9dVczWk1pQ2lxYU5OJmQ9WVdrOWJqRlFNSHB6TjJzbWNHbzlNQS0tJnM9Y29uc3VtZXJzZWNyZXQmc3Y9MCZ4PWMw',
  clientSecret: '89a58688764d9e34fbf70a6ec2cf01d5b12cbe60',
  tokenHost: 'https://api.login.yahoo.com/oauth2/',
  tokenPath: 'get_token',
  authorizationPath: 'request_auth',
  authScope: 'admg-w profile email',
  apiUrl: 'https://api.gemini.yahoo.com'
};

export const yahooReportTypeName: { [key: string]: string } = {
  performance: 'performance_stats',
  carousel_ad_engagement: 'slot_performance_stats',
  site_performance: 'site_performance_stats',
  audience_segment: 'user_stats',
  keyword_performance: 'keyword_stats',
  search_performance: 'search_stats',
  // click_to_call: 'call_extension_stats',
  conversions: 'conversion_rules_stats',
  domain_performance: 'domain_performance_stats',
  // dynamic_product_ads: 'product_ad_performance_stats',
};

export const yahooReportTypes: { [key: string]: string[] } = {
  performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Landing URL', 'Ad Display URL', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Pricing Type', 'Source', 'Max Bid', 'Installs'],
  // TODO in .json : CTR
  slot_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Landing URL', 'Ad Display URL', 'Card ID', 'Card Position', 'Asset Title', 'Asset Status', 'Impressions', 'Clicks', 'Post Click Conversions', 'Pricing Type', 'Source'],
  site_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Booking Country', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'External Site Name', 'Device Type', 'Impressions', 'Clicks', 'Conversions', 'Post Impression Conversions', 'Post Click Conversions', 'Spend'],
  user_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Source', 'Device Type', 'Age', 'Gender', 'City', 'State', 'Country', 'City WOEID', 'DMA WOEID', 'Impressions', 'Clicks', 'Conversions', 'Spend'],
  // TODO in .json : CTR, Average CPC, Average CPM
  keyword_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Landing URL', 'Ad Display URL', 'Keyword ID', 'Keyword Value', 'Keyword Match Type', 'Keyword Status', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Pricing Type', 'Source', 'Max Bid'],
  search_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Display URL', 'Keyword ID', 'Keyword Value', 'Keyword Match Type', 'Keyword Status', 'Destination URL', 'Search Term', 'Delivered Match Type', 'Device', 'Post Impression Conversions', 'Post Click Conversions', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Price Type', 'Source', 'Max Bid'],
  // call_extension_stats - run lot of time, no data, if costumer will want - then uncomment.
  // call_extension_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Booking Country', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Caller Name', 'Caller Area Code', 'Caller Number', 'Call Start Time', 'Call End Time', 'Call Status', 'Call Duration'],
  // TODO in .json : CTR, Average CPC, Average CPM
  conversion_rules_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Rule ID', 'Rule Name', 'Category Name', 'Conversion Device', 'Keyword ID', 'Keyword Value', 'Keyword Match Type', 'Keyword Status', 'Price Type', 'Source', 'Post View Conversions', 'Post Click Conversions', 'Conversion Value', 'Conversions'],
  domain_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Device Type', 'Top Domain', 'Full Domain', 'Package Name', 'Fact Conversion Counting', 'Impressions', 'Clicks', 'Conversions', 'Post Impression Conversions', 'Post Click Conversions', 'Spend'],
  // TODO in .json : CTR, Average CPC, Average CPM
  // product_ad_performance_stats - run lot of time, no data, if costumer will want - then uncomment.
  // product_ad_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Product Ad ID', 'Product Ad Title', 'Product Ad Description', 'Product Ad Status', 'Image URL', 'Landing URL', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Pricing Type', 'Source'],
};

export const yahooReportTypesRequiredFields: { [key: string]: string[] } = {
  performance_stats: ['Day', 'Advertiser ID'],
  slot_performance_stats: ['Day', 'Advertiser ID'],
  site_performance_stats: ['Day', 'Advertiser ID'],
  user_stats: ['Day', 'Advertiser ID'],
  keyword_stats: ['Day', 'Advertiser ID'],
  search_stats: ['Day', 'Advertiser ID'],
  // call_extension_stats: ['Day', 'Advertiser ID'],
  conversion_rules_stats: ['Day', 'Advertiser ID'],
  domain_performance_stats: ['Day', 'Advertiser ID'],
  // product_ad_performance_stats: ['Day', 'Advertiser ID'],
};
