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

export const bingRequestOptions = {
  postProcess: (_xml: string) => {
    // Apparently, when there are more than 40~ of these attributes, requests fail. And these are not necessary.
    return _xml.replace(/ xmlns:q1=.*?>/g, '>');
  }
};

export const bingReportTypeName: TypedDictionary<BingType, string> = {
  account: 'AccountPerformanceReport',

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

  demographics: 'AgeGenderAudienceReport',
  demographics_professional: 'ProfessionalDemographicsAudienceReport',
  geographic: 'GeographicPerformanceReport',

  competition: 'GetAuctionInsightData',
};

export const bingDimensionsReportTypeName: Dictionary<string> = { // backwards map
  CampaignDimensionsReport: 'CampaignPerformanceReport',
  AdGroupDimensionsReport: 'AdGroupPerformanceReport',
  AdDimensionsReport: 'AdPerformanceReport',
  KeywordDimensionsReport: 'KeywordPerformanceReport',
};

export const bingReportTypes: { [key: string]: string[] } = {
  AccountPerformanceReport: ['TimePeriod', 'AccountId', 'CurrencyCode', 'AdDistribution', 'Impressions', 'Clicks', 'Spend', 'Conversions', 'DeviceType', 'PhoneCalls', 'PhoneImpressions', 'Network', 'DeliveredMatchType', 'Assists', 'Revenue', 'CustomerId', 'CustomerName', 'TopVsOther', 'BidMatchType', 'DeviceOS'],
  SearchQueryPerformanceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdId', 'KeywordId', 'DestinationUrl', 'BidMatchType', 'DeliveredMatchType', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'SearchQuery', 'Conversions', 'Language', 'Network', 'TopVsOther', 'DeviceType', 'DeviceOS', 'Assists', 'Revenue', 'CustomerId', 'CustomerName'],
  KeywordPerformanceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdId', 'KeywordId', 'DestinationUrl', 'CurrentMaxCpc', 'CurrencyCode', 'DeliveredMatchType', 'AdDistribution', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'BidMatchType', 'DeviceType', 'QualityScore', 'ExpectedCtr', 'AdRelevance', 'LandingPageExperience', 'Language', 'HistoricalQualityScore', 'HistoricalExpectedCtr', 'HistoricalAdRelevance', 'HistoricalLandingPageExperience', 'QualityImpact', 'Network', 'TopVsOther', 'DeviceOS', 'Assists', 'Revenue', 'FinalUrl', 'BidStrategyType', 'MainlineBid', 'FirstPageBid'],
  AdGroupPerformanceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'CurrencyCode', 'AdDistribution', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'DeviceType', 'Language', 'QualityScore', 'ExpectedCtr', 'AdRelevance', 'LandingPageExperience', 'HistoricalQualityScore', 'HistoricalExpectedCtr', 'HistoricalAdRelevance', 'HistoricalLandingPageExperience', 'PhoneCalls', 'PhoneImpressions', 'Network', 'DeliveredMatchType', 'Assists', 'Revenue', 'CustomerId', 'CustomerName', 'TopVsOther', 'BidMatchType', 'DeviceOS'],
  AdPerformanceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdId', 'DestinationUrl', 'CurrencyCode', 'DeliveredMatchType', 'AdDistribution', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'BidMatchType', 'DeviceType', 'Language', 'Network', 'TopVsOther', 'DeviceOS', 'Assists', 'Revenue', 'FinalUrl', 'DisplayUrl', 'Headline'],
  GoalsAndFunnelsReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'KeywordId', 'GoalId', 'Goal', 'GoalType', 'Assists', 'DeviceType', 'DeviceOS', 'AllConversions', 'AllRevenue'],
  ProductDimensionPerformanceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdId', 'CurrencyCode', 'DeviceType', 'Language', 'MerchantProductId', 'Title', 'Condition', 'Brand', 'Price', 'ProductType1', 'ProductType2', 'ProductType3', 'ProductType4', 'ProductType5', 'ProductCategory1', 'ProductCategory2', 'ProductCategory3', 'ProductCategory4', 'ProductCategory5', 'Impressions', 'Clicks', 'Spend', 'Conversions', 'Revenue', 'CountryOfSale', 'TopVsOther', 'BidStrategyType'],
  AdExtensionDetailReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdId', 'AdExtensionType', 'AdExtensionTypeId', 'AdExtensionId', 'AdExtensionVersion', 'AdExtensionPropertyValue', 'Impressions', 'DeviceType', 'DeviceOS', 'Clicks', 'Conversions', 'Spend', 'BidMatchType', 'DeliveredMatchType', 'Network', 'TopVsOther', 'Assists', 'Revenue'],
  DSAAutoTargetPerformanceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdGroupStatus', 'AdDistribution', 'Language', 'Network', 'TopVsOther', 'DeviceType', 'DeviceOS', 'BidStrategyType', 'DynamicAdTargetId', 'DynamicAdTarget', 'DynamicAdTargetStatus', 'Impressions', 'Clicks', 'Spend', 'AveragePosition', 'Conversions', 'Assists', 'Revenue'], // 'AdGroupStatus' not exist in adgroups report and no 'adId'
  CampaignPerformanceReport: ['TimePeriod', 'CampaignId', 'Clicks', 'Spend', 'Impressions', 'Conversions', 'Assists', 'Revenue'], // "assist table" for calculating Goals fields

  AgeGenderAudienceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdGroupName', 'AccountName', 'AgeGroup', 'Gender', 'Clicks', 'Spend', 'Impressions', 'Conversions', 'Revenue', 'Assists'],
  ProfessionalDemographicsAudienceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AdGroupName', 'AccountName', 'CompanyName', 'IndustryName', 'JobFunctionName', 'Clicks', 'Spend', 'Impressions', 'Conversions', 'Revenue', 'Assists'],
  GeographicPerformanceReport: ['TimePeriod', 'CampaignId', 'AdGroupId', 'AccountName', 'Country', 'State', 'MetroArea', 'County', 'City', 'LocationType', 'Clicks', 'Spend', 'Impressions', 'Conversions', 'Revenue', 'Assists'],

  // TODO what about the rest of the dimensions?
  // add clicks to the dimensions report. delete clicks after generating report
  CampaignDimensionsReport: ['CampaignId', 'CampaignName', 'CampaignStatus', 'CampaignType', 'CampaignLabels', 'Clicks'],
  AdGroupDimensionsReport: ['CampaignId', 'AdGroupId', 'AdGroupName', 'AdGroupLabels', 'Clicks'],
  AdDimensionsReport: ['CampaignId', 'AdGroupId', 'AdId', 'AdTitle', 'AdStatus', 'AdType', 'AdDescription', 'AdDescription2', 'AdGroupStatus', 'TitlePart1', 'TitlePart2', 'TitlePart3', 'AdLabels', 'Clicks'], // 'AdGroupStatus' not exist in adgroups report...
  KeywordDimensionsReport: ['KeywordId', 'Keyword', 'KeywordStatus', 'KeywordLabels', 'Clicks'],
};

export const bingReportTypesRequiredFields: { [key: string]: string[] } = {
  AccountPerformanceReport: ['AccountId', 'Clicks'],
  SearchQueryPerformanceReport: ['SearchQuery', 'Clicks'],
  KeywordPerformanceReport: ['KeywordId', 'Clicks'], // Minimal dimension to drill down
  AdGroupPerformanceReport: ['AdGroupId', 'Clicks'], // Minimal dimension to drill down, and a measurement column (at least one is required
  AdPerformanceReport: ['AdId', 'Clicks'], // Minimal dimension to drill down
  GoalsAndFunnelsReport: ['Goal', 'AllConversions', 'AllRevenue'], // **Important** must use 'AllConversions', 'AllRevenue' because of changing the fields names and subsetFields handling
  ProductDimensionPerformanceReport: ['MerchantProductId', 'Conversions'],
  AdExtensionDetailReport: ['AdExtensionId', 'AdExtensionPropertyValue', 'AdExtensionType', 'AdExtensionTypeId', 'Conversions'],
  DSAAutoTargetPerformanceReport: ['DynamicAdTarget', 'Conversions'],
  CampaignPerformanceReport: ['CampaignId', 'Clicks'],

  AgeGenderAudienceReport: ['AccountName', 'AdGroupName', 'AgeGroup', 'Gender', 'TimePeriod', 'Clicks'],
  ProfessionalDemographicsAudienceReport: ['AccountName', 'AdGroupName', 'CompanyName', 'IndustryName', 'JobFunctionName', 'TimePeriod', 'Clicks'],
  GeographicPerformanceReport: ['AccountName', 'TimePeriod', 'Clicks'],

  CampaignDimensionsReport: ['CampaignId', 'Clicks'],
  AdGroupDimensionsReport: ['AdGroupId', 'Clicks'],
  AdDimensionsReport: ['AdId', 'Clicks'],
  KeywordDimensionsReport: ['KeywordId', 'Clicks'],
};

export const performanceStatisticsFields = ['ImpressionSharePercent', 'ClickSharePercent', 'ImpressionLostToBudgetPercent', 'ImpressionLostToRankAggPercent', 'ExactMatchImpressionSharePercent', 'AbsoluteTopImpressionSharePercent', 'TopImpressionShareLostToRankPercent', 'TopImpressionShareLostToBudgetPercent', 'AbsoluteTopImpressionShareLostToRankPercent', 'AbsoluteTopImpressionShareLostToBudgetPercent', 'TopImpressionSharePercent', 'AbsoluteTopImpressionRatePercent', 'TopImpressionRatePercent', 'AudienceImpressionSharePercent', 'AudienceImpressionLostToRankPercent', 'AudienceImpressionLostToBudgetPercent'];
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

export const utmFields = ['DestinationUrl_utm_source', 'DestinationUrl_utm_medium',  'DestinationUrl_utm_campaign', 'DestinationUrl_utm_content', 'DestinationUrl_utm_term'];
export const utmDefault: Dictionary = { // default value
  DestinationUrl_utm_source: 'bing',
  DestinationUrl_utm_medium: 'cpc',
};
export const utmMapping: Dictionary = { // fallback field
  DestinationUrl_utm_campaign: 'CampaignName',
  DestinationUrl_utm_content: 'AdGroupName',
  DestinationUrl_utm_term: 'Keyword',
};
