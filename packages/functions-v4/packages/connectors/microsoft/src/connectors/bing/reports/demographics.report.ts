import {BingPerformanceReport} from './_performance.report';
import {MicrosoftAccount} from '../../../microsoft.account';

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

  queries(account: MicrosoftAccount) {
    return [];
  }

  reportQueries(account: MicrosoftAccount) {
    const accounts = account.activeAccounts ?? [];
    return accounts.map(a => ({account: a.Id}));
  }
}
