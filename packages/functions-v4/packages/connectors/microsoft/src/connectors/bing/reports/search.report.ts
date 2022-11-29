import {BingPerformanceReport} from './_performance.report';

export class BingSearchReport extends BingPerformanceReport {
  type = 'search';

  reportType = 'SearchQueryPerformanceReport';
  requiredFields = ['SearchQuery', 'Clicks'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdId',
    'KeywordId',
    'DestinationUrl',
    'BidMatchType',
    'DeliveredMatchType',
    'Impressions',
    'Clicks',
    'Spend',
    'AveragePosition',
    'SearchQuery',
    'Conversions',
    'Language',
    'Network',
    'TopVsOther',
    'DeviceType',
    'DeviceOS',
    'Assists',
    'Revenue',
    'CustomerId',
    'CustomerName',
  ];
}
