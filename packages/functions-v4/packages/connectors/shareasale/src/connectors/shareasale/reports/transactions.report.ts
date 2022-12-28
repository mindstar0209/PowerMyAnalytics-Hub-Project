import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleAuth} from '../../../auth/shareasale.auth';

export type ShareASaleTransactionsReportConfig = ReportDataConfig;

export class ShareASaleTransactionsReport extends ConnectorReport<
  ShareASaleAccount,
  ShareASaleTransactionsReportConfig
> {
  type = 'transactions';

  // limit of 200 reports per month. no limit on the date range.
  isLive = false;
  maxReportDays = Infinity;

  async report(account: ShareASaleAccount, dateRange: DateRange, config: ShareASaleTransactionsReportConfig) {
    const client = ShareASaleAuth.getClient(account);

    const report = await client.transactionsReport(dateRange.start, dateRange.end);

    return report.map((datum: any) => {
      datum.date = datum.dateoftrans;
      delete datum.dateoftrans;
      delete datum.transdate;

      return datum;
    });
  }
}
