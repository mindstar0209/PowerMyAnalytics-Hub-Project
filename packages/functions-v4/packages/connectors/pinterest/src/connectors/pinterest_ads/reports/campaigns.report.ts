import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';

export type PinterestAdsCampaignsReportConfig = ReportDataConfig;

export class PinterestAdsCampaignsReport extends DateInvariantConnectorReport<
  PinterestAccount,
  PinterestAdsCampaignsReportConfig
> {
  type = 'campaigns';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsCampaignsReportConfig) {
    // TODO
    /*
    ${this.functionBody(this.connector.reportData.toString())}
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: PinterestAccount) {
    // TODO
    /*
    ${this.functionBody(this.connector.queries.toString())}
    */
    return [];
  }
}
