import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import * as httpErrors from 'http-errors';

export interface TheTradeDeskBaseReportConfig extends ReportDataConfig {
  advertiser_id: string;
}

export interface TheTradeDeskBody {
  AdvertiserId: string;
  PageSize: 10000;
  page?: {PageStartIndex: number};
}

export abstract class TheTradeDeskBaseReport extends ConnectorReport<TheTradeDeskAccount> {
  abstract path: string;

  buildBody(config: TheTradeDeskBaseReportConfig): TheTradeDeskBody {
    return {
      AdvertiserId: config.advertiser_id,
      PageSize: 10000,
      ...config.page,
    };
  }

  // TODO add build data

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskBaseReportConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.advertiser_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Advertiser not found');
    }

    const body = this.buildBody(config);
    const client = TheTradeDeskAuth.getClient(account);
    const report = await client.baseReport(this.path, body);

    return new DataResponse(report.data, report.extras);
  }

  queries(account: TheTradeDeskAccount) {
    const advertisers = account.advertisers ?? [];

    return advertisers.map(a => ({advertiser_id: a.id}));
  }
}
