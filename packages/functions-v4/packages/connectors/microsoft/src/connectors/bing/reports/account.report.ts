import {BingPerformanceReport} from './_performance.report';

export class BingAccountReport extends BingPerformanceReport {
  type = 'account';

  reportType = 'AccountPerformanceReport';
  requiredFields = ['AccountId', 'Clicks'];
  supportedFields = [
    'TimePeriod',
    'AccountId',
    'CurrencyCode',
    'AdDistribution',
    'Impressions',
    'Clicks',
    'Spend',
    'Conversions',
    'DeviceType',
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
