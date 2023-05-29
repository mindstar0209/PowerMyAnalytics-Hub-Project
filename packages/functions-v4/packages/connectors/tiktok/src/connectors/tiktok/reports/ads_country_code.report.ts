import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokParams, TikTokReportDataConfig} from '../constants';
import {TikTokBaseDimensionsReport} from './_baseDimensionReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokAdsCountryCodeReport extends TikTokBaseDimensionsReport {
  type = 'ads_country_code';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = 30;

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: any, dateRange: any): TikTokParams {
    return super.defaultBuildParams(config, dateRange);
  }

  buildData(data: DataResponse<any>, start: string, dimensions: any[]): DataResponse<any> {
    const report = super.defaultBuildData(data, start);
    super.buildDimension(report, dimensions);

    return report;
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
