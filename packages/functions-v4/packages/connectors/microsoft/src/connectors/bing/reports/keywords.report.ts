import {BingPerformanceReport} from './_performance.report';

export class BingKeywordsReport extends BingPerformanceReport {
  type = 'keywords';

  reportType = 'KeywordPerformanceReport';
  requiredFields = ['KeywordId', 'Clicks'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdId',
    'KeywordId',
    'DestinationUrl',
    'CurrentMaxCpc',
    'CurrencyCode',
    'DeliveredMatchType',
    'AdDistribution',
    'Impressions',
    'Clicks',
    'Spend',
    'AveragePosition',
    'Conversions',
    'BidMatchType',
    'DeviceType',
    'QualityScore',
    'ExpectedCtr',
    'AdRelevance',
    'LandingPageExperience',
    'Language',
    'HistoricalQualityScore',
    'HistoricalExpectedCtr',
    'HistoricalAdRelevance',
    'HistoricalLandingPageExperience',
    'QualityImpact',
    'Network',
    'TopVsOther',
    'DeviceOS',
    'Assists',
    'Revenue',
    'FinalUrl',
    'BidStrategyType',
    'MainlineBid',
    'FirstPageBid',
  ];
}
