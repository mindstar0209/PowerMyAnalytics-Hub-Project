import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {EbayAuth} from '../../../auth/ebay.auth';

export type EbayTrafficListingReportConfig = ReportDataConfig;

export class EbayTrafficListingReport extends ConnectorReport<EbayAccount, EbayTrafficListingReportConfig> {
  type = 'traffic_listing';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: EbayAccount, dateRange: DateRange, config: EbayTrafficListingReportConfig) {
    // const client = EbayAuth.getClient(account);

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
