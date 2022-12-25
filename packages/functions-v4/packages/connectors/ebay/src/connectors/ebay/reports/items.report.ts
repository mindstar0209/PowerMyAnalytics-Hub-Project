import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {EbayAuth} from '../../../auth/ebay.auth';
import {EbayItemVariationsReportConfig} from './item_variations.report';

export type EbayItemsReportConfig = ReportDataConfig;

export class EbayItemsReport extends LifetimeConnectorReport<EbayAccount, EbayItemsReportConfig> {
  type = 'items';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date';
  dateColumns = ['date'];
  groupKeys = ['ItemID'];

  async report(account: EbayAccount, dateRange: DateRange, config: EbayItemVariationsReportConfig) {
    const client = EbayAuth.getClient(account);
    const req = await client.itemsReport(dateRange, config);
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
