import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import * as httpErrors from 'http-errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface TheTradeDeskReportConfig extends ReportDataConfig {
  advertiser_id: string;
  page?: {PageStartIndex: number};
}

export interface TheTradeDeskBody {
  AdvertiserId: string;
  PageSize: number;
  PageStartIndex: number;
}

export abstract class TheTradeDeskBaseReport extends LifetimeConnectorReport<TheTradeDeskAccount> {
  abstract path: string;

  abstract buildData(res: DataResponse): DataResponse;

  buildBody(config: TheTradeDeskReportConfig): TheTradeDeskBody {
    return {
      AdvertiserId: config.advertiser_id,
      PageSize: 10000,
      PageStartIndex: config.page?.PageStartIndex || 0,
    };
  }

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.advertiser_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Advertiser not found');
    }

    const body = this.buildBody(config);
    const client = TheTradeDeskAuth.getClient(account);
    const report = await client.baseReport(this.path, body);

    return this.buildData(report);
  }

  queries(account: TheTradeDeskAccount) {
    const advertisers = account.advertisers ?? [];

    return advertisers.map(a => ({advertiser_id: a.id}));
  }

  reportQueries(account: TheTradeDeskAccount): Dictionary[] {
    return [];
  }
}
