import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {EbayAuth} from '../../../auth/ebay.auth';

export type EbayOrdersReportConfig = ReportDataConfig;

export class EbayOrdersReport extends ConnectorReport<EbayAccount, EbayOrdersReportConfig> {
  type = 'orders';

  dataAvailabilityDescription = ''; // TODO remove if default

  //TODO apply time zone on start
  dataAvailabilityDays: DateRange<number> = {
    start: 0,
    end: 89,
  };

  async report(account: EbayAccount, dateRange: DateRange, config: EbayOrdersReportConfig) {
    const client = EbayAuth.getClient(account);
    const req = await client.ordersReport(dateRange, config);
    const res = req.data;
    console.log(res);

    // TODO
    /*
            return new DataResponse([]);
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: EbayAccount) {
    // TODO
    /*
            if (this.configMainKey) {
            throw new Error('Queries must be overwritten when configMainKey is set');
        }
        const configs = [{ [this.mainKey]: account.id }];
        const tasks = {};
        this.reportTypes.forEach(t => (tasks[t] = configs));
        return tasks;
    */
    return [];
  }
}
