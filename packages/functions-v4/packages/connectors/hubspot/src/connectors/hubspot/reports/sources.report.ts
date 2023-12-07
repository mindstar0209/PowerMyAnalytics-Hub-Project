import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {HubSpotReportDataConfig} from '../constants';

export class HubspotSourcesReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'sources';

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);

    // New Contacts By Source, Marketing Performance - Sessions (visits), Contacts and Customers, Contact Performance, Sessions By Source (visits)
    const req = await client.sources(start, end);

    const report = this.buildData(req);

    return new DataResponse(report);
  }

  private buildData(res: any): any[] {
    const report: any[] = [];
    Object.keys(res).forEach((date: any) => {
      res[date].forEach((datum: any) => {
        report.push({
          date: date,
          ...datum,
        });
      });
    });

    return report;
  }

  queries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }

  reportQueries(account: HubspotAccount) {
    if (account.customObjects && this.type in account.customObjects)
      return [{account_id: account.id, filter: 'created'}];
    return this.queries(account);
  }
}
