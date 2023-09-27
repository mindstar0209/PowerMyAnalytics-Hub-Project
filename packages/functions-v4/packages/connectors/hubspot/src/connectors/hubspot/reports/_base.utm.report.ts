import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {formatDateRange} from './utils';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {HubSpotReportDataConfig} from '../constants';

export abstract class HubspotBaseUtmContentReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  abstract utmType: string;

  maxReportDays = Infinity;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);
    const dateStart = toShortISO(dateRange.start);

    const req = await client.getUtmReport(this.utmType, start, end);

    const res = req.data.breakdowns;

    const report = res.map((datum: any) => {
      datum.date = dateStart;
      datum[config.type] = datum.breakdown;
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
