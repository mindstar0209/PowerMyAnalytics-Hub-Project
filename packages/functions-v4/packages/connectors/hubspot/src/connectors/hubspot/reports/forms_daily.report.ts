import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {HubSpotReportDataConfig} from '../constants';

export class HubspotFormsDailyReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'forms_daily';

  maxReportDays = 490; // the results are limited to 500 time points (days)
  isOverrideDb = false; // do not delete by date range, replace by key. for updated entities.

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    const {start, end} = formatDateRange(dateRange);

    const req = await client.formsDaily(start, end);

    const report = Object.entries(req.data).map(([date, datum]) => {
      return {date, ...(datum as any)[0]};
    });

    return new DataResponse(report);
  }

  queries(account: HubspotAccount) {
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return super.queries(account);
  }
}
