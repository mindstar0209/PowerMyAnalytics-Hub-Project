import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {insightsReportsParams, TikTokReportDataConfig} from '../constants';
import {TikTokBaseInsightsReports} from './_baseInsightsReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class TikTokAdsCountryCodeReport extends TikTokBaseInsightsReports {
  type = 'ads_country_code';

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: any, dateRange: any): insightsReportsParams {
    return super.defaultBuildParams(config, dateRange);
  }

  buildData(data: DataResponse, start: string, dimensions: any[]): void {
    super.defaultBuildData(data, start);
  }

  queries(account: TikTokAccount): {account_id: string}[] {
    return [];
  }

  reportQueries(account: TikTokAccount): Dictionary[] {
    return super.queries(account);
  }
}
