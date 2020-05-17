import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {BingType} from './bing.connector';

export interface BingAuthenticationConfig extends GrantAuthenticationConfig {
  devToken: string;
  api: {
    customer: string;
    report: string;
    adInsight: string;
  }
}

// only 1 redirectUri per app - production
// https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/Overview/appId/c081c11e-c2c9-450e-bad4-fea150a64623/isMSAApp/true
export const bingAuthenticationConfig: BingAuthenticationConfig = {
  clientId: 'c081c11e-c2c9-450e-bad4-fea150a64623',
  clientSecret: 'fjHORAX008@[gyvqbFZ22*#',
  tokenHost: 'https://login.microsoftonline.com/common/oauth2/v2.0/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  authScope: 'https://ads.microsoft.com/ads.manage offline_access',
  devToken: 'HWB8TMP331',
  api: {
    customer: 'https://clientcenter.api.bingads.microsoft.com/Api/CustomerManagement/v13/CustomerManagementService.svc?singleWsdl',
    report: 'https://api.bingads.microsoft.com/Api/Advertiser/Reporting/v13/ReportingService.svc?singleWsdl',
    adInsight: 'https://adinsight.api.bingads.microsoft.com/Api/Advertiser/AdInsight/v13/AdInsightService.svc?singleWsdl'
  }
};

export const bingReportTypeName: TypedDictionary<BingType, string> = {
  search: 'SearchQueryPerformanceReport',
  keywords: 'KeywordPerformanceReport',
  adgroups: 'AdGroupPerformanceReport',
  ads: 'AdPerformanceReport',
  goals: 'GoalsAndFunnelsReport',
  products: 'ProductDimensionPerformanceReport',
  adextension: 'AdExtensionDetailReport',
  dsa: 'DSAAutoTargetPerformanceReport',
  campaigns: 'CampaignPerformanceReport',

  campaigns_dimensions: 'CampaignDimensionsReport',
  adgroups_dimensions: 'AdGroupDimensionsReport',
  ads_dimensions: 'AdDimensionsReport',
  keywords_dimensions: 'KeywordDimensionsReport',

  competition: 'GetAuctionInsightData',
};

export const bingDimensionsReportTypeName: Dictionary<string> = { // backwards map
  CampaignDimensionsReport: 'CampaignPerformanceReport',
  AdGroupDimensionsReport: 'AdGroupPerformanceReport',
  AdDimensionsReport: 'AdPerformanceReport',
  KeywordDimensionsReport: 'KeywordPerformanceReport',
};

export const bingReportTypes: { [key: string]: string[] } = {
  SearchQueryPerformanceReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'AdGroupName', 'AdGroupId', 'AdId', 'KeywordId', 'AdType', 'DestinationUrl', 'BidMatchType', 'DeliveredMatchType', 'CampaignStatus', 'AdStatus', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'SearchQuery', 'Keyword', 'Conversions', 'Language', 'Network', 'TopVsOther', 'DeviceType', 'DeviceOS', 'Assists', 'Revenue', 'AccountStatus', 'AdGroupStatus', 'KeywordStatus', 'CampaignType', 'CustomerId', 'CustomerName'],
  KeywordPerformanceReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'AdGroupName', 'AdGroupId', 'Keyword', 'KeywordId', 'AdId', 'AdType', 'DestinationUrl', 'CurrentMaxCpc', 'CurrencyCode', 'DeliveredMatchType', 'AdDistribution', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'BidMatchType', 'DeviceType', 'QualityScore', 'ExpectedCtr', 'AdRelevance', 'LandingPageExperience', 'Language', 'HistoricalQualityScore', 'HistoricalExpectedCtr', 'HistoricalAdRelevance', 'HistoricalLandingPageExperience', 'QualityImpact', 'CampaignStatus', 'AccountStatus', 'AdGroupStatus', 'KeywordStatus', 'Network', 'TopVsOther', 'DeviceOS', 'Assists', 'Revenue', 'FinalUrl', 'BidStrategyType', 'MainlineBid', 'FirstPageBid'],
  AdGroupPerformanceReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'CampaignType', 'AdGroupName', 'AdGroupId', 'CurrencyCode', 'AdDistribution', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'DeviceType', 'Language', 'QualityScore', 'ExpectedCtr', 'AdRelevance', 'LandingPageExperience', 'HistoricalQualityScore', 'HistoricalExpectedCtr', 'HistoricalAdRelevance', 'HistoricalLandingPageExperience', 'PhoneCalls', 'PhoneImpressions', 'Network', 'DeliveredMatchType', 'Assists', 'Revenue', 'AccountStatus', 'CampaignStatus', 'CustomerId', 'CustomerName', 'TopVsOther', 'BidMatchType', 'DeviceOS'],
  AdPerformanceReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'CampaignType', 'AdGroupName', 'AdGroupId', 'AdId', 'AdTitle', 'AdDescription', 'AdDescription2', 'AdType', 'DestinationUrl', 'CurrencyCode', 'DeliveredMatchType', 'AdDistribution', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'BidMatchType', 'DeviceType', 'Language', 'CampaignStatus', 'AccountStatus', 'AdGroupStatus', 'Network', 'TopVsOther', 'DeviceOS', 'Assists', 'Revenue', 'FinalUrl', 'DisplayUrl', 'AdStatus', 'Headline'],
  GoalsAndFunnelsReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'CampaignStatus', 'AdGroupName', 'AdGroupId', 'Keyword', 'Goal', 'GoalId', 'GoalType', 'Assists', 'DeviceType', 'DeviceOS', 'AllConversions', 'AllRevenue'],
  ProductDimensionPerformanceReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'CampaignStatus', 'AdGroupName', 'AdGroupId', 'AdId', 'CurrencyCode', 'DeviceType', 'Language', 'MerchantProductId', 'Title', 'Condition', 'Brand', 'Price', 'ProductType1', 'ProductType2', 'ProductType3', 'ProductType4', 'ProductType5', 'ProductCategory1', 'ProductCategory2', 'ProductCategory3', 'ProductCategory4', 'ProductCategory5', 'Impressions', 'Clicks', 'Spend', 'Conversions', 'Revenue', 'CountryOfSale', 'TopVsOther', 'BidStrategyType'],
  AdExtensionDetailReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'CampaignStatus', 'AdGroupName', 'AdGroupId', 'AdId', 'AdTitle', 'AdExtensionType', 'AdExtensionTypeId', 'AdExtensionId', 'AdExtensionVersion', 'AdExtensionPropertyValue', 'Impressions', 'DeviceType', 'DeviceOS', 'Clicks', 'Conversions', 'Spend', 'BidMatchType', 'DeliveredMatchType', 'Network', 'TopVsOther', 'Assists', 'Revenue', 'AdStatus'],
  DSAAutoTargetPerformanceReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'CampaignStatus', 'AdGroupName', 'AdGroupId', 'AdGroupStatus', 'AdDistribution', 'Language', 'Network', 'TopVsOther', 'DeviceType', 'DeviceOS', 'BidStrategyType', 'DynamicAdTargetId', 'DynamicAdTarget', 'DynamicAdTargetStatus', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'Assists', 'Revenue'],
  CampaignPerformanceReport: ['TimePeriod', 'CampaignId', 'CampaignName', 'Clicks', 'Spend', 'Impressions'], // "assist table" for calculating Goals fields

  CampaignDimensionsReport: ['CampaignId', 'CampaignName', 'Clicks'],
  AdGroupDimensionsReport: ['CampaignId', 'AdGroupId', 'AdGroupName', 'Clicks'],
  AdDimensionsReport: ['CampaignId', 'AdGroupId', 'AdId', 'AdTitle', 'Clicks'],
  KeywordDimensionsReport: ['CampaignId', 'AdGroupId', 'AdId', 'KeywordId', 'Keyword', 'Clicks'],
};

export const bingReportTypesRequiredFields: { [key: string]: string[] } = {
  SearchQueryPerformanceReport: ['SearchQuery'],
  KeywordPerformanceReport: ['CampaignStatus', 'Clicks'], // Minimal dimension to drill down
  AdGroupPerformanceReport: ['CampaignStatus', 'Impressions'], // Minimal dimension to drill down, and a measurement column (at least one is required
  AdPerformanceReport: ['CampaignStatus'], // Minimal dimension to drill down
  GoalsAndFunnelsReport: ['Goal', 'AllConversions', 'AllRevenue'], // **Important** must use 'AllConversions', 'AllRevenue' because of changing the fields names and subsetFields handling
  ProductDimensionPerformanceReport: ['MerchantProductId', 'Conversions'],
  AdExtensionDetailReport: ['AdExtensionId', 'Conversions'],
  DSAAutoTargetPerformanceReport: ['DynamicAdTarget', 'Conversions'],
  CampaignPerformanceReport: ['CampaignId', 'Clicks'],

  CampaignDimensionsReport: ['CampaignId', 'Clicks'],
  AdGroupDimensionsReport: ['AdGroupId', 'Clicks'],
  AdDimensionsReport: ['AdId', 'Clicks'],
  KeywordDimensionsReport: ['KeywordId', 'Clicks'],
};

export const performanceStatisticsFields = ['ImpressionSharePercent', 'ClickSharePercent', 'ImpressionLostToBudgetPercent', 'ImpressionLostToRankPercent', 'ExactMatchImpressionSharePercent', 'AbsoluteTopImpressionSharePercent']; // fields that I didn't succeed to fetch: 'TopImpressionShareLostToRankPercent', 'TopImpressionShareLostToBudgetPercent', 'AbsoluteTopImpressionShareLostToRankPercent', 'AbsoluteTopImpressionShareLostToBudgetPercent', 'TopImpressionSharePercent'
export const removeWhenUsePerformanceStatisticsFields = new Set(['TopVsOther', 'BidMatchType', 'DeviceOS']);

export const urlVariables = {
  // For google analytics
  Campaign: 'CampaignName',
  AdGroup: 'AdGroupName',
  KeyWord: 'Keyword',
  QueryString: 'SearchQuery',

  // For other
  MatchType: 'BidMatchType',
  device: 'DeviceType',
  CampaignId: 'CampaignId',
  AdGroupId: 'AdGroupId',
  AdId: 'AdId',
  Network: 'Network',
  KeywordId: 'KeywordId',
};
