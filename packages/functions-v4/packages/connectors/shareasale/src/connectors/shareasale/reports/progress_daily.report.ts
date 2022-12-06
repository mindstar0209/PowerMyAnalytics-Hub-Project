import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleProgressReport} from './progress.report';
import {ShopifyAccount} from '@pma-functions/connectors-shopify/src/shopify.account';

export type ShareASaleProgressDailyReportConfig = ReportDataConfig;

export class ShareASaleProgressDailyReport extends ShareASaleProgressReport {
  type = 'progress_daily';

  async report(account: ShareASaleAccount, dateRange: DateRange, config: ShareASaleProgressDailyReportConfig) {
    const report = await super.report(account, dateRange, config);
    return new DataResponse(report.data.progress_daily);
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
