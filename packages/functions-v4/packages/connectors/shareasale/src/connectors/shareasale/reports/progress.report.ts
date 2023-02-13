import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShareASaleAccount} from '../../../shareasale.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ShareASaleAuth} from '../../../auth/shareasale.auth';
import {ShareASaleProgressDailyReport} from './progress_daily.report';
import {ShareASaleProgressLifetimeReport} from './progress_lifetime.report';

export type ShareASaleProgressReportConfig = ReportDataConfig;

export class ShareASaleProgressReport extends ConnectorReport<ShareASaleAccount, ShareASaleProgressReportConfig> {
  type = 'progress';
  isCache = false;

  // limit of 200 reports per month. no limit on the date range.
  isLive = false;
  maxReportDays = Infinity;

  children: ConnectorReport[] = [new ShareASaleProgressDailyReport(), new ShareASaleProgressLifetimeReport()];

  private fixValues(datum: Dictionary) {
    for (const [key, value] of Object.entries(datum)) {
      datum[key] = value.replace(/[,$()]/g, '');
    }
  }

  async report(
    account: ShareASaleAccount,
    dateRange: DateRange,
    config: ShareASaleProgressReportConfig
  ): Promise<DataResponse<{progress_daily: any; progress_lifetime: any}>> {
    const client = ShareASaleAuth.getClient(account);

    const req = await client.progressReport(dateRange.start, dateRange.end);

    const daily: any[] = [];
    const lifetime: any[] = [];
    for (const datum of req.data) {
      const date = datum.RepDate.split('/');
      datum.date = `${date[2]}-${date[0]}-${date[1]}`;
      delete datum.RepDate;

      this.fixValues(datum);

      datum.ga_cost = Number(datum.NetSales) + Number(datum.Commissions); // TODO remove when support calculated fields in GA

      daily.push({
        ...datum,

        // preserve old formulas names
        Affiliates_: datum.Affiliates,
        ActiveAffiliates_: datum.ActiveAffiliates,
      });
      lifetime.push({
        date: datum.date,
        Affiliates_Lifetime: datum.Affiliates,
        ActiveAffiliates_Lifetime: datum.ActiveAffiliates,
      });
    }

    return new DataResponse({
      progress_daily: daily,
      progress_lifetime: lifetime,
    });
  }

  reportQueries(account: ShareASaleAccount): Dictionary[] {
    return [];
  }
}
