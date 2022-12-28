import {BingPerformanceReport} from './_performance.report';
import {MicrosoftAccount} from '../../../microsoft.account';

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

  queries(account: MicrosoftAccount) {
    return [];
  }

  reportQueries(account: MicrosoftAccount) {
    const accounts = account.activeAccounts ?? [];
    return accounts.map(a => ({account: a.Id}));
  }
}
