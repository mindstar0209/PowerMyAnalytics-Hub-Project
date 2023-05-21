import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokBaseDimensionsReport} from './_baseDimensionReport';
import {TikTokReportDataConfig} from '../constants';

export class TikTokAdsReport extends TikTokBaseDimensionsReport {
  type = 'ads';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = 30;

  joins = {
    ads_dimensions: {isUnique: true, keys: ['ad_id']},
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  queries(account: TikTokAccount) {
    // TODO
    /*
            const accounts = account.advertisers || [];
        const configs = accounts.map(a => ({ account_id: a.id }));
        const tasks = {};
        this.reportTypes.forEach(t => (tasks[t] = configs));
        return tasks;
    */
    return [];
  }
}
