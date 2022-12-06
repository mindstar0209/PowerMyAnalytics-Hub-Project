import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleProgressReport} from './progress.report';
import {ShopifyAccount} from '@pma-functions/connectors-shopify/src/shopify.account';
import {ShareASaleProgressDailyReportConfig} from './progress_daily.report';

export type ShareASaleProgressLifetimeReportConfig = ReportDataConfig;

export class ShareASaleProgressLifetimeReport extends ShareASaleProgressReport {
  type = 'progress_lifetime';

  dataAvailabilityDescription = "Lifetime report that doesn't have values for today and yesterday";
  dataAvailabilityDays = {start: 2, end: Infinity};

  async report(account: ShareASaleAccount, dateRange: DateRange, config: ShareASaleProgressDailyReportConfig) {
    const report = await super.report(account, dateRange, config);
    return new DataResponse(report.data.progress_lifetime);
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
