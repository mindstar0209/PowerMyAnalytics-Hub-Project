import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import * as httpErrors from 'http-errors';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface TikTokReportDataConfig extends ReportDataConfig {
  account_id: string;
}

export interface TikTokDimensionParams {
  advertiser_id: string;
  page_size: number;
  page?: number;
  filtering?: string;
}

export abstract class TikTokBaseDimensionsReport extends DateInvariantConnectorReport<
  TikTokAccount,
  TikTokReportDataConfig
> {
  abstract path: string;
  abstract buildData(data: DataResponse): void;

  buildParams(config: TikTokReportDataConfig): TikTokDimensionParams {
    return {
      advertiser_id: config.account_id,
      page_size: 1000,
      ...config.page,
    };
  }

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Ad account not found');
    }

    const client = TikTokAuth.getClient(account);

    const params = this.buildParams(config);

    const report = await client.dimensionsReport(this.path, params);
    this.buildData(report);
    return report;
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers ?? [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
