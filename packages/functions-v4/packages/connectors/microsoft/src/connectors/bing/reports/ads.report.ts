import {BingPerformanceReport} from './_performance.report';

export class BingAdsReport extends BingPerformanceReport {
  type = 'ads';

  reportType = 'AdPerformanceReport';
  requiredFields = ['AdId', 'Clicks'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdId',
    'DestinationUrl',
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
    'Language',
    'Network',
    'TopVsOther',
    'DeviceOS',
    'Assists',
    'Revenue',
    'FinalUrl',
    'DisplayUrl',
    'Headline',
  ];
}
