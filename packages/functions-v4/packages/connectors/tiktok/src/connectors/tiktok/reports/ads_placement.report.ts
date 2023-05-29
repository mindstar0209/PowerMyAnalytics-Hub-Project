import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokParams, TikTokReportDataConfig} from '../constants';
import {TikTokBaseDimensionsReport} from './_baseDimensionReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokAdsPlacementReport extends TikTokBaseDimensionsReport {
  type = 'ads_placement';

  dataAvailabilityDescription = ''; // TODO remove if default

  maxReportDays = 30;

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse, start: string, dimensions: any): DataResponse {
    const report = super.defaultBuildData(data, start);

    report.forEach((datum: any) => {
      datum.placement_id = datum.placement; // Preserve the original field name
      delete datum.placement;

      datum.real_time_result = datum.real_time_result === '-' ? null : datum.real_time_result;
    });

    super.buildDimension(report, dimensions);
    return report;
  }

  buildParams(config: any, dateRange: any): TikTokParams {
    return super.defaultBuildParams(config, dateRange);
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
