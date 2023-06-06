import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {insightsReportsParams, TikTokReportDataConfig} from '../constants';
import {TikTokBaseInsightsReports} from './_baseInsightsReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class TikTokAdsPlacementReport extends TikTokBaseInsightsReports {
  type = 'ads_placement';

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: any, dateRange: any): insightsReportsParams {
    return super.defaultBuildParams(config, dateRange);
  }

  buildData(data: DataResponse, start: string, dimensions: any): void {
    super.defaultBuildData(data, start);
    data.forEach((datum: any) => {
      datum.placement_id = datum.placement; // Preserve the original field name
      delete datum.placement;

      datum.real_time_result = datum.real_time_result === '-' ? null : datum.real_time_result;
    });

    super.buildAudienceDimensions(data, dimensions);
  }

  queries(account: TikTokAccount): {account_id: string}[] {
    return [];
  }

  reportQueries(account: TikTokAccount): Dictionary[] {
    return super.queries(account);
  }
}
