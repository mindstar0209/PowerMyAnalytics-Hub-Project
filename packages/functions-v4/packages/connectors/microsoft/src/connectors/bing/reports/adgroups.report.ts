import {BingPerformanceReport} from './_performance.report';

export class BingAdGroupsReport extends BingPerformanceReport {
  type = 'adgroups';

  reportType = 'AdGroupPerformanceReport';
  requiredFields = ['AdGroupId', 'Clicks'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'CurrencyCode',
    'AdDistribution',
    'Impressions',
    'Clicks',
    'Spend',
    'AveragePosition',
    'Conversions',
    'DeviceType',
    'Language',
    'QualityScore',
    'ExpectedCtr',
    'AdRelevance',
    'LandingPageExperience',
    'HistoricalQualityScore',
    'HistoricalExpectedCtr',
    'HistoricalAdRelevance',
    'HistoricalLandingPageExperience',
    'PhoneCalls',
    'PhoneImpressions',
    'Network',
    'DeliveredMatchType',
    'Assists',
    'Revenue',
    'CustomerId',
    'CustomerName',
    'TopVsOther',
    'BidMatchType',
    'DeviceOS',
  ];
  hasPerformanceStatistics = true;
}
