import {BingPerformanceReport} from './_performance.report';

export class BingDsaReport extends BingPerformanceReport {
  type = 'dsa';

  reportType = 'DSAAutoTargetPerformanceReport';
  requiredFields = ['DynamicAdTarget', 'Conversions'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdGroupStatus',
    'AdDistribution',
    'Language',
    'Network',
    'TopVsOther',
    'DeviceType',
    'DeviceOS',
    'BidStrategyType',
    'DynamicAdTargetId',
    'DynamicAdTarget',
    'DynamicAdTargetStatus',
    'Impressions',
    'Clicks',
    'Spend',
    'AveragePosition',
    'Conversions',
    'Assists',
    'Revenue',
  ];
}
