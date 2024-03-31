import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {HubSpotReportDataConfig} from '../constants';

export class HubspotSourcesReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'sources';

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    const {start, end} = formatDateRange(dateRange);

    // New Contacts By Source, Marketing Performance - Sessions (visits), Contacts and Customers, Contact Performance, Sessions By Source (visits)
    const sources = await client.sources(start, end);

    return sources // An object with dates as keys and an array of objects as values
      .objectEntries()
      .map(([date, values]: [string, any[]]) => values.map(d => ({date, ...d})))
      .flatten();
  }
}
