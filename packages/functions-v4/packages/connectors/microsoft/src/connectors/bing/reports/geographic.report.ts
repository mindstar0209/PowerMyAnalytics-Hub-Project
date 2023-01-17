import {BingPerformanceReport} from './_performance.report';
import {MicrosoftAccount} from '../../../microsoft.account';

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

  queries(account: MicrosoftAccount) {
    return [];
  }

  reportQueries(account: MicrosoftAccount) {
    const accounts = account.activeAccounts ?? [];
    return accounts.map(a => ({account: a.Id}));
  }
}
