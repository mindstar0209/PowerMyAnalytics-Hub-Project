import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../constants';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class HubspotLandingPagesReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'landing_pages';
  maxReportDays = Infinity;
  isCache = false;

  joins = {landing_pages_dimensions: {isUnique: true, keys: ['landing_page_id']}};

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);
    const dateStart = toShortISO(dateRange.start);

    const landingPages = await client.landingPages(start, end);

    const report = landingPages.map((datum: any) => {
      datum.date = dateStart;
      datum.landing_page_id = datum.breakdown;

      delete datum.breakdown;

      return datum;
    });

    return new DataResponse(report);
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
