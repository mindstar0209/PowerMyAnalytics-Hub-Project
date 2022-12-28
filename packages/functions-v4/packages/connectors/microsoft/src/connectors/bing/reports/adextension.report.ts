import {BingPerformanceReport} from './_performance.report';

export class BingAdExtensionReport extends BingPerformanceReport {
  type = 'adextension';

  reportType = 'AdExtensionDetailReport';
  requiredFields = ['AdExtensionId', 'AdExtensionPropertyValue', 'AdExtensionType', 'AdExtensionTypeId', 'Conversions'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdId',
    'AdExtensionType',
    'AdExtensionTypeId',
    'AdExtensionId',
    'AdExtensionVersion',
    'AdExtensionPropertyValue',
    'Impressions',
    'DeviceType',
    'DeviceOS',
    'Clicks',
    'Conversions',
    'Spend',
    'BidMatchType',
    'DeliveredMatchType',
    'Network',
    'TopVsOther',
    'Assists',
    'Revenue',
  ];
}
