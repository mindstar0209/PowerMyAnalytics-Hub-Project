import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotReportDataConfig} from '../hubspot.connector';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class HubspotPagesReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'pages';
  maxReportDays = Infinity;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);
    const dateStart = toShortISO(dateRange.start);

    const req = await client.getPagesTotal(start, end);

    const res = req.data.breakdowns;

    const report = res.map((datum: any) => {
      datum.date = dateStart;
      datum.page_id = datum.breakdown;
      datum.page_name = datum.meta;
      delete datum.breakdown;
      delete datum.meta;
      return datum;
    });

    return new DataResponse(report);
  }

  queries(account: HubspotAccount) {
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }
}
