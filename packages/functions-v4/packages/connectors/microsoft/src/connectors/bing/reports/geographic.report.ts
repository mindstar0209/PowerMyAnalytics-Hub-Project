import {BingPerformanceReport} from './_performance.report';

export class BingGeographicReport extends BingPerformanceReport {
  type = 'geographic';

  reportType = 'GeographicPerformanceReport';
  requiredFields = ['AccountName', 'TimePeriod', 'Clicks'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AccountName',
    'Country',
    'State',
    'MetroArea',
    'County',
    'City',
    'LocationType',
    'Clicks',
    'Spend',
    'Impressions',
    'Conversions',
    'Revenue',
    'Assists',
  ];
}
