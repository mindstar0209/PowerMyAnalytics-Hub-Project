import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../constants';

export class HubspotPagesReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'pages';
  maxReportDays = Infinity;
  isCache = false;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);
    const dateStart = toShortISO(dateRange.start);

    const pagesTotal = await client.pagesTotal(start, end);

    return pagesTotal.map((datum: any) => {
      datum.date = dateStart;
      datum.page_id = datum.breakdown;
      datum.page_name = datum.meta;

      delete datum.breakdown;
      delete datum.meta;

      return datum;
    });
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
