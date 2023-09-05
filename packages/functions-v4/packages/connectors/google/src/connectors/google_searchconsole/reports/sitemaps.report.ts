import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {GoogleAccount} from '../../../google.account';
import {GoogleAuth} from '../../../auth/google.auth';
import {verifySite} from './utils';

export interface GoogleSearchConsoleInsightsReportDataConfig extends ReportDataConfig {
  siteUrl: string;
}

export class GoogleSearchConsoleSitemapsReport extends LifetimeConnectorReport<
  GoogleAccount,
  GoogleSearchConsoleInsightsReportDataConfig
> {
  type = 'sitemaps';

  groupKeys = ['path', 'siteUrl'];

  async report(account: GoogleAccount, dateRange: DateRange, config: GoogleSearchConsoleInsightsReportDataConfig) {
    const client = GoogleAuth.getClient(account);

    verifySite(account, config);

    const report = await client.sitemaps(config.siteUrl);
    return report.map(datum => {
      datum.date = new Date();

      datum.submitted = 0;
      (datum.contents ?? []).forEach((c: any) => {
        // build metrics for each content type
        datum[`submitted_${c.type}`] = Number(c.submitted);
        datum.submitted += Number(c.submitted);
      });
      delete datum.contents;

      return datum;
    });
  }

  queries(account: GoogleAccount) {
    const sites = account.searchConsoleSites ?? [];
    return sites.map(s => ({siteUrl: s}));
  }
}
