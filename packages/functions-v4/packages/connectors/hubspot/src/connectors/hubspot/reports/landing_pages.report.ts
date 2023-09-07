import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../hubspot.connector';
import {formatDateRange} from './utils';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class HubspotLandingPagesReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'landing_pages';
  maxReportDays = Infinity;

  joins = {landing_pages_dimensions: {isUnique: true, keys: ['landing_page_id']}};

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);
    const dateStart = toShortISO(dateRange.start);

    const req = await client.getLandingPages(start, end);
    const res = req.data.breakdowns;

    const report = res.map((datum: any) => {
      datum.date = dateStart;
      datum.landing_page_id = datum.breakdown;

      delete datum.breakdown;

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
