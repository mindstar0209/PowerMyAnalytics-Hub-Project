import {BingPerformanceReport} from './_performance.report';

export class BingDemographicsReport extends BingPerformanceReport {
  type = 'demographics';

  reportType = 'AgeGenderAudienceReport';
  requiredFields = ['AccountName', 'AdGroupName', 'AgeGroup', 'Gender', 'TimePeriod', 'Clicks'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdGroupName',
    'AccountName',
    'AgeGroup',
    'Gender',
    'Clicks',
    'Spend',
    'Impressions',
    'Conversions',
    'Revenue',
    'Assists',
  ];
}
