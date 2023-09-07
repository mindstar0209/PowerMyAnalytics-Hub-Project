import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {HubSpotReportDataConfig} from '../hubspot.connector';

export class HubspotFormsDailyReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'forms_daily';
  maxReportDays = 490;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);

    const req = await client.getFormsDaily(start, end);

    const report = Object.entries(req.data).map(([date, datum]) => {
      const objValue = datum as any;
      return Object.assign({date}, objValue[0]);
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
