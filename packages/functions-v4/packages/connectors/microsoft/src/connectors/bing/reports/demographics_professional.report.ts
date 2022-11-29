import {BingPerformanceReport} from './_performance.report';

export class BingDemographicsProfessionalReport extends BingPerformanceReport {
  type = 'demographics_professional';

  reportType = 'ProfessionalDemographicsAudienceReport';
  requiredFields = [
    'AccountName',
    'AdGroupName',
    'CompanyName',
    'IndustryName',
    'JobFunctionName',
    'TimePeriod',
    'Clicks',
  ];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdGroupName',
    'AccountName',
    'CompanyName',
    'IndustryName',
    'JobFunctionName',
    'Clicks',
    'Spend',
    'Impressions',
    'Conversions',
    'Revenue',
    'Assists',
  ];
}
