import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleProgressReport} from './progress.report';

export type ShareASaleProgressDailyReportConfig = ReportDataConfig;

export class ShareASaleProgressDailyReport extends ShareASaleProgressReport {
  type = 'progress_daily';
  isCache = true;

  parent = new ShareASaleProgressReport();

  async report(account: ShareASaleAccount, dateRange: DateRange, config: ShareASaleProgressDailyReportConfig) {
    const report = await super.report(account, dateRange, config);
    return new DataResponse(report.data.progress_daily);
  }

  queries(account: ShareASaleAccount) {
    return [];
  }

  reportQueries(account: ShareASaleAccount) {
    return super.queries(account);
  }
}
