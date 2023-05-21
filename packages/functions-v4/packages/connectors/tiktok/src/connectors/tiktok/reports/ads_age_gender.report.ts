import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokBaseDimensionsReport} from './_baseDimensionReport';
import {TikTokReportDataConfig} from '../constants';

export type TikTokAdsAgeGenderReportConfig = ReportDataConfig;

export class TikTokAdsAgeGenderReport extends TikTokBaseDimensionsReport {
  type = 'ads_age_gender';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = 30;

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
