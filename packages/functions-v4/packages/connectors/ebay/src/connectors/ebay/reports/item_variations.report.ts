import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {EbayAuth} from '../../../auth/ebay.auth';

export type EbayItemVariationsReportConfig = ReportDataConfig;

export class EbayItemVariationsReport extends LifetimeConnectorReport<EbayAccount, EbayItemVariationsReportConfig> {
  type = 'item_variations';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date';
  dateColumns = ['date'];
  groupKeys = ['ItemID', 'variation'];

  joins = {items: {isUnique: true, keys: ['ItemID']}};

  async report(account: EbayAccount, dateRange: DateRange, config: EbayItemVariationsReportConfig) {
    const client = EbayAuth.getClient(account);
    const req = await client.itemsVarriationReport(dateRange, config);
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
